// src/store/useStateSyncStore.ts
import { create } from 'zustand';
import { compare, Operation } from 'fast-json-patch';
import {
  OperationalState,
  SyncEnvelope,
  StateSnapshot,
  UserRole,
} from '@/types/statesync';
import { localDB } from '@/lib/db';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

const INITIAL_OPERATIONAL_STATE: OperationalState = {
  navigation: {
    activeTab: 'canvas',
    openModal: 'none',
    sidebarCollapsed: false,
  },
  uiPosition: {
    scrollX: 0,
    scrollY: 0,
    canvasZoom: 100,
    focusedInputId: null,
  },
  selectedComponents: {
    activeWidgetId: 'w-1',
    multiSelectedIds: ['w-1'],
    widgets: [
      { id: 'w-1', title: 'Real-Time Payment Velocity', type: 'chart', x: 1, y: 1, configDraft: 'SELECT * FROM txns WHERE status = "pending"' },
      { id: 'w-2', title: 'Failed Gateway Nodes', type: 'metric', x: 2, y: 1, configDraft: 'threshold > 450ms' },
      { id: 'w-3', title: 'Live Webhook Audit Stream', type: 'log', x: 1, y: 2, configDraft: 'tail -f /var/log/webhooks' },
    ],
  },
  workflow: {
    currentStep: 2,
    workflowName: 'Production FinTech Dashboard Rollout',
    status: 'in_progress',
  },
  unsavedWork: {
    dashboardTitle: 'Q4 Global Payment Operations',
    descriptionDraft: 'Investigating latency spikes in APAC region...',
    sqlQueryDraft: 'SELECT region, COUNT(*) FROM failed_txns GROUP BY region;',
    alertThresholdInput: '250',
    lastTypedAt: Date.now(),
  },
  tempCalculations: {
    baseRevenue: 125000,
    projectedGrowthPct: 18.5,
    serverCostDeduction: 14200,
    customFormulaNote: '(Base * 1.185) - ServerCost',
    calculatedNetROI: 133925,
  },
  permissions: {
    currentRole: 'admin',
    canDeploy: true,
    canEditSchema: true,
    elevatedSessionExpiry: null,
  },
  partialActions: {
    deploymentChecklist: [
      { id: 'c-1', label: 'Validate Schema Migrations', completed: true },
      { id: 'c-2', label: 'Configure Failover Webhook', completed: true },
      { id: 'c-3', label: 'Run Load Test Benchmark', completed: false },
      { id: 'c-4', label: 'Sign Off Production Keys', completed: false },
    ],
    batchMigrationProgress: 65,
    isBatchPaused: true,
  },
};

interface StateSyncStore {
  sessionId: string;
  version: number;
  deviceId: string;
  deviceName: string;
  opState: OperationalState;

  // Cloud & Network Status
  isOnline: boolean;
  simulatedOffline: boolean;
  isCloudConnected: boolean;
  syncStatus: 'synced' | 'syncing' | 'offline_queued' | 'conflict_detected';
  pendingOutboxCount: number;
  lastDiff: Operation[];
  snapshots: StateSnapshot[];

  // Recovery & Conflict States
  showResumeBanner: boolean;
  restoredFromDevice: string | null;
  conflictEnvelope: SyncEnvelope | null;

  // Actions
  initSession: (customSessionId?: string) => Promise<void>;
  updateOperationalState: (
    updater: (prev: OperationalState) => OperationalState,
    actionSummary?: string
  ) => Promise<void>;
  setRole: (role: UserRole) => void;
  toggleSimulatedOffline: () => Promise<void>;
  triggerSimulatedConflict: () => void;
  resolveConflict: (strategy: 'keep_local' | 'accept_remote' | 'smart_merge') => Promise<void>;
  restoreSnapshot: (snapshot: StateSnapshot) => Promise<void>;
  dismissResumeBanner: () => void;
}

// BroadcastChannel for instant same-browser Tab sync
let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  broadcastChannel = new BroadcastChannel('statesync_channel');
}

// Supabase Realtime WebSocket Channel
let realtimeChannel: RealtimeChannel | null = null;

function getDeviceInfo() {
  if (typeof window === 'undefined') return { id: 'server', name: 'Server' };
  let id = sessionStorage.getItem('statesync_device_id');
  if (!id) {
    id = 'dev-' + Math.random().toString(36).substring(2, 8);
    sessionStorage.setItem('statesync_device_id', id);
  }
  const isMobile = /Mobi|Android|iPad|iPhone/i.test(navigator.userAgent);
  const name = `${isMobile ? 'Mobile' : 'Workstation'} (${id.slice(-4).toUpperCase()})`;
  return { id, name };
}

export const useStateSyncStore = create<StateSyncStore>((set, get) => ({
  sessionId: 'SNH-DEMO-SESSION',
  version: 1,
  deviceId: 'init',
  deviceName: 'Initializing...',
  opState: INITIAL_OPERATIONAL_STATE,

  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  simulatedOffline: false,
  isCloudConnected: false,
  syncStatus: 'synced',
  pendingOutboxCount: 0,
  lastDiff: [],
  snapshots: [],

  showResumeBanner: false,
  restoredFromDevice: null,
  conflictEnvelope: null,

  initSession: async (customSessionId) => {
    const { id, name } = getDeviceInfo();
    const targetSession = customSessionId || get().sessionId;

    set({ deviceId: id, deviceName: name, sessionId: targetSession });

    // 1. First Priority: Reconstruct state from local IndexedDB (Fast offline recovery)
    const existing = await localDB.envelopes.get(targetSession);
    const history = await localDB.snapshots
      .where('sessionId')
      .equals(targetSession)
      .reverse()
      .limit(15)
      .toArray();
    const outboxCount = await localDB.outbox.where('sessionId').equals(targetSession).count();

    if (existing) {
      set({
        opState: existing.state,
        version: existing.version,
        lastDiff: existing.lastPatch || [],
        snapshots: history,
        pendingOutboxCount: outboxCount,
        showResumeBanner: true,
        restoredFromDevice: existing.deviceName,
      });
    }

    // 2. Second Priority: If Cloud DB has a newer version (e.g. user returns after several days)
    if (supabase && isSupabaseConfigured) {
      try {
        const { data: cloudData } = await supabase
          .from('statesync_sessions')
          .select('*')
          .eq('session_id', targetSession)
          .single();

        if (cloudData && (!existing || cloudData.version > existing.version)) {
          set({
            opState: cloudData.state,
            version: cloudData.version,
            restoredFromDevice: `${cloudData.device_name} (Cloud)`,
            showResumeBanner: true,
          });
          // Cache cloud state locally in IndexedDB
          await localDB.envelopes.put({
            sessionId: targetSession,
            version: cloudData.version,
            updatedAt: cloudData.updated_at,
            deviceId: cloudData.device_id,
            deviceName: cloudData.device_name,
            state: cloudData.state,
            lastPatch: cloudData.last_patch,
          });
        }
      } catch (err) {
        console.warn('Cloud sync fetch warning:', err);
      }
    }

    // 3. Setup Hardware Network Listeners (Real online/offline detection)
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        set({ isOnline: true });
        // Automatically flush offline outbox queue when internet returns
        get().toggleSimulatedOffline(); // Flushes if previously offline
      });

      window.addEventListener('offline', () => {
        set({ isOnline: false, syncStatus: 'offline_queued' });
      });
    }

    // 4. Setup BroadcastChannel (Same-device tab sync)
    if (broadcastChannel) {
      broadcastChannel.onmessage = (event) => {
        const incoming: SyncEnvelope = event.data;
        const current = get();

        if (incoming.sessionId !== current.sessionId || incoming.deviceId === current.deviceId) return;
        if (current.simulatedOffline || !current.isOnline) return;

        if (current.pendingOutboxCount > 0 && incoming.version >= current.version) {
          set({ syncStatus: 'conflict_detected', conflictEnvelope: incoming });
          return;
        }

        set({
          opState: incoming.state,
          version: incoming.version,
          lastDiff: incoming.lastPatch || [],
          restoredFromDevice: incoming.deviceName,
          syncStatus: 'synced',
        });
      };
    }

    // 5. Setup Supabase Realtime WebSockets (Cross-device cloud sync)
    if (supabase && isSupabaseConfigured) {
      if (realtimeChannel) realtimeChannel.unsubscribe();

      realtimeChannel = supabase.channel(`statesync_${targetSession}`, {
        config: { broadcast: { self: false } },
      });

      realtimeChannel
        .on('broadcast', { event: 'state_update' }, (payload) => {
          const incoming: SyncEnvelope = payload.payload;
          const current = get();

          if (incoming.sessionId !== current.sessionId || incoming.deviceId === current.deviceId) return;
          if (current.simulatedOffline || !current.isOnline) return;

          // Conflict detection across devices
          if (current.pendingOutboxCount > 0 && incoming.version >= current.version) {
            set({ syncStatus: 'conflict_detected', conflictEnvelope: incoming });
            return;
          }

          // Smoothly reconstruct remote state from another device
          set({
            opState: incoming.state,
            version: incoming.version,
            lastDiff: incoming.lastPatch || [],
            restoredFromDevice: incoming.deviceName,
            syncStatus: 'synced',
          });
        })
        .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
            set({ isCloudConnected: true });
          }
        });
    }
  },

  updateOperationalState: async (updater, actionSummary = 'State Updated') => {
    const current = get();
    const previousState = structuredClone(current.opState);
    const nextState = updater(structuredClone(current.opState));

    const patch = compare(previousState, nextState);
    if (patch.length === 0) return;

    const nextVersion = current.version + 1;
    const isActuallyOffline = !current.isOnline || current.simulatedOffline;

    const envelope: SyncEnvelope = {
      sessionId: current.sessionId,
      version: nextVersion,
      updatedAt: Date.now(),
      deviceId: current.deviceId,
      deviceName: current.deviceName,
      state: nextState,
      lastPatch: patch,
    };

    // 1. Always save in IndexedDB immediately (Local-First: zero lag, crash protection)
    await localDB.envelopes.put(envelope);

    // 2. Record Time-Travel Snapshot
    const snapshot: StateSnapshot = {
      sessionId: current.sessionId,
      version: nextVersion,
      timestamp: Date.now(),
      deviceName: current.deviceName,
      summary: actionSummary,
      state: nextState,
    };
    await localDB.snapshots.add(snapshot);
    const updatedSnapshots = await localDB.snapshots
      .where('sessionId')
      .equals(current.sessionId)
      .reverse()
      .limit(15)
      .toArray();

    // 3. If Offline: Add to Outbox Queue
    if (isActuallyOffline) {
      await localDB.outbox.add({
        sessionId: current.sessionId,
        baseVersion: current.version,
        targetVersion: nextVersion,
        patch,
        fullState: envelope,
        timestamp: Date.now(),
      });
      const count = await localDB.outbox.where('sessionId').equals(current.sessionId).count();

      set({
        opState: nextState,
        version: nextVersion,
        lastDiff: patch,
        snapshots: updatedSnapshots,
        syncStatus: 'offline_queued',
        pendingOutboxCount: count,
      });
      return;
    }

    // 4. If Online: Broadcast locally and push to Cloud
    set({
      opState: nextState,
      version: nextVersion,
      lastDiff: patch,
      snapshots: updatedSnapshots,
      syncStatus: 'synced',
    });

    // Local Tab Broadcast
    if (broadcastChannel) {
      broadcastChannel.postMessage(envelope);
    }

    // Cloud WebSocket Broadcast (Laptop -> Tablet/Mobile in ~20ms)
    if (realtimeChannel && current.isCloudConnected) {
      realtimeChannel.send({
        type: 'broadcast',
        event: 'state_update',
        payload: envelope,
      });
    }

    // Asynchronously update permanent Supabase DB
    if (supabase && isSupabaseConfigured) {
      supabase
        .from('statesync_sessions')
        .upsert({
          session_id: envelope.sessionId,
          version: envelope.version,
          device_id: envelope.deviceId,
          device_name: envelope.deviceName,
          state: envelope.state,
          last_patch: envelope.lastPatch,
          updated_at: envelope.updatedAt,
        })
        .then(() => {});
    }
  },

  setRole: (role) => {
    get().updateOperationalState((state) => {
      state.permissions.currentRole = role;
      state.permissions.canDeploy = role === 'admin';
      state.permissions.canEditSchema = role === 'admin' || role === 'editor';
      return state;
    }, `Switched Role to ${role.toUpperCase()}`);
  },

  toggleSimulatedOffline: async () => {
    const current = get();
    const nextOffline = !current.simulatedOffline;

    if (nextOffline) {
      set({ simulatedOffline: true, syncStatus: 'offline_queued' });
    } else {
      // Transitioning Offline -> Online: FLUSH OUTBOX QUEUE!
      const outboxItems = await localDB.outbox
        .where('sessionId')
        .equals(current.sessionId)
        .toArray();

      if (outboxItems.length > 0) {
        const latestEnvelope = outboxItems[outboxItems.length - 1].fullState;

        // Broadcast to tabs
        if (broadcastChannel) {
          broadcastChannel.postMessage(latestEnvelope);
        }

        // Broadcast to cloud
        if (realtimeChannel && current.isCloudConnected) {
          realtimeChannel.send({
            type: 'broadcast',
            event: 'state_update',
            payload: latestEnvelope,
          });
        }

        // Save latest state to DB
        if (supabase && isSupabaseConfigured) {
          await supabase.from('statesync_sessions').upsert({
            session_id: latestEnvelope.sessionId,
            version: latestEnvelope.version,
            device_id: latestEnvelope.deviceId,
            device_name: latestEnvelope.deviceName,
            state: latestEnvelope.state,
            last_patch: latestEnvelope.lastPatch,
            updated_at: latestEnvelope.updatedAt,
          });
        }

        await localDB.outbox.where('sessionId').equals(current.sessionId).delete();
      }

      set({
        simulatedOffline: false,
        syncStatus: 'synced',
        pendingOutboxCount: 0,
      });
    }
  },

  triggerSimulatedConflict: () => {
    const current = get();
    const remoteState = structuredClone(current.opState);
    remoteState.unsavedWork.dashboardTitle = 'Q4 APAC Emergency Failover [Edited on Tablet B]';
    remoteState.unsavedWork.alertThresholdInput = '500';
    remoteState.workflow.currentStep = 3;

    const fakeRemoteEnvelope: SyncEnvelope = {
      sessionId: current.sessionId,
      version: current.version + 1,
      updatedAt: Date.now(),
      deviceId: 'dev-tablet-b',
      deviceName: 'iPad Pro (TAB-B9)',
      state: remoteState,
    };

    set({
      syncStatus: 'conflict_detected',
      conflictEnvelope: fakeRemoteEnvelope,
    });
  },

  resolveConflict: async (strategy) => {
    const current = get();
    const remote = current.conflictEnvelope;
    if (!remote) return;

    let resolvedState = structuredClone(current.opState);

    if (strategy === 'accept_remote') {
      resolvedState = remote.state;
    } else if (strategy === 'smart_merge') {
      resolvedState = {
        ...remote.state,
        uiPosition: current.opState.uiPosition,
        tempCalculations: current.opState.tempCalculations,
        unsavedWork: {
          ...current.opState.unsavedWork,
          dashboardTitle: `${current.opState.unsavedWork.dashboardTitle} + [Merged Tablet B]`,
          alertThresholdInput: remote.state.unsavedWork.alertThresholdInput,
        },
      };
    }

    const newVersion = Math.max(current.version, remote.version) + 1;
    const envelope: SyncEnvelope = {
      sessionId: current.sessionId,
      version: newVersion,
      updatedAt: Date.now(),
      deviceId: current.deviceId,
      deviceName: current.deviceName,
      state: resolvedState,
    };

    await localDB.envelopes.put(envelope);
    await localDB.outbox.where('sessionId').equals(current.sessionId).delete();

    if (broadcastChannel) {
      broadcastChannel.postMessage(envelope);
    }
    if (realtimeChannel && current.isCloudConnected) {
      realtimeChannel.send({
        type: 'broadcast',
        event: 'state_update',
        payload: envelope,
      });
    }

    set({
      opState: resolvedState,
      version: newVersion,
      conflictEnvelope: null,
      syncStatus: 'synced',
      pendingOutboxCount: 0,
    });
  },

  restoreSnapshot: async (snapshot) => {
    await get().updateOperationalState(
      () => structuredClone(snapshot.state),
      `Time-Travel Restored to v${snapshot.version}`
    );
  },

  dismissResumeBanner: () => set({ showResumeBanner: false }),
}));