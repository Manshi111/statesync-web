// src/app/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { 
  Wifi, 
  WifiOff, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  Laptop, 
  Database, 
  Layers,
  Calculator,
  ShieldAlert,
  GitBranch,
  QrCode,
  Smartphone,
  History,
  Activity,
  Flame,
  Check
} from 'lucide-react';
import { useStateSyncStore } from '../store/useStateSyncStore';
import DashboardCanvas from '../components/workspace/DashboardCanvas';
import WorkflowWizard from '../components/workspace/WorkflowWizard';
import CalcScratchpad from '../components/workspace/CalcScratchpad';
import RoleMatrix from '../components/workspace/RoleMatrix';
import DevicePairingModal from '../components/sync/DevicePairingModal';
import TimeTravelInspector from '../components/sync/TimeTravelInspector';
import BenchmarkHUD from '../components/telemetry/BenchmarkHUD';

export default function StateSyncProDashboard() {
  const {
    state,
    version,
    sessionId,
    deviceId,
    isOnline,
    syncStatus,
    hasResumeBanner,
    crashRecoveryDetected,
    activeConflict,
    connectedPeers,
    initializeStore,
    toggleNetworkSimulation,
    triggerSimulatedConflict,
    resolveConflictManually,
    dismissResumeBanner,
    dismissCrashBanner,
  } = useStateSyncStore();

  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'canvas' | 'workflow' | 'calc' | 'rbac' | 'timetravel' | 'benchmark'>('canvas');
  const [isPairingModalOpen, setIsPairingModalOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
    let querySessionId: string | undefined = undefined;
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const s = params.get('session');
      if (s) querySessionId = s;
    }
    initializeStore(querySessionId);
  }, [initializeStore]);

  if (!mounted) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#070b14] text-cyan-400 font-mono">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-5 h-5 animate-spin" />
          <span>Bootstrapping StateSync Autonomous Core...</span>
        </div>
      </div>
    );
  }

  return (
    <main className="flex flex-col min-h-screen bg-[#070b14] text-slate-100 font-sans selection:bg-cyan-500 selection:text-black">
      {/* 1. Emergency Hard Crash Recovery Banner */}
      {crashRecoveryDetected && (
        <div className="bg-gradient-to-r from-rose-950 via-red-950 to-indigo-950 border-b border-rose-500/50 px-4 py-2.5 flex items-center justify-between text-xs text-rose-200">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-rose-400 animate-pulse" />
            <span className="font-bold text-white uppercase tracking-wider">Crash Rescue Event:</span>
            <span>
              Browser crash reconstructed successfully! 100% of your unsaved SQL migrations, calculations, and stage ({state.workflow.stage}) restored with zero data loss.
            </span>
          </div>
          <button
            onClick={dismissCrashBanner}
            className="text-[11px] underline hover:text-white uppercase font-mono tracking-wider ml-4"
          >
            Dismiss Rescue Notification
          </button>
        </div>
      )}

      {/* 2. Normal Continuity Recovery Notification Banner */}
      {hasResumeBanner && !crashRecoveryDetected && (
        <div className="bg-gradient-to-r from-cyan-950 via-blue-950 to-indigo-950 border-b border-cyan-500/40 px-4 py-2.5 flex items-center justify-between text-xs text-cyan-200">
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
            <span className="font-semibold text-white">State Reconstructed:</span>
            <span>
              Restored exact viewport, unsaved drafts, workflow stage ({state.workflow.stage}), and temporary calculations from IndexedDB Snapshot.
            </span>
          </div>
          <button
            onClick={dismissResumeBanner}
            className="text-[11px] underline hover:text-white uppercase font-mono tracking-wider ml-4"
          >
            Acknowledge Continuity
          </button>
        </div>
      )}

      {/* 3. Top Navigation & Telemetry Control Bar */}
      <header className="border-b border-gray-800 bg-[#0b101b]/90 backdrop-blur sticky top-0 z-30 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-cyan-600 to-indigo-600 flex items-center justify-center font-bold text-white shadow-lg shadow-cyan-950 border border-cyan-400/40">
            S
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-sm tracking-wide text-white">StateSync Web Pro</h1>
              <span className="text-[10px] bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono">
                SNH &apos;26 Flagship
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono">
              Session: <span className="text-cyan-300 font-medium">{sessionId}</span> | Node: <span className="text-gray-300">{deviceId.slice(-6)}</span>
            </p>
          </div>
        </div>

        {/* Action Buttons & Status Badges */}
        <div className="flex items-center gap-3">
          {/* Pair Mobile Button */}
          <button
            onClick={() => setIsPairingModalOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gradient-to-r from-cyan-950 to-indigo-950 hover:from-cyan-900 hover:to-indigo-900 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-medium transition-all shadow-md shadow-cyan-950 hover:shadow-cyan-500/20"
          >
            <QrCode className="w-4 h-4 text-cyan-400" />
            <span>Pair Mobile</span>
            {connectedPeers.length > 0 && (
              <span className="flex items-center justify-center h-4 w-4 rounded-full bg-cyan-500 text-black text-[10px] font-bold">
                {connectedPeers.length + 1}
              </span>
            )}
          </button>

          {/* Sync Status Badge */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-xs font-mono">
            {syncStatus === 'synced' && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
            {syncStatus === 'syncing' && <RefreshCw className="w-3.5 h-3.5 text-cyan-400 animate-spin" />}
            {syncStatus === 'offline' && <WifiOff className="w-3.5 h-3.5 text-amber-400" />}
            {syncStatus === 'conflict' && <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />}
            <span className="capitalize">{syncStatus}</span>
            <span className="text-gray-500">|</span>
            <span className="text-cyan-400">v{version}</span>
          </div>

          {/* Network Simulator Button */}
          <button
            onClick={toggleNetworkSimulation}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
              isOnline
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/40'
                : 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/40'
            }`}
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online (Realtime)' : 'Offline (Outbox Queued)'}</span>
          </button>

          {/* Conflict Trigger */}
          <button
            onClick={triggerSimulatedConflict}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-950/30 border border-amber-500/30 text-amber-300 hover:bg-amber-900/30 text-xs font-medium transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Simulate Conflict</span>
          </button>
        </div>
      </header>

      {/* 4. Sub-Navigation Tabs */}
      <div className="border-b border-gray-800 bg-[#080d18] px-6 flex flex-wrap items-center gap-2">
        <button
          onClick={() => setActiveTab('canvas')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'canvas'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Dashboard & Viewport</span>
        </button>

        <button
          onClick={() => setActiveTab('workflow')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'workflow'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <GitBranch className="w-4 h-4" />
          <span>Workflow & Drafts</span>
        </button>

        <button
          onClick={() => setActiveTab('calc')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'calc'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Calculator className="w-4 h-4" />
          <span>ROI Scratchpad</span>
        </button>

        <button
          onClick={() => setActiveTab('rbac')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'rbac'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>RBAC Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('timetravel')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'timetravel'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <History className="w-4 h-4 text-cyan-400" />
          <span>Time-Travel Inspector</span>
        </button>

        <button
          onClick={() => setActiveTab('benchmark')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-medium border-b-2 transition-colors ${
            activeTab === 'benchmark'
              ? 'border-cyan-400 text-cyan-300'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Activity className="w-4 h-4 text-emerald-400" />
          <span>Benchmark & Crash HUD</span>
        </button>
      </div>

      {/* 5. Main Active Views */}
      <div className="flex-1 p-6">
        {activeTab === 'canvas' && <DashboardCanvas />}
        {activeTab === 'workflow' && <WorkflowWizard />}
        {activeTab === 'calc' && <CalcScratchpad />}
        {activeTab === 'rbac' && <RoleMatrix />}
        {activeTab === 'timetravel' && <TimeTravelInspector />}
        {activeTab === 'benchmark' && <BenchmarkHUD />}
      </div>

      {/* 6. 3-Way Conflict Modal */}
      {activeConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#0c1220] border border-rose-500/40 rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-lg font-bold">State Divergence Detected (3-Way Merge Conflict)</h3>
            </div>
            <p className="text-xs text-gray-300 leading-relaxed">
              Another device made concurrent modifications while this client was working offline. Please select the state version to reconcile with the authority timeline:
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="border border-cyan-500/30 rounded-lg p-3 bg-cyan-950/20 space-y-2">
                <span className="text-xs font-mono font-semibold text-cyan-300">Local Machine State</span>
                <pre className="text-[10px] font-mono text-gray-300 bg-black/40 p-2 rounded max-h-36 overflow-auto">
                  {JSON.stringify(activeConflict.localState.unsavedWork.formDrafts, null, 2)}
                </pre>
                <button
                  onClick={() => resolveConflictManually(activeConflict.localState)}
                  className="w-full py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded text-xs font-medium transition-colors"
                >
                  Accept Local Work
                </button>
              </div>

              <div className="border border-amber-500/30 rounded-lg p-3 bg-amber-950/20 space-y-2">
                <span className="text-xs font-mono font-semibold text-amber-300">Remote Node Divergence</span>
                <pre className="text-[10px] font-mono text-gray-300 bg-black/40 p-2 rounded max-h-36 overflow-auto">
                  {JSON.stringify(activeConflict.remoteState.unsavedWork.formDrafts, null, 2)}
                </pre>
                <button
                  onClick={() => resolveConflictManually(activeConflict.remoteState)}
                  className="w-full py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-medium transition-colors"
                >
                  Adopt Remote Work
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. Device Pairing Modal */}
      <DevicePairingModal
        isOpen={isPairingModalOpen}
        onClose={() => setIsPairingModalOpen(false)}
      />

      {/* 8. Footer */}
      <footer className="border-t border-gray-800/80 bg-[#080d18] px-6 py-2 flex items-center justify-between text-[11px] font-mono text-gray-400">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <Laptop className="w-3.5 h-3.5 text-cyan-400" />
            Host Engine: Active
          </span>
          <span className="flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
            Synced Devices: {connectedPeers.length + 1}
          </span>
          <span className="flex items-center gap-1.5">
            <Database className="w-3.5 h-3.5 text-emerald-400" />
            IndexedDB: Healthy (RFC 6902)
          </span>
        </div>
        <div className="text-gray-500">
          SpectoV SNH &apos;26 | Target 01SNH-WD-01
        </div>
      </footer>
    </main>
  );
}