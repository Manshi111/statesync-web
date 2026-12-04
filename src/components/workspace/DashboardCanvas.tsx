// src/components/workspace/DashboardCanvas.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Cpu, 
  Activity, 
  HardDrive, 
  CheckCircle, 
  AlertTriangle 
} from 'lucide-react';
import { useStateSyncStore } from '../../store/useStateSyncStore';
import { OperationalState } from '../../types/statesync';

interface CanvasWidget {
  id: string;
  name: string;
  status: 'HEALTHY' | 'DEGRADED' | 'STANDBY';
  latency: string;
  load: string;
}

const WIDGETS_LIST: CanvasWidget[] = [
  { id: 'w-1', name: 'Telemetry Gateway Alpha', status: 'HEALTHY', latency: '12ms', load: '34%' },
  { id: 'w-2', name: 'Edge Worker Node Beta', status: 'DEGRADED', latency: '142ms', load: '89%' },
  { id: 'w-3', name: 'Memory DB Cache Replica', status: 'HEALTHY', latency: '4ms', load: '18%' },
];

export default function DashboardCanvas() {
  const { state, updateState } = useStateSyncStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activeWidgetId = state.selectedComponents?.widgetIds?.[0] || 'w-1';
  const activeWidget = WIDGETS_LIST.find((w) => w.id === activeWidgetId) || WIDGETS_LIST[0];

  const handleZoom = (delta: number) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      uiPosition: {
        ...prev.uiPosition,
        viewportZoom: Math.min(150, Math.max(50, prev.uiPosition.viewportZoom + delta)),
      },
    }));
  };

  const handleResetZoom = () => {
    updateState((prev: OperationalState) => ({
      ...prev,
      uiPosition: {
        ...prev.uiPosition,
        viewportZoom: 100,
      },
    }));
  };

  const handleSelectWidget = (widgetId: string) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      selectedComponents: {
        ...prev.selectedComponents,
        widgetIds: [widgetId],
        focusedElementId: widgetId,
      },
    }));
  };

  const handleScratchpadChange = (val: string) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      unsavedWork: {
        ...prev.unsavedWork,
        canvasScratchpad: val,
      },
    }));
  };

  if (!mounted) {
    return (
      <div className="p-8 text-center text-gray-500 font-mono text-xs">
        Bootstrapping Canvas Subsystem...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Viewport Toolbar */}
      <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
            <Cpu className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-white tracking-wide">
              Infrastructure Topology Viewport
            </h2>
            <p className="text-xs text-gray-400 font-mono">
              Selected: <span className="text-cyan-300 font-bold">{activeWidget.name}</span>
            </p>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2 bg-[#070b14] border border-gray-800 px-3 py-1.5 rounded-lg">
          <button
            type="button"
            onClick={() => handleZoom(-10)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-xs font-mono text-cyan-300 font-bold min-w-[42px] text-center">
            {state.uiPosition.viewportZoom}%
          </span>
          <button
            type="button"
            onClick={() => handleZoom(10)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetZoom}
            className="p-1 rounded text-gray-500 hover:text-gray-300 ml-1"
            title="Reset Zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Topology Cards Grid */}
      <div 
        className="grid grid-cols-1 md:grid-cols-3 gap-4 transition-transform duration-200 origin-top"
        style={{ transform: `scale(${state.uiPosition.viewportZoom / 100})` }}
      >
        {WIDGETS_LIST.map((w) => {
          const isSelected = activeWidgetId === w.id;
          return (
            <div
              key={w.id}
              onClick={() => handleSelectWidget(w.id)}
              className={`p-5 rounded-xl border cursor-pointer transition-all ${
                isSelected
                  ? 'bg-cyan-950/30 border-cyan-400 shadow-lg shadow-cyan-950/50 scale-[1.02]'
                  : 'bg-[#0b101b] border-gray-800/80 hover:border-gray-700 opacity-70 hover:opacity-100'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  {w.id.toUpperCase()}
                </span>
                {w.status === 'HEALTHY' ? (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    <CheckCircle className="w-3 h-3" /> Healthy
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[10px] font-mono text-amber-400 bg-amber-950/40 border border-amber-500/30 px-2 py-0.5 rounded-full">
                    <AlertTriangle className="w-3 h-3" /> Degraded
                  </span>
                )}
              </div>

              <div className="text-sm font-semibold text-gray-200 mt-2">{w.name}</div>

              <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-gray-800/60 text-xs font-mono text-gray-400">
                <div>Latency: <span className="text-white font-semibold">{w.latency}</span></div>
                <div>Node Load: <span className="text-white font-semibold">{w.load}</span></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Unsaved Scratchpad */}
      <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-5 space-y-2">
        <label className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-2">
          <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
          Unsaved Topology Notes (Synced Across Paired Devices)
        </label>
        <textarea
          rows={3}
          value={state.unsavedWork.canvasScratchpad}
          onChange={(e) => handleScratchpadChange(e.target.value)}
          placeholder="Draft cluster notes here. They will survive page reload and mirror to mobile..."
          className="w-full bg-[#070b14] border border-gray-800 rounded-lg p-3 text-xs font-mono text-gray-200 placeholder-gray-600 focus:outline-none focus:border-cyan-500"
        />
      </div>
    </div>
  );
}