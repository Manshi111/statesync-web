// src/components/sync/TimeTravelInspector.tsx
'use client';

import React, { useState } from 'react';
import { History, RotateCcw, FastForward, Play, CheckCircle, ShieldAlert, Clock } from 'lucide-react';
import { useStateSyncStore } from '../../store/useStateSyncStore';

export default function TimeTravelInspector() {
  const { version, snapshotsHistory, restoreSnapshotVersion } = useStateSyncStore();
  const [selectedVer, setSelectedVer] = useState<number>(version);

  const activeSnap = snapshotsHistory.find((s) => s.version === selectedVer) || snapshotsHistory[snapshotsHistory.length - 1];

  const handleSliderChange = (v: number) => {
    setSelectedVer(v);
  };

  const handleRestore = () => {
    restoreSnapshotVersion(selectedVer);
  };

  return (
    <div className="bg-[#0b101b] border border-cyan-500/30 rounded-xl p-5 space-y-5">
      <div className="flex items-center justify-between border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-cyan-400" />
          <h3 className="text-sm font-semibold text-white tracking-wide flex items-center gap-2">
            Time-Travel Event Sourcing Inspector
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
              Deterministic RFC 6902
            </span>
          </h3>
        </div>
        <span className="text-xs font-mono text-gray-400">
          History Depth: <span className="text-cyan-300 font-bold">{snapshotsHistory.length}</span> Snapshots
        </span>
      </div>

      {/* Scrubber Controls */}
      <div className="space-y-2 bg-[#070b14] border border-gray-800 rounded-xl p-4">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-gray-400 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-cyan-400" />
            Timeline Position: <span className="text-cyan-300 font-bold">Version {selectedVer}</span>
          </span>
          <span className="text-gray-500">
            Current Live: <span className="text-emerald-400 font-bold">v{version}</span>
          </span>
        </div>

        <input
          type="range"
          min="1"
          max={Math.max(1, version)}
          value={selectedVer}
          onChange={(e) => handleSliderChange(Number(e.target.value))}
          className="w-full accent-cyan-400 cursor-pointer h-2 bg-gray-800 rounded-lg"
        />

        <div className="flex items-center justify-between pt-1">
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedVer(Math.max(1, selectedVer - 1))}
              disabled={selectedVer <= 1}
              className="px-2.5 py-1 text-[11px] font-mono rounded bg-gray-800 hover:bg-gray-700 text-gray-300 disabled:opacity-40"
            >
              Step Back
            </button>
            <button
              onClick={() => setSelectedVer(Math.min(version, selectedVer + 1))}
              disabled={selectedVer >= version}
              className="px-2.5 py-1 text-[11px] font-mono rounded bg-gray-800 hover:bg-gray-700 text-gray-300 disabled:opacity-40"
            >
              Step Forward
            </button>
            <button
              onClick={() => setSelectedVer(version)}
              className="px-2.5 py-1 text-[11px] font-mono rounded bg-cyan-950/60 border border-cyan-800 text-cyan-300 hover:bg-cyan-900/60"
            >
              Jump to Live
            </button>
          </div>

          <button
            onClick={handleRestore}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-medium transition-colors shadow-lg shadow-cyan-950"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore State to v{selectedVer}
          </button>
        </div>
      </div>

      {/* Snapshot Preview Box */}
      {activeSnap && (
        <div className="space-y-2">
          <span className="text-[11px] font-mono uppercase tracking-wider text-gray-400">
            Snapshot State Signature (v{activeSnap.version})
          </span>
          <pre className="text-[10px] font-mono bg-black/60 border border-gray-800 rounded-lg p-3 text-cyan-200/90 max-h-36 overflow-auto">
            {JSON.stringify(
              {
                workflowStage: activeSnap.state.workflow.stage,
                checklistProgress: activeSnap.state.workflow.checklistProgress,
                netROI: activeSnap.state.tempCalculations.calculatedNetROI,
                activeDraftTitle: activeSnap.state.unsavedWork.formDrafts.deploymentTitle,
                viewportZoom: activeSnap.state.uiPosition.viewportZoom,
              },
              null,
              2
            )}
          </pre>
        </div>
      )}
    </div>
  );
}