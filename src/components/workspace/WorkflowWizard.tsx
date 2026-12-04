// src/components/workspace/WorkflowWizard.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { 
  GitBranch, 
  CheckCircle2, 
  Circle, 
  FileCode2, 
  Sliders, 
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useStateSyncStore } from '../../store/useStateSyncStore';
import { OperationalState } from '../../types/statesync';

const STAGES = ['DRAFT', 'STAGING', 'VALIDATION', 'DEPLOYED', 'ROLLBACK'] as const;

// Static Checklist - isme kabhi 'undefined' error nahi aa sakta
const PREFLIGHT_CHECKLIST = [
  { id: 'check-1', label: 'Verify database read-replicas sync status' },
  { id: 'check-2', label: 'Execute pre-flight schema dry-run' },
  { id: 'check-3', label: 'Confirm zero-downtime blue/green routing' },
];

export default function WorkflowWizard() {
  const { state, updateState } = useStateSyncStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div className="p-8 text-center text-gray-500 font-mono text-xs">
        Loading Workflow Subsystem...
      </div>
    );
  }

  // Safe Fallbacks
  const workflow = state?.workflow || {
    stage: 'STAGING',
    currentStepIndex: 1,
    isComplete: false,
    checklistProgress: {},
  };

  const unsavedWork = state?.unsavedWork || {
    formDrafts: { deploymentTitle: '', incidentNotes: '', sqlMigrationScript: '' },
    canvasScratchpad: '',
    dirtyFields: [],
  };

  const partialActions = state?.partialActions || {
    migrationPercentage: 42,
    uploadProgress: 0,
    activeBatchJobId: 'BATCH_JOB_99182',
  };

  const handleStageChange = (stage: typeof STAGES[number]) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      workflow: {
        ...prev.workflow,
        stage,
      },
    }));
  };

  const handleChecklistToggle = (itemId: string) => {
    updateState((prev: OperationalState) => {
      const currentChecks = prev.workflow?.checklistProgress || {};
      return {
        ...prev,
        workflow: {
          ...prev.workflow,
          checklistProgress: {
            ...currentChecks,
            [itemId]: !currentChecks[itemId],
          },
        },
      };
    });
  };

  const handleDraftChange = (field: 'deploymentTitle' | 'incidentNotes' | 'sqlMigrationScript', value: string) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      unsavedWork: {
        ...prev.unsavedWork,
        formDrafts: {
          ...prev.unsavedWork?.formDrafts,
          [field]: value,
        },
      },
    }));
  };

  const handleMigrationSlider = (val: number) => {
    updateState((prev: OperationalState) => ({
      ...prev,
      partialActions: {
        ...prev.partialActions,
        migrationPercentage: val,
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* 1. Sequential Workflow Stages */}
      <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-5 h-5 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white tracking-wide">
              Sequential Rollout Lifecycle
            </h2>
          </div>
          <span className="text-[10px] font-mono bg-cyan-950/60 text-cyan-300 border border-cyan-800/50 px-2 py-0.5 rounded">
            Active Stage: {workflow.stage}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {STAGES.map((stg) => {
            const isCurrent = workflow.stage === stg;
            return (
              <button
                key={stg}
                type="button"
                onClick={() => handleStageChange(stg)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  isCurrent
                    ? 'bg-cyan-950/40 border-cyan-500/60 text-cyan-200 shadow-lg shadow-cyan-950/50'
                    : 'bg-[#070b14] border-gray-800 hover:border-gray-700 text-gray-400'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold">
                  {isCurrent ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400" />
                  ) : (
                    <Circle className="w-3.5 h-3.5 text-gray-600" />
                  )}
                  {stg}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Unsaved Work Drafts & SQL Editor */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-5 space-y-3">
          <label className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            Deployment Title Draft
          </label>
          <input
            type="text"
            value={unsavedWork.formDrafts?.deploymentTitle || ''}
            onChange={(e) => handleDraftChange('deploymentTitle', e.target.value)}
            className="w-full bg-[#070b14] border border-gray-800 rounded-lg px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
          />

          <label className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5 pt-2">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
            Live Incident Notes
          </label>
          <textarea
            rows={4}
            value={unsavedWork.formDrafts?.incidentNotes || ''}
            onChange={(e) => handleDraftChange('incidentNotes', e.target.value)}
            placeholder="Draft notes here... synced across devices instantly"
            className="w-full bg-[#070b14] border border-gray-800 rounded-lg p-3 text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-5 space-y-3">
          <label className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
            Unsaved SQL Migration Buffer
          </label>
          <textarea
            rows={8}
            value={unsavedWork.formDrafts?.sqlMigrationScript || ''}
            onChange={(e) => handleDraftChange('sqlMigrationScript', e.target.value)}
            placeholder="ALTER TABLE..."
            className="w-full bg-black/60 border border-gray-800 rounded-lg p-3 text-xs font-mono text-emerald-400 focus:outline-none focus:border-indigo-500 leading-relaxed"
          />
        </div>
      </div>

      {/* 3. Partial Actions (Migration Slider & Deployment Checklist) */}
      <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <span className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            Partial Action: Node Data Migration
          </span>
          <span className="text-xs font-mono font-bold text-cyan-300">
            {partialActions.migrationPercentage}% Completed
          </span>
        </div>

        <input
          type="range"
          min="0"
          max="100"
          value={partialActions.migrationPercentage || 0}
          onChange={(e) => handleMigrationSlider(Number(e.target.value))}
          className="w-full accent-cyan-500 cursor-pointer"
        />

        {/* Pre-flight Gate Checks */}
        <div className="pt-2 space-y-2">
          <span className="text-xs font-mono uppercase tracking-wider text-gray-400">
            Pre-flight Gate Checks
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {PREFLIGHT_CHECKLIST.map((item) => {
              const isChecked = !!workflow.checklistProgress?.[item.id];
              return (
                <div
                  key={item.id}
                  onClick={() => handleChecklistToggle(item.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    isChecked
                      ? 'bg-emerald-950/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#070b14] border-gray-800 text-gray-400 hover:border-gray-700'
                  }`}
                >
                  <div className="flex items-center gap-2 text-xs font-medium">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      readOnly
                      className="accent-emerald-500 rounded"
                    />
                    <span>{item.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}