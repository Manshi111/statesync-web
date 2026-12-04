import { create } from 'zustand';
import { db } from '../lib/db';
import { supabase } from '../lib/supabase';
import { OperationalState, SyncEnvelope, DevicePeer, PeerPresenceMessage } from '../types/statesync';
import { applyPatch, compare, Operation } from 'fast-json-patch';
import { getDeviceInfo } from '../lib/device';

const initialOperationalState: OperationalState = {
  navigation: {
    activeRoute: '/workspace/infrastructure',
    activeTab: 'canvas',
    breadcrumbs: ['Dashboard', 'Telemetry Infrastructure', 'Nodes Canvas'],
  },
  uiPosition: {
    scrollX: 0,
    scrollY: 0,
    viewportZoom: 100,
    activeModalId: null,
  },
  selectedComponents: {
    widgetIds: ['w-1'],
    focusedElementId: 'canvas-root',
  },
  workflow: {
    stage: 'STAGING',
    currentStepIndex: 1,
    isComplete: false,
    checklistProgress: { 'check-1': true, 'check-2': false, 'check-3': false },
  },
  unsavedWork: {
    formDrafts: {
      deploymentTitle: 'Cluster Zero Handoff Deployment',
      incidentNotes: 'Evaluating auto-resume memory allocation under latency test.',
      sqlMigrationScript: 'ALTER TABLE users ADD COLUMN resume_token VARCHAR(255);',
    },
    canvasScratchpad: 'Verify node replicas across eu-central-1.',
    dirtyFields: ['deploymentTitle', 'incidentNotes', 'sqlMigrationScript'],
  },
  tempCalculations: {
    baselineRevenue: 150000,
    projectedGrowthPct: 18,
    serverCostDeduction: 12500,
    calculatedNetROI: 164500,
  },
  permissions: {
    role: 'ADMIN',
    scope: ['read:all', 'write:migrations', 'deploy:production'],
    isLocked: false,
  },
  partialActions: {
    migrationPercentage: 42,
    uploadProgress: 0,
    activeBatchJobId: 'BATCH_JOB_99182',
  },
};

interface StateSyncStore {
  // States
  state: OperationalState;
  opState: OperationalState; // Compatibility for Day 3 components
  version: number;
  sessionId: string;
  deviceId: string;
  deviceInfo: ReturnType<typeof getDeviceInfo>;
  isOnline: boolean;
  syncStatus: 'synced' | 'syncing' | 'offline' | 'conflict';
  hasResumeBanner: boolean;
  activeConflict: {
    localState: OperationalState;
    remoteState: OperationalState;
    serverState: OperationalState;
  } | null;
  connectedPeers: DevicePeer[];

  // Actions
  initializeStore: (customSessionId?: string) => Promise<void>;
  updateState: (updater: (prev: OperationalState) => OperationalState) => void;
  updateOperationalState: (updater: (prev: OperationalState) => OperationalState) => void;
  setRole: (role: 'ADMIN' | 'EDITOR' | 'VIEWER') => void;
  syncWithRemoteEnvelope: (envelope: SyncEnvelope) => Promise<void>;
  resolveConflictManually: (chosenState: OperationalState) => Promise<void>;
  toggleNetworkSimulation: () => void;
  triggerSimulatedConflict: () => void;
  dismissResumeBanner: () => void;
  broadcastHeartbeat: () => void;
}

let syncBroadcastChannel: BroadcastChannel | null = null;
let presenceBroadcastChannel: BroadcastChannel | null = null;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

export const useStateSyncStore = create<StateSyncStore>((set, get) => ({
  state: initialOperationalState,
  opState: initialOperationalState,
  version: 1,
  sessionId: 'session_demo_snh_2026',
  deviceId: 'init',
  deviceInfo: {
    deviceId: 'init',
    deviceName: 'Detecting...',
    deviceType: 'desktop',
    browser: 'Chrome',
    os: 'Unknown',
  },
  isOnline: true,
  syncStatus: 'synced',
  hasResumeBanner: false,
  activeConflict: null,
  connectedPeers: [],

  initializeStore: async (customSessionId?: string) => {
    if (typeof window === 'undefined') return;

    const deviceInfo = getDeviceInfo();
    const resolvedSessionId = customSessionId || 'session_demo_snh_2026';

    set({
      deviceId: deviceInfo.deviceId,
      deviceInfo,
      sessionId: resolvedSessionId,
    });

    // 1. IndexedDB se restore karo
    try {
      const cachedSnapshot = await db.snapshots
        .where('sessionId')
        .equals(resolvedSessionId)
        .last();

      if (cachedSnapshot) {
        set({
          state: cachedSnapshot.state,
          opState: cachedSnapshot.state,
          version: cachedSnapshot.version,
          hasResumeBanner: true,
        });
      }
    } catch (err) {
      console.error('IndexedDB load error:', err);
    }

    // 2. BroadcastChannel: Same-browser tabs sync
    if (!syncBroadcastChannel) {
      syncBroadcastChannel = new BroadcastChannel(`statesync_${resolvedSessionId}`);
      syncBroadcastChannel.onmessage = async (event: MessageEvent<SyncEnvelope>) => {
        const envelope = event.data;
        if (envelope.deviceId === get().deviceId) return;
        await get().syncWithRemoteEnvelope(envelope);
      };
    }

    // 3. Presence BroadcastChannel: Cross-tab heartbeats
    if (!presenceBroadcastChannel) {
      presenceBroadcastChannel = new BroadcastChannel(`presence_${resolvedSessionId}`);
      presenceBroadcastChannel.onmessage = (event: MessageEvent<PeerPresenceMessage>) => {
        const { peer } = event.data;
        if (!peer || peer.deviceId === get().deviceId) return;

        set((storeState) => {
          const peers = storeState.connectedPeers.filter((p) => p.deviceId !== peer.deviceId);
          return {
            connectedPeers: [
              ...peers,
              { ...peer, isCurrentDevice: false, lastHeartbeat: Date.now() },
            ],
          };
        });
      };
    }

    // 4. Supabase Realtime: Mobile & cross-device WebSockets
    if (!realtimeChannel) {
      realtimeChannel = supabase.channel(`session_${resolvedSessionId}`, {
        config: { broadcast: { self: false } },
      });

      realtimeChannel
        .on('broadcast', { event: 'state_envelope' }, async ({ payload }) => {
          const envelope = payload as SyncEnvelope;
          if (envelope.deviceId === get().deviceId) return;
          await get().syncWithRemoteEnvelope(envelope);
        })
        .on('broadcast', { event: 'presence_heartbeat' }, ({ payload }) => {
          const msg = payload as PeerPresenceMessage;
          if (!msg.peer || msg.peer.deviceId === get().deviceId) return;

          set((storeState) => {
            const peers = storeState.connectedPeers.filter((p) => p.deviceId !== msg.peer.deviceId);
            return {
              connectedPeers: [
                ...peers,
                { ...msg.peer, isCurrentDevice: false, lastHeartbeat: Date.now() },
              ],
            };
          });
        })
        .subscribe();
    }

    // 5. Heartbeat loop (every 4s)
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    get().broadcastHeartbeat();
    heartbeatInterval = setInterval(() => {
      get().broadcastHeartbeat();

      const now = Date.now();
      set((storeState) => ({
        connectedPeers: storeState.connectedPeers.filter((p) => now - p.lastHeartbeat < 12000),
      }));
    }, 4000);
  },

  broadcastHeartbeat: () => {
    const { deviceInfo, sessionId, version, isOnline } = get();
    if (typeof window === 'undefined') return;

    const currentPeer: DevicePeer = {
      ...deviceInfo,
      lastHeartbeat: Date.now(),
      isCurrentDevice: true,
    };

    const presenceMsg: PeerPresenceMessage = {
      type: 'PRESENCE_HEARTBEAT',
      peer: currentPeer,
      sessionId,
      version,
    };

    if (presenceBroadcastChannel) {
      presenceBroadcastChannel.postMessage(presenceMsg);
    }

    if (isOnline && realtimeChannel) {
      realtimeChannel.send({
        type: 'broadcast',
        event: 'presence_heartbeat',
        payload: presenceMsg,
      });
    }
  },

  updateState: (updater) => {
    const currentState = get().state;
    const nextState = updater(currentState);
    const deltas: Operation[] = compare(currentState, nextState);
    if (deltas.length === 0) return;

    const nextVersion = get().version + 1;
    const envelope: SyncEnvelope = {
      id: crypto.randomUUID(),
      sessionId: get().sessionId,
      deviceId: get().deviceId,
      baseVersion: get().version,
      targetVersion: nextVersion,
      deltas,
      timestamp: Date.now(),
      author: 'Primary Operator',
    };

    set({
      state: nextState,
      opState: nextState, // Synchronize opState for Day 3 components
      version: nextVersion,
      syncStatus: get().isOnline ? 'synced' : 'offline',
    });

    db.envelopes.add(envelope);
    db.snapshots.put({
      sessionId: get().sessionId,
      version: nextVersion,
      state: nextState,
      timestamp: Date.now(),
      lastAuthorDeviceId: get().deviceId,
    });

    if (syncBroadcastChannel) {
      syncBroadcastChannel.postMessage(envelope);
    }

    if (get().isOnline) {
      if (realtimeChannel) {
        realtimeChannel.send({
          type: 'broadcast',
          event: 'state_envelope',
          payload: envelope,
        });
      }
    } else {
      db.outbox.add({
        id: envelope.id,
        envelope,
        queuedAt: Date.now(),
        retryCount: 0,
      });
    }
  },

  // Day 3 alias method:
  updateOperationalState: (updater) => {
    get().updateState(updater);
  },

  // Day 3 setRole method:
  setRole: (role) => {
    get().updateState((prev) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        role,
      },
    }));
  },

  syncWithRemoteEnvelope: async (envelope: SyncEnvelope) => {
    const currentVersion = get().version;
    const currentState = get().state;

    if (envelope.baseVersion === currentVersion) {
      const patched = applyPatch(
        JSON.parse(JSON.stringify(currentState)),
        envelope.deltas,
        false,
        false
      ).newDocument;

      set({
        state: patched,
        opState: patched,
        version: envelope.targetVersion,
        syncStatus: 'synced',
      });

      await db.snapshots.put({
        sessionId: get().sessionId,
        version: envelope.targetVersion,
        state: patched,
        timestamp: Date.now(),
        lastAuthorDeviceId: envelope.deviceId,
      });
      return;
    }

    if (envelope.baseVersion < currentVersion) {
      const remoteState = applyPatch(
        JSON.parse(JSON.stringify(currentState)),
        envelope.deltas,
        false,
        false
      ).newDocument;

      set({
        syncStatus: 'conflict',
        activeConflict: {
          localState: currentState,
          remoteState: remoteState,
          serverState: currentState,
        },
      });
    }
  },

  resolveConflictManually: async (chosenState: OperationalState) => {
    const nextVersion = get().version + 1;
    set({
      state: chosenState,
      opState: chosenState,
      version: nextVersion,
      syncStatus: 'synced',
      activeConflict: null,
    });

    await db.snapshots.put({
      sessionId: get().sessionId,
      version: nextVersion,
      state: chosenState,
      timestamp: Date.now(),
      lastAuthorDeviceId: get().deviceId,
    });
  },

  toggleNetworkSimulation: () => {
    const newStatus = !get().isOnline;
    set({
      isOnline: newStatus,
      syncStatus: newStatus ? 'synced' : 'offline',
    });
  },

  triggerSimulatedConflict: () => {
    const fakeRemote: OperationalState = JSON.parse(JSON.stringify(get().state));
    fakeRemote.workflow.stage = 'ROLLBACK';
    fakeRemote.workflow.checklistProgress['check-3'] = true;
    fakeRemote.unsavedWork.formDrafts.deploymentTitle =
      'CONFLICT: Emergency Rollback Initiated by Remote Admin';

    set({
      syncStatus: 'conflict',
      activeConflict: {
        localState: get().state,
        remoteState: fakeRemote,
        serverState: get().state,
      },
    });
  },

  dismissResumeBanner: () => set({ hasResumeBanner: false }),
}));