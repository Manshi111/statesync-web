// src/types/statesync.ts
import { Operation } from 'fast-json-patch';

export interface NavigationState {
  activeRoute: string;
  activeTab: 'canvas' | 'workflow' | 'calc' | 'rbac' | 'timetravel' | 'benchmark';
  breadcrumbs: string[];
}

export interface UIPositionState {
  scrollX: number;
  scrollY: number;
  viewportZoom: number;
  activeModalId: string | null;
}

export interface SelectedComponentsState {
  widgetIds: string[];
  focusedElementId: string | null;
}

export interface WorkflowState {
  stage: 'DRAFT' | 'STAGING' | 'VALIDATION' | 'DEPLOYED' | 'ROLLBACK';
  currentStepIndex: number;
  isComplete: boolean;
  checklistProgress: Record<string, boolean>;
}

export interface UnsavedWorkState {
  formDrafts: {
    deploymentTitle: string;
    incidentNotes: string;
    sqlMigrationScript: string;
  };
  canvasScratchpad: string;
  dirtyFields: string[];
}

export interface TempCalculationsState {
  baselineRevenue: number;
  projectedGrowthPct: number;
  serverCostDeduction: number;
  calculatedNetROI: number;
}

export interface PermissionsState {
  role: 'ADMIN' | 'EDITOR' | 'VIEWER';
  scope: string[];
  isLocked: boolean;
}

export interface PartialActionsState {
  migrationPercentage: number;
  uploadProgress: number;
  activeBatchJobId: string | null;
}

export interface OperationalState {
  navigation: NavigationState;
  uiPosition: UIPositionState;
  selectedComponents: SelectedComponentsState;
  workflow: WorkflowState;
  unsavedWork: UnsavedWorkState;
  tempCalculations: TempCalculationsState;
  permissions: PermissionsState;
  partialActions: PartialActionsState;
}

export type StateSyncCoreState = OperationalState;

export interface SyncEnvelope {
  id: string;
  sessionId: string;
  deviceId: string;
  baseVersion: number;
  targetVersion: number;
  deltas: Operation[];
  timestamp: number;
  author: string;
  snapshot?: OperationalState; // Direct state carrier for 100% sync reliability
}

export interface DevicePeer {
  deviceId: string;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  lastHeartbeat: number;
  isCurrentDevice: boolean;
}

export interface PeerPresenceMessage {
  type: 'PRESENCE_HEARTBEAT' | 'REQUEST_SYNC' | 'SESSION_TAKEOVER';
  peer: DevicePeer;
  sessionId: string;
  version: number;
  snapshot?: OperationalState;
}

export interface StateSnapshot {
  sessionId: string;
  version: number;
  state: OperationalState;
  timestamp: number;
  lastAuthorDeviceId: string;
}