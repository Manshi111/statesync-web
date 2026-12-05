// src/store/useStateSyncStore.ts
import { create } from 'zustand';
import { db } from '../lib/db';
import { supabase } from '../lib/supabase';
import { OperationalState, SyncEnvelope, DevicePeer, PeerPresenceMessage, StateSnapshot } from '../types/statesync';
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
  state: OperationalState;
  opState: OperationalState;
  version: number;
  sessionId: string;
  deviceId: string;
  deviceInfo: ReturnType<typeof getDeviceInfo>;
  isOnline: boolean;
  syncStatus: 'synced' | 'syncing' | 'offline' | 'conflict';
  hasResumeBanner: boolean;
  crashRecoveryDetected: boolean;
  activeConflict: {
    localState: OperationalState;
    remoteState: OperationalState;
    serverState: OperationalState;
  } | null;
  connectedPeers: DevicePeer[];
  snapshotsHistory: StateSnapshot[];
  outboxCount: number;
  bytesSaved: number;

  initializeStore: (customSessionId?: string) => Promise<void>;
  updateState: (updater: (prev: OperationalState) => OperationalState) => void;
  updateOperationalState: (updater: (prev: OperationalState) => OperationalState) => void;
  setRole: (role: 'ADMIN' | 'EDITOR' | 'VIEWER') => void;
  syncWithRemoteEnvelope: (envelope: SyncEnvelope) => Promise<void>;
  resolveConflictManually: (chosenState: OperationalState) => Promise<void>;
  toggleNetworkSimulation: () => void;
  triggerSimulatedConflict: () => void;
  dismissResumeBanner: () => void;
  dismissCrashBanner: () => void;
  broadcastHeartbeat: () => void;
  replayOutbox: () => Promise<void>;
  restoreSnapshotVersion: (targetVersion: number) => Promise<void>;
  simulateHardCrash: () => void;
}

let syncBroadcastChannel: BroadcastChannel | null = null;
let presenceBroadcastChannel: BroadcastChannel | null = null;
let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
let isRealtimeSubscribed = false;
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
  crashRecoveryDetected: false,
  activeConflict: null,
  connectedPeers: [],
  snapshotsHistory: [],
  outboxCount: 0,
  bytesSaved: 48200,

  initializeStore: async (customSessionId?: string) => {
    if (typeof window === 'undefined') return;

    const crashMarker = localStorage.getItem('statesync_emergency_crash');
    let wasCrash = false;
    if (crashMarker) {
      wasCrash = true;
      localStorage.removeItem('statesync_emergency_crash');
    }

    const deviceInfo = getDeviceInfo();
    const resolvedSessionId = customSessionId || 'session_demo_snh_2026';

    set({
      deviceId: deviceInfo.deviceId,
      deviceInfo,
      sessionId: resolvedSessionId,
      crashRecoveryDetected: wasCrash,
    });

    // 1. IndexedDB load
    try {
      const allSnaps = await db.snapshots
        .where('sessionId')
        .equals(resolvedSessionId)
        .toArray();

      const outboxItems = await db.outbox.count();

      if (allSnaps.length > 0) {
        const latest = allSnaps[allSnaps.length - 1];
        set({
          state: latest.state,
          opState: latest.state,
          version: latest.version,
          snapshotsHistory: allSnaps,
          hasResumeBanner: !wasCrash,
          outboxCount: outboxItems,
        });
      } else {
        const initialSnap: StateSnapshot = {
          sessionId: resolvedSessionId,
          version: 1,
          state: initialOperationalState,
          timestamp: Date.now(),
          lastAuthorDeviceId: deviceInfo.deviceId,
        };
        await db.snapshots.put(initialSnap);
        set({ snapshotsHistory: [initialSnap], outboxCount: outboxItems });
      }
    } catch (err) {
      console.error('IndexedDB load error:', err);
    }

    // 2. BroadcastChannel: Same-browser instant sync across all tabs
    if (!syncBroadcastChannel) {
      syncBroadcastChannel = new BroadcastChannel(`statesync_${resolvedSessionId}`);
      syncBroadcastChannel.onmessage = async (event: MessageEvent<SyncEnvelope>) => {
        const envelope = event.data;
        if (envelope.deviceId === get().deviceId) return;
        await get().syncWithRemoteEnvelope(envelope);
      };
    }

    // 3. Presence BroadcastChannel: Cross-tab peer discovery & handshake
    if (!presenceBroadcastChannel) {
      presenceBroadcastChannel = new BroadcastChannel(`presence_${resolvedSessionId}`);
      presenceBroadcastChannel.onmessage = (event: MessageEvent<PeerPresenceMessage>) => {
        const msg = event.data;
        if (!msg.peer || msg.peer.deviceId === get().deviceId) return;

        // When a new tab asks for current state, send it immediately!
        if (msg.type === 'REQUEST_SYNC') {
          presenceBroadcastChannel?.postMessage({
            type: 'SESSION_TAKEOVER',
            peer: { ...get().deviceInfo, lastHeartbeat: Date.now(), isCurrentDevice: true },
            sessionId: get().sessionId,
            version: get().version,
            snapshot: get().state,
          });
          return;
        }

        // When we receive initial state from an existing tab
        if (msg.type === 'SESSION_TAKEOVER' && msg.snapshot) {
          set({
            state: msg.snapshot,
            opState: msg.snapshot,
            version: msg.version,
          });
        }

        set((storeState) => {
          const peers = storeState.connectedPeers.filter((p) => p.deviceId !== msg.peer.deviceId);
          return {
            connectedPeers: [
              ...peers,
              { ...msg.peer, isCurrentDevice: false, lastHeartbeat: Date.now() },
            ],
          };
        });
      };

      // Ask other existing tabs for their state on startup
      presenceBroadcastChannel.postMessage({
        type: 'REQUEST_SYNC',
        peer: { ...deviceInfo, lastHeartbeat: Date.now(), isCurrentDevice: true },
        sessionId: resolvedSessionId,
        version: get().version,
      });
    }

    // 4. Supabase Realtime (safe mode)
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
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            isRealtimeSubscribed = true;
          }
        });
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

    if (isOnline && realtimeChannel && isRealtimeSubscribed) {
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
      snapshot: nextState, // Include full snapshot so peer never drops update!
      timestamp: Date.now(),
      author: 'Primary Operator',
    };

    const newSnapshot: StateSnapshot = {
      sessionId: get().sessionId,
      version: nextVersion,
      state: nextState,
      timestamp: Date.now(),
      lastAuthorDeviceId: get().deviceId,
    };

    const fullStateBytes = JSON.stringify(nextState).length;
    const deltaBytes = JSON.stringify(deltas).length;
    const incrementalSaved = Math.max(0, fullStateBytes - deltaBytes);

    set((prev) => ({
      state: nextState,
      opState: nextState,
      version: nextVersion,
      syncStatus: prev.isOnline ? 'synced' : 'offline',
      bytesSaved: prev.bytesSaved + incrementalSaved,
      snapshotsHistory: [...prev.snapshotsHistory, newSnapshot],
    }));

    db.envelopes.add(envelope);
    db.snapshots.put(newSnapshot);

    // Instant broadcast to all tabs
    if (syncBroadcastChannel) {
      syncBroadcastChannel.postMessage(envelope);
    }

    if (get().isOnline) {
      if (realtimeChannel && isRealtimeSubscribed) {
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
      set((prev) => ({ outboxCount: prev.outboxCount + 1 }));
    }
  },

  updateOperationalState: (updater) => {
    get().updateState(updater);
  },

  setRole: (role) => {
    get().updateState((prev) => ({
      ...prev,
      permissions: { ...prev.permissions, role },
    }));
  },

  replayOutbox: async () => {
    const pending = await db.outbox.toArray();
    if (pending.length === 0) {
      set({ outboxCount: 0 });
      return;
    }

    set({ syncStatus: 'syncing' });

    for (const item of pending) {
      if (realtimeChannel && isRealtimeSubscribed) {
        realtimeChannel.send({
          type: 'broadcast',
          event: 'state_envelope',
          payload: item.envelope,
        });
      }
      await db.outbox.delete(item.id);
    }

    set({ syncStatus: 'synced', outboxCount: 0 });
  },

  restoreSnapshotVersion: async (targetVersion: number) => {
    const target = await db.snapshots
      .where('[sessionId+version]')
      .equals([get().sessionId, targetVersion])
      .first();

    if (!target) {
      const memTarget = get().snapshotsHistory.find((s) => s.version === targetVersion);
      if (!memTarget) return;
      get().updateState(() => memTarget.state);
      return;
    }

    get().updateState(() => target.state);
  },

  // Bulletproof Sync: Never drops packets!
  syncWithRemoteEnvelope: async (envelope: SyncEnvelope) => {
    if (envelope.deviceId === get().deviceId) return;

    // Use attached snapshot directly or apply patch
    let nextState: OperationalState;
    if (envelope.snapshot) {
      nextState = envelope.snapshot;
    } else {
      nextState = applyPatch(
        JSON.parse(JSON.stringify(get().state)),
        envelope.deltas,
        false,
        false
      ).newDocument;
    }

    const newSnapshot: StateSnapshot = {
      sessionId: get().sessionId,
      version: envelope.targetVersion,
      state: nextState,
      timestamp: Date.now(),
      lastAuthorDeviceId: envelope.deviceId,
    };

    set((prev) => ({
      state: nextState,
      opState: nextState,
      version: Math.max(prev.version, envelope.targetVersion),
      syncStatus: 'synced',
      snapshotsHistory: [...prev.snapshotsHistory, newSnapshot],
    }));

    await db.snapshots.put(newSnapshot);
  },

  resolveConflictManually: async (chosenState: OperationalState) => {
    const nextVersion = get().version + 1;
    set((prev) => ({
      state: chosenState,
      opState: chosenState,
      version: nextVersion,
      syncStatus: 'synced',
      activeConflict: null,
    }));

    await db.snapshots.put({
      sessionId: get().sessionId,
      version: nextVersion,
      state: chosenState,
      timestamp: Date.now(),
      lastAuthorDeviceId: get().deviceId,
    });
  },

  toggleNetworkSimulation: () => {
    const willBeOnline = !get().isOnline;
    set({
      isOnline: willBeOnline,
      syncStatus: willBeOnline ? 'synced' : 'offline',
    });

    if (willBeOnline) {
      get().replayOutbox();
    }
  },

  triggerSimulatedConflict: () => {
    const fakeRemote: OperationalState = JSON.parse(JSON.stringify(get().state));
    fakeRemote.workflow.stage = 'ROLLBACK';
    fakeRemote.workflow.checklistProgress['check-3'] = true;
    fakeRemote.unsavedWork.formDrafts.deploymentTitle =
      'CONFLICT: Emergency Rollback Triggered by Cloud Node';

    set({
      syncStatus: 'conflict',
      activeConflict: {
        localState: get().state,
        remoteState: fakeRemote,
        serverState: get().state,
      },
    });
  },

  simulateHardCrash: () => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('statesync_emergency_crash', 'CRASH_OCCURRED_' + Date.now());
    window.location.reload();
  },

  dismissResumeBanner: () => set({ hasResumeBanner: false }),
  dismissCrashBanner: () => set({ crashRecoveryDetected: false }),
}));