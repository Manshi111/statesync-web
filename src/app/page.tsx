"use client";

import React, { useEffect, useState } from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import DashboardCanvas from "@/components/workspace/DashboardCanvas";
import WorkflowWizard from "@/components/workspace/WorkflowWizard";
import CalcScratchpad from "@/components/workspace/CalcScratchpad";
import RoleMatrix from "@/components/workspace/RoleMatrix";
import {
  Wifi,
  WifiOff,
  GitMerge,
  History,
  Layers,
  Calculator,
  Shield,
  RefreshCw,
  AlertTriangle,
  Cloud,
  LayoutGrid,
  ZoomIn,
  ZoomOut,
  Activity,
} from "lucide-react";

export default function StateSyncStudio() {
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

  // UI Position: Automatically track Scroll Position & sync it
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

  const setActiveTab = (tab: "canvas" | "workflow" | "analytics" | "permissions") => {
    updateOperationalState((s) => {
      s.navigation.activeTab = tab;
      return s;
    }, `Switched Tab to ${tab.toUpperCase()}`);
  };

  const adjustZoom = (delta: number) => {
    updateOperationalState((s) => {
      const nextZoom = Math.min(Math.max(s.uiPosition.canvasZoom + delta, 60), 160);
      s.uiPosition.canvasZoom = nextZoom;
      return s;
    }, `Adjusted Zoom to ${opState.uiPosition.canvasZoom + delta}%`);
  };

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
    <div
      className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16 selection:bg-indigo-500 selection:text-white"
      suppressHydrationWarning
    >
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
                <code className="text-amber-300 bg-amber-950/40 px-1 py-0.5 rounded border border-amber-500/20">
                  {sessionId}
                </code>
              </p>
            </div>
          </div>

          {/* Action Simulator Controls for Judges */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Role Switcher */}
            <div className="flex items-center bg-slate-950 rounded-lg p-1 border border-slate-800 shadow-inner">
              <Shield className="w-3.5 h-3.5 text-indigo-400 mx-2" />
              {(["admin", "editor", "viewer"] as const).map((r) => (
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

        {/* 2. NAVIGATION SUB-BAR (Navigation State Sync) */}
        <div className="max-w-7xl mx-auto mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between">
          <nav className="flex items-center gap-1">
            {[
              { id: "canvas", label: "1. Dashboard Canvas", icon: LayoutGrid },
              { id: "workflow", label: "2. Workflow Wizard", icon: Layers },
              { id: "analytics", label: "3. ROI Scratchpad", icon: Calculator },
              { id: "permissions", label: "4. RBAC Matrix", icon: Shield },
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

      {/* 3. RESUME BANNER ("You were editing this...") */}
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
              </div>

              <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800 space-y-1.5">
                <p className="font-bold text-amber-400 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  Remote Cloud State ({conflictEnvelope.deviceName})
                </p>
                <p className="text-slate-300"><span className="text-slate-500">Title:</span> {conflictEnvelope.state.unsavedWork.dashboardTitle}</p>
                <p className="text-slate-300"><span className="text-slate-500">Workflow:</span> Step {conflictEnvelope.state.workflow.currentStep}/4</p>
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
                ✨ Smart 3-Way Merge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. MODULAR WORKSPACE TABS */}
      <main className="max-w-7xl mx-auto px-6 mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {opState.navigation.activeTab === "canvas" && <DashboardCanvas />}
          {opState.navigation.activeTab === "workflow" && <WorkflowWizard />}
          {opState.navigation.activeTab === "analytics" && <CalcScratchpad />}
          {opState.navigation.activeTab === "permissions" && <RoleMatrix />}
        </div>

        {/* RIGHT COLUMN: STATE TELEMETRY & TIME-TRAVEL */}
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
              Only mutated operational slices are transmitted over WebSockets:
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