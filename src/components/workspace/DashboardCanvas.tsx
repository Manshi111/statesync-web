"use client";

import React from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import { LayoutGrid, Cpu, Activity, Database, Check } from "lucide-react";

export default function DashboardCanvas() {
  const { opState, updateOperationalState } = useStateSyncStore();
  const { widgets, activeWidgetId } = opState.selectedComponents;
  const canEdit = opState.permissions.canEditSchema;

  const selectWidget = (id: string, title: string) => {
    updateOperationalState((s) => {
      s.selectedComponents.activeWidgetId = id;
      return s;
    }, `Selected Component: ${title}`);
  };

  const activeWidget = widgets.find((w) => w.id === activeWidgetId);

  return (
    <div
      style={{
        transform: `scale(${opState.uiPosition.canvasZoom / 100})`,
        transformOrigin: "top left",
      }}
      className="bg-slate-900 border border-slate-800 rounded-2xl p-6 transition-transform duration-200 shadow-xl"
    >
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-indigo-400" />
            Operational Widget Designer &amp; Canvas
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Click any widget to select and modify its operational config across all terminals.
          </p>
        </div>
        <span className="text-xs font-mono bg-slate-950 border border-slate-800 text-indigo-300 px-3 py-1 rounded-full">
          Selected: <strong className="text-white">{activeWidget?.title || "None"}</strong>
        </span>
      </div>

      {/* Widget Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {widgets.map((widget) => {
          const isSelected = activeWidgetId === widget.id;
          return (
            <div
              key={widget.id}
              onClick={() => selectWidget(widget.id, widget.title)}
              className={`p-4 rounded-xl border cursor-pointer transition-all relative overflow-hidden group ${
                isSelected
                  ? "bg-indigo-950/70 border-indigo-500 shadow-lg shadow-indigo-500/10 ring-1 ring-indigo-500"
                  : "bg-slate-950 border-slate-800 hover:border-slate-700 hover:bg-slate-900/60"
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  {widget.type === "chart" && <Activity className="w-3 h-3 text-indigo-400" />}
                  {widget.type === "metric" && <Cpu className="w-3 h-3 text-amber-400" />}
                  {widget.type === "log" && <Database className="w-3 h-3 text-emerald-400" />}
                  {widget.type}
                </span>
                {isSelected && (
                  <span className="flex h-2 w-2 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
                  </span>
                )}
              </div>

              <h3 className="text-xs font-bold text-white mb-2 group-hover:text-indigo-300 transition">
                {widget.title}
              </h3>

              <div className="bg-slate-900/90 rounded-lg p-2.5 border border-slate-800/80">
                <p className="text-[11px] font-mono text-emerald-400 truncate">
                  {widget.configDraft}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unsaved Widget Configuration Draft */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
        <div className="flex items-center justify-between mb-2">
          <label className="text-xs font-semibold text-slate-300">
            Telemetry Filter Query (Live Synchronized Draft):
          </label>
          {!canEdit && (
            <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
              🔒 Locked (Requires Editor/Admin Role)
            </span>
          )}
        </div>
        <input
          type="text"
          disabled={!canEdit}
          value={activeWidget?.configDraft || ""}
          onChange={(e) => {
            if (!activeWidgetId) return;
            updateOperationalState((s) => {
              const target = s.selectedComponents.widgets.find((w) => w.id === activeWidgetId);
              if (target) target.configDraft = e.target.value;
              return s;
            }, `Updated Telemetry for ${activeWidgetId}`);
          }}
          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-emerald-300 focus:border-indigo-500 outline-none disabled:opacity-40"
          placeholder="Enter live query parameters..."
        />
      </div>
    </div>
  );
}