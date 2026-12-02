import { Operation } from 'fast-json-patch';

export type UserRole = 'admin' | 'editor' | 'viewer';

export interface WidgetItem {
  id: string;
  title: string;
  type: 'chart' | 'metric' | 'log' | 'table';
  x: number;
  y: number;
  configDraft: string;
}

export interface PartialChecklistItem {
  id: string;
  label: string;
  completed: boolean;
}

export interface OperationalState {
  navigation: {
    activeTab: 'canvas' | 'workflow' | 'analytics' | 'permissions';
    openModal: 'none' | 'handoff' | 'conflict' | 'settings';
    sidebarCollapsed: boolean;
  };
  uiPosition: {
    scrollX: number;
    scrollY: number;
    canvasZoom: number;
    focusedInputId: string | null;
  };
  selectedComponents: {
    activeWidgetId: string | null;
    multiSelectedIds: string[];
    widgets: WidgetItem[];
  };
  workflow: {
    currentStep: 1 | 2 | 3 | 4;
    workflowName: string;
    status: 'idle' | 'in_progress' | 'blocked' | 'ready_to_deploy';
  };
  unsavedWork: {
    dashboardTitle: string;
    descriptionDraft: string;
    sqlQueryDraft: string;
    alertThresholdInput: string;
    lastTypedAt: number;
  };
  tempCalculations: {
    baseRevenue: number;
    projectedGrowthPct: number;
    serverCostDeduction: number;
    customFormulaNote: string;
    calculatedNetROI: number;
  };
  permissions: {
    currentRole: UserRole;
    canDeploy: boolean;
    canEditSchema: boolean;
    elevatedSessionExpiry: number | null;
  };
  partialActions: {
    deploymentChecklist: PartialChecklistItem[];
    batchMigrationProgress: number;
    isBatchPaused: boolean;
  };
}

export interface SyncEnvelope {
  sessionId: string;
  version: number;
  updatedAt: number;
  deviceId: string;
  deviceName: string;
  state: OperationalState;
  lastPatch?: Operation[];
}

export interface StateSnapshot {
  id?: number;
  sessionId: string;
  version: number;
  timestamp: number;
  deviceName: string;
  summary: string;
  state: OperationalState;
}