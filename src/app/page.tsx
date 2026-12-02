
"use client";

import React, { useEffect, useState } from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import {
  Wifi,
  WifiOff,
  GitMerge,
  History,
  Layers,
  CheckSquare,
  Calculator,
  Shield,
  RefreshCw,
  AlertTriangle,
  Cloud,
  LayoutGrid,
  Lock,
  Unlock,
  ZoomIn,
  ZoomOut,
  Activity,
  CheckCircle2,
} from "lucide-react";

export default function StateSyncStudio() {
  // Fix 1: Mounted Guard to eliminate any SSR vs Client Hydration differences
  const [mounted, setMounted] = useState(false);

  const {
    sessionId,
    version,
    deviceName,
    opState,
    simulatedOffline,
    isCloudConnected,
    syncStatus,
    pendingOutboxCount,
    lastDiff,
    snapshots,
    showResumeBanner,
    restoredFromDevice,
    conflictEnvelope,
    initSession,
    updateOperationalState,
    setRole,
    toggleSimulatedOffline,
    triggerSimulatedConflict,
    resolveConflict,
    restoreSnapshot,
    dismissResumeBanner,
  } = useStateSyncStore();

  useEffect(() => {
    setMounted(true);
    initSession();
  }, [initSession]);

  // UI Position: Automatically track Scroll Position
  useEffect(() => {
    if (!mounted) return;
    let timeout: NodeJS.Timeout;
    const handleScroll = () => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        updateOperationalState((s) => {
          s.uiPosition.scrollY = Math.round(window.scrollY);
          return s;
        }, "Scroll Position Updated");
      }, 150);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(timeout);
    };
  }, [mounted, updateOperationalState]);

  // Navigation Tab Switcher
  const setActiveTab = (tab: 'canvas' | 'workflow' | 'analytics' | 'permissions') => {
    updateOperationalState((s) => {
      s.navigation.activeTab = tab;
      return s;
    }, `Switched Tab to ${tab.toUpperCase()}`);
  };

  // Zoom Canvas
  const adjustZoom = (delta: number) => {
    updateOperationalState((s) => {
      const nextZoom = Math.min(Math.max(s.uiPosition.canvasZoom + delta, 60), 160);
      s.uiPosition.canvasZoom = nextZoom;
      return s;
    }, `Adjusted Zoom to ${opState.uiPosition.canvasZoom + delta}%`);
  };

  // Prevent rendering on server before client mounts
  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 font-mono text-xs">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
          Initializing StateSync Operational Engine...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16 selection:bg-indigo-500 selection:text-white" suppressHydrationWarning>
      {/* 1. TOP HEADER & TELEMETRY BAR */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 py-3.5 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  StateSync <span className="text-indigo-400 font-light">Studio</span>
                </h1>
                <span className="text-[11px] font-mono bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 px-2 py-0.5 rounded-md">
                  v{version}
                </span>
                {isCloudConnected ? (
                  <span className="text-[10px] font-mono bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Cloud className="w-3 h-3" />
                    Cloud Realtime
                  </span>
                ) : (
                  <span className="text-[10px] font-mono bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                    Local Sync
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Current Terminal: <strong className="text-slate-200">{deviceName}</strong> | Session:{" "}
                <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded border border-amber-500/20">{sessionId}</code>
              </p>
            </div>
          </div>

          {/* Action Simulator Controls for Judges */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Role Switcher */}
            <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 shadow-inner">
              <Shield className="w-3.5 h-3.5 text-indigo-400 mx-2" />
              {(['admin', 'editor', 'viewer'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRole(r)}
                  className={`px-2.5 py-1 text-xs rounded-md font-medium capitalize transition-all ${
                    opState.permissions.currentRole === r
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-semibold"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {/* Offline Simulation Button */}
            <button
              onClick={toggleSimulatedOffline}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all shadow-sm ${
                simulatedOffline
                  ? "bg-amber-500/20 border-amber-500 text-amber-300 animate-pulse"
                  : "bg-emerald-500/10 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/20"
              }`}
            >
              {simulatedOffline ? <WifiOff className="w-3.5 h-3.5" /> : <Wifi className="w-3.5 h-3.5" />}
              {simulatedOffline ? `Offline (Queued: ${pendingOutboxCount})` : "Network Active"}
            </button>

            {/* Conflict Simulation Button */}
            <button
              onClick={triggerSimulatedConflict}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-500/15 border border-rose-500/40 text-rose-300 hover:bg-rose-500/25 transition-all"
            >
              <GitMerge className="w-3.5 h-3.5" />
              Simulate Conflict
            </button>
          </div>
        </div>

        {/* 2. NAVIGATION SUB-BAR */}
        <div className="max-w-7xl mx-auto mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
          <nav className="flex items-center gap-1">
            {[
              { id: 'canvas', label: '1. Dashboard Canvas', icon: LayoutGrid },
              { id: 'workflow', label: '2. Workflow Wizard', icon: Layers },
              { id: 'analytics', label: '3. ROI Scratchpad', icon: Calculator },
              { id: 'permissions', label: '4. RBAC Matrix', icon: Shield },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = opState.navigation.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-slate-800 text-white border border-slate-700 shadow-sm"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Canvas Zoom & UI Position Telemetry */}
          <div className="hidden sm:flex items-center gap-2 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800 text-[11px] text-slate-400 font-mono">
            <span>Scroll: {opState.uiPosition.scrollY}px</span>
            <span className="text-slate-700">|</span>
            <span>Zoom: {opState.uiPosition.canvasZoom}%</span>
            <button
              onClick={() => adjustZoom(-10)}
              className="p-1 hover:text-white transition"
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => adjustZoom(10)}
              className="p-1 hover:text-white transition"
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* 3. RESUME BANNER */}
      {showResumeBanner && (
        <div className="max-w-7xl mx-auto px-6 mt-6">
          <div className="bg-gradient-to-r from-indigo-950/90 via-slate-900 to-indigo-950/90 border border-indigo-500/40 rounded-xl p-4 flex items-center justify-between shadow-2xl">
            <div className="flex items-center gap-3.5">
              <div className="p-2 bg-indigo-600/20 border border-indigo-500/30 rounded-lg text-indigo-400">
                <RefreshCw className="w-5 h-5 animate-spin" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white flex items-center gap-2">
                  Exact Working State Reconstructed
                  <span className="text-[10px] bg-indigo-500/20 text-indigo-300 font-mono px-2 py-0.5 rounded">
                    From: {restoredFromDevice}
                  </span>
                </p>
                <p className="text-xs text-indigo-200/80 mt-0.5">
                  Resumed active session at <strong>Stage {opState.workflow.currentStep}/4</strong> on dashboard{" "}
                  <strong>&ldquo;{opState.unsavedWork.dashboardTitle}&rdquo;</strong> with unsaved incident notes, selected widgets &amp; ROI formulas preserved.
                </p>
              </div>
            </div>
            <button
              onClick={dismissResumeBanner}
              className="text-xs bg-indigo-600 hover:bg-indigo-500 text-white font-medium px-4 py-2 rounded-lg transition shadow-md shadow-indigo-600/30"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* 4. CONFLICT RESOLVER MODAL */}
      {syncStatus === "conflict_detected" && conflictEnvelope && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/60 rounded-2xl max-w-2xl w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3 text-rose-400 mb-3">
              <div className="p-2 bg-rose-500/10 rounded-lg border border-rose-500/30">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white">Cross-Device State Conflict Detected!</h2>
                <p className="text-xs text-rose-300/80">Version divergence between local offline outbox and remote terminal.</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 my-4 text-xs">
              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <p className="font-bold text-indigo-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-indigo-400" />
                  Local Offline State ({deviceName})
                </p>
                <p className="text-slate-300"><span className="text-slate-500">Title:</span> {opState.unsavedWork.dashboardTitle}</p>
                <p className="text-slate-300"><span className="text-slate-500">Workflow:</span> Step {opState.workflow.currentStep}/4</p>
                <p className="text-slate-300"><span className="text-slate-500">Threshold:</span> {opState.unsavedWork.alertThresholdInput}ms</p>
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <p className="font-bold text-amber-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Remote Cloud State ({conflictEnvelope.deviceName})
                </p>
                <p className="text-slate-300"><span className="text-slate-500">Title:</span> {conflictEnvelope.state.unsavedWork.dashboardTitle}</p>
                <p className="text-slate-300"><span className="text-slate-500">Workflow:</span> Step {conflictEnvelope.state.workflow.currentStep}/4</p>
                <p className="text-slate-300"><span className="text-slate-500">Threshold:</span> {conflictEnvelope.state.unsavedWork.alertThresholdInput}ms</p>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-2 border-t border-slate-800">
              <button
                onClick={() => resolveConflict("keep_local")}
                className="px-3.5 py-2 rounded-lg text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
              >
                Keep Local
              </button>
              <button
                onClick={() => resolveConflict("accept_remote")}
                className="px-3.5 py-2 rounded-lg text-xs bg-amber-600/80 hover:bg-amber-600 text-white transition"
              >
                Take Remote
              </button>
              <button
                onClick={() => resolveConflict("smart_merge")}
                className="px-4 py-2 rounded-lg text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition shadow-lg shadow-emerald-600/30"
              >
                ✨ Smart 3-Way Merge (Non-Destructive)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MAIN WORKSPACE CONTENT AREA */}
      <main className="max-w-7xl mx-auto px-6 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* TAB 1: CANVAS DESIGNER */}
          {opState.navigation.activeTab === 'canvas' && (
            <section
              style={{ transform: `scale(${opState.uiPosition.canvasZoom / 100})`, transformOrigin: "top left" }}
              className="bg-slate-900 border border-slate-800 rounded-xl p-5 transition-transform duration-200"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <LayoutGrid className="w-4 h-4 text-indigo-400" />
                    Selected Components &amp; Operational Widgets
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Click any card to select component state across devices.</p>
                </div>
                <span className="text-xs font-mono bg-slate-800 text-indigo-300 px-2 py-1 rounded border border-slate-700">
                  Active: {opState.selectedComponents.activeWidgetId || "None"}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-5">
                {opState.selectedComponents.widgets.map((widget) => {
                  const isSelected = opState.selectedComponents.activeWidgetId === widget.id;
                  return (
                    <div
                      key={widget.id}
                      onClick={() =>
                        updateOperationalState((s) => {
                          s.selectedComponents.activeWidgetId = widget.id;
                          return s;
                        }, `Selected Widget ${widget.title}`)
                      }
                      className={`p-4 rounded-xl border cursor-pointer transition-all relative overflow-hidden group ${
                        isSelected
                          ? "bg-indigo-950/70 border-indigo-500 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500"
                          : "bg-slate-950 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                          {widget.type}
                        </span>
                        {isSelected && (
                          <span className="h-2 w-2 rounded-full bg-indigo-400 animate-ping" />
                        )}
                      </div>
                      <h3 className="text-xs font-bold text-white mb-1.5 group-hover:text-indigo-300 transition">
                        {widget.title}
                      </h3>
                      <div className="bg-slate-900/90 rounded p-2 border border-slate-800/80">
                        <p className="text-[11px] font-mono text-emerald-400 truncate">
                          {widget.configDraft}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Selected Widget Query Config (Live Synchronized Draft):
                </label>
                <input
                  type="text"
                  disabled={!opState.permissions.canEditSchema}
                  value={
                    opState.selectedComponents.widgets.find(
                      (w) => w.id === opState.selectedComponents.activeWidgetId
                    )?.configDraft || ""
                  }
                  onChange={(e) => {
                    const activeId = opState.selectedComponents.activeWidgetId;
                    if (!activeId) return;
                    updateOperationalState((s) => {
                      const target = s.selectedComponents.widgets.find((w) => w.id === activeId);
                      if (target) target.configDraft = e.target.value;
                      return s;
                    }, `Updated Config for ${activeId}`);
                  }}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 focus:border-indigo-500 outline-none disabled:opacity-40"
                  placeholder="Enter telemetry query filter..."
                />
              </div>
            </section>
          )}

          {/* TAB 2: WORKFLOW WIZARD */}
          {opState.navigation.activeTab === 'workflow' && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    Multi-Stage Workflow Execution
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">Stage position &amp; partial actions remain resilient across devices.</p>
                </div>
                <span className="text-xs bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full border border-indigo-500/30">
                  Step {opState.workflow.currentStep} of 4
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {[
                  { step: 1, title: 'Schema Draft' },
                  { step: 2, title: 'Failover Config' },
                  { step: 3, title: 'Load Benchmark' },
                  { step: 4, title: 'Prod Signoff' },
                ].map((s) => {
                  const isCurrent = opState.workflow.currentStep === s.step;
                  const isDone = opState.workflow.currentStep > s.step;
                  return (
                    <button
                      key={s.step}
                      onClick={() =>
                        updateOperationalState((state) => {
                          state.workflow.currentStep = s.step as any;
                          return state;
                        }, `Advanced Workflow to Step ${s.step}`)
                      }
                      className={`p-3 rounded-xl border text-left transition-all ${
                        isCurrent
                          ? "bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/10"
                          : isDone
                          ? "bg-slate-950/80 border-emerald-500/40 text-emerald-300"
                          : "bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-mono">Stage 0{s.step}</span>
                        {isDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
                      </div>
                      <p className="text-xs font-semibold truncate">{s.title}</p>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-4 pt-2 border-t border-slate-800">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Dashboard Deployment Title (Unsaved Live Draft):
                  </label>
                  <input
                    type="text"
                    value={opState.unsavedWork.dashboardTitle}
                    onChange={(e) =>
                      updateOperationalState((s) => {
                        s.unsavedWork.dashboardTitle = e.target.value;
                        s.unsavedWork.lastTypedAt = Date.now();
                        return s;
                      }, "Edited Dashboard Title")
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Incident Briefing Notes (Draft):
                    </label>
                    <textarea
                      rows={3}
                      value={opState.unsavedWork.descriptionDraft}
                      onChange={(e) =>
                        updateOperationalState((s) => {
                          s.unsavedWork.descriptionDraft = e.target.value;
                          return s;
                        }, "Typed Incident Notes")
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Failover SQL Migration (Requires Editor/Admin):
                    </label>
                    <textarea
                      rows={3}
                      disabled={!opState.permissions.canEditSchema}
                      value={opState.unsavedWork.sqlQueryDraft}
                      onChange={(e) =>
                        updateOperationalState((s) => {
                          s.unsavedWork.sqlQueryDraft = e.target.value;
                          return s;
                        }, "Modified SQL Query")
                      }
                      className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 disabled:opacity-40 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-300 font-medium">Batch Data Migration Progress:</span>
                    <span className="text-amber-400 font-bold font-mono">{opState.partialActions.batchMigrationProgress}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={opState.partialActions.batchMigrationProgress}
                    onChange={(e) =>
                      updateOperationalState((s) => {
                        s.partialActions.batchMigrationProgress = Number(e.target.value);
                        return s;
                      }, `Batch Migration at ${e.target.value}%`)
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {opState.partialActions.deploymentChecklist.map((item, idx) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer bg-slate-900 p-2.5 rounded-lg border border-slate-800 hover:border-slate-700 transition"
                    >
                      <input
                        type="checkbox"
                        checked={item.completed}
                        onChange={(e) =>
                          updateOperationalState((s) => {
                            s.partialActions.deploymentChecklist[idx].completed = e.target.checked;
                            return s;
                          }, `Toggled Checklist: ${item.label}`)
                        }
                        className="accent-emerald-500 h-4 w-4"
                      />
                      <span className={item.completed ? "line-through text-slate-500" : ""}>
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* TAB 3: ROI SCRATCHPAD */}
          {opState.navigation.activeTab === 'analytics' && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-5">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-amber-400" />
                  Live Operational Scratchpad &amp; Temporary Calculations
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Calculations in progress survive tab switching &amp; device handoff.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
                  <div>
                    <label className="text-slate-400 font-medium">Monthly Baseline Revenue ($):</label>
                    <input
                      type="number"
                      value={opState.tempCalculations.baseRevenue}
                      onChange={(e) =>
                        updateOperationalState((s) => {
                          const base = Number(e.target.value);
                          s.tempCalculations.baseRevenue = base;
                          s.tempCalculations.calculatedNetROI = Math.round(
                            base * (1 + s.tempCalculations.projectedGrowthPct / 100) -
                              s.tempCalculations.serverCostDeduction
                          );
                          return s;
                        }, "Updated Revenue Baseline")
                      }
                      className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-medium">Growth Projection (%):</label>
                    <input
                      type="number"
                      step="0.5"
                      value={opState.tempCalculations.projectedGrowthPct}
                      onChange={(e) =>
                        updateOperationalState((s) => {
                          const pct = Number(e.target.value);
                          s.tempCalculations.projectedGrowthPct = pct;
                          s.tempCalculations.calculatedNetROI = Math.round(
                            s.tempCalculations.baseRevenue * (1 + pct / 100) -
                              s.tempCalculations.serverCostDeduction
                          );
                          return s;
                        }, "Updated Growth Factor")
                      }
                      className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-slate-400 font-medium">Server Deductions ($):</label>
                    <input
                      type="number"
                      value={opState.tempCalculations.serverCostDeduction}
                      onChange={(e) =>
                        updateOperationalState((s) => {
                          const cost = Number(e.target.value);
                          s.tempCalculations.serverCostDeduction = cost;
                          s.tempCalculations.calculatedNetROI = Math.round(
                            s.tempCalculations.baseRevenue * (1 + s.tempCalculations.projectedGrowthPct / 100) -
                              cost
                          );
                          return s;
                        }, "Updated Server Cost")
                      }
                      className="w-full mt-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono"
                    />
                  </div>
                </div>

                <div className="bg-gradient-to-br from-indigo-950/60 to-slate-950 p-5 rounded-xl border border-indigo-500/30 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400">
                      Calculated Working ROI
                    </span>
                    {/* Fix 2: Explicitly format as 'en-US' so Server and Browser match 100% */}
                    <h3 className="text-3xl font-extrabold text-emerald-400 mt-2 font-mono" suppressHydrationWarning>
                      ${opState.tempCalculations.calculatedNetROI.toLocaleString('en-US')}
                    </h3>
                    <p className="text-xs text-slate-400 mt-2">
                      Formula: <code>(Base * (1 + Growth%)) - ServerCost</code>
                    </p>
                  </div>
                  <div className="pt-4 border-t border-slate-800/80">
                    <span className="text-[11px] text-slate-400">
                      Temporary scratchpad computation stored within operational state envelope.
                    </span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* TAB 4: RBAC PERMISSIONS */}
          {opState.navigation.activeTab === 'permissions' && (
            <section className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <Shield className="w-4 h-4 text-indigo-400" />
                  Role-Based Operational Permissions
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">Permissions state enforces operational barriers that persist across terminals.</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {[
                  { role: 'admin', label: 'Admin', desc: 'Can edit schema, modify SQL and trigger production rollout.' },
                  { role: 'editor', label: 'Editor', desc: 'Can edit widgets and drafts, but deployment button is locked.' },
                  { role: 'viewer', label: 'Viewer', desc: 'Read-only access. SQL editor and inputs are strictly locked.' },
                ].map((item) => {
                  const isCurrent = opState.permissions.currentRole === item.role;
                  return (
                    <button
                      key={item.role}
                      onClick={() => setRole(item.role as any)}
                      className={`p-4 rounded-xl border text-left transition-all ${
                        isCurrent
                          ? "bg-indigo-950/70 border-indigo-500 text-white shadow-md shadow-indigo-500/10"
                          : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold uppercase">{item.label}</span>
                        {isCurrent ? <Unlock className="w-3.5 h-3.5 text-indigo-400" /> : <Lock className="w-3.5 h-3.5 text-slate-600" />}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-slate-200">
                    Production Rollout Action (Permissions Barrier):
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {opState.permissions.canDeploy
                      ? "Your current role (Admin) is authorized to execute deploy actions."
                      : "Action Locked. Upgrade to Admin role in the top header to unlock."}
                  </p>
                </div>
                <button
                  disabled={!opState.permissions.canDeploy}
                  onClick={() => alert("🎉 Production Deployment Triggered with Reconstructed State!")}
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-30 disabled:hover:bg-indigo-600 transition shadow-lg shadow-indigo-600/20"
                >
                  {opState.permissions.canDeploy ? "Execute Deploy" : "🔒 Locked (Admin Only)"}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN: STATE TIME-TRAVEL & JSON DELTA INSPECTOR */}
        <div className="space-y-6">
          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-400" />
                Live JSON Delta Diff
              </h2>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                fast-json-patch
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Only mutated operational slices are transmitted over WebSockets, minimizing latency:
            </p>
            <pre className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-[10px] font-mono text-emerald-300 overflow-x-auto max-h-36">
              {lastDiff.length > 0 ? JSON.stringify(lastDiff, null, 2) : "// State in sync, waiting for mutations..."}
            </pre>
          </section>

          <section className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-400" />
                State Snapshots (Time-Travel)
              </h2>
              <span className="text-[10px] font-mono text-slate-400 bg-slate-800 px-2 py-0.5 rounded">
                IndexedDB
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mb-3">
              Click any past snapshot to reconstruct that exact operational state:
            </p>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {snapshots.map((snap) => (
                <button
                  key={snap.id || snap.version}
                  onClick={() => restoreSnapshot(snap)}
                  className="w-full text-left bg-slate-950 hover:bg-slate-800/80 border border-slate-800/80 hover:border-indigo-500/40 rounded-lg p-2.5 text-xs transition group"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-slate-200 font-medium group-hover:text-indigo-300 truncate">
                      {snap.summary}
                    </span>
                    <span className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded ml-2">
                      v{snap.version}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-mono">
                    Device: {snap.deviceName}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}