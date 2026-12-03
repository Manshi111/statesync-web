"use client";

import React from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import { Layers, CheckCircle2, FileEdit, Clock, CheckSquare } from "lucide-react";

export default function WorkflowWizard() {
  const { opState, updateOperationalState } = useStateSyncStore();
  const { workflow, unsavedWork, partialActions, permissions } = opState;

  const setWorkflowStep = (step: 1 | 2 | 3 | 4) => {
    updateOperationalState((s) => {
      s.workflow.currentStep = step;
      return s;
    }, `Moved Workflow to Stage ${step}`);
  };

  const steps = [
    { step: 1 as const, title: "Schema Draft", desc: "Design tables" },
    { step: 2 as const, title: "Failover Config", desc: "APAC redundant routes" },
    { step: 3 as const, title: "Load Benchmark", desc: "50,000 req/sec" },
    { step: 4 as const, title: "Prod Signoff", desc: "Multi-sig approval" },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-indigo-400" />
            Multi-Stage Operational Workflow
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Stage location, form inputs and in-flight actions survive browser crashes &amp; device swaps.
          </p>
        </div>
        <span className="text-xs bg-indigo-500/20 text-indigo-300 font-mono px-3 py-1 rounded-full border border-indigo-500/30">
          Stage {workflow.currentStep} of 4
        </span>
      </div>

      {/* 4-Step Interactive Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {steps.map((s) => {
          const isCurrent = workflow.currentStep === s.step;
          const isPast = workflow.currentStep > s.step;
          return (
            <button
              key={s.step}
              onClick={() => setWorkflowStep(s.step)}
              className={`p-3 rounded-xl border text-left transition-all ${
                isCurrent
                  ? "bg-indigo-600/20 border-indigo-500 text-white shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/50"
                  : isPast
                  ? "bg-slate-950/80 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-950 border-slate-800 text-slate-500 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono">Stage 0{s.step}</span>
                {isPast && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
              </div>
              <p className="text-xs font-semibold truncate">{s.title}</p>
              <p className="text-[10px] text-slate-500 truncate mt-0.5">{s.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Unsaved Work (Live Drafts Synced on Every Keystroke) */}
      <div className="space-y-4 pt-3 border-t border-slate-800">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <FileEdit className="w-3.5 h-3.5 text-indigo-400" />
              Dashboard Title (Unsaved Live Draft):
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              Synced on keystroke
            </span>
          </label>
          <input
            type="text"
            value={unsavedWork.dashboardTitle}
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
              Incident Response Notes (Unsaved Draft):
            </label>
            <textarea
              rows={3}
              value={unsavedWork.descriptionDraft}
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
            <label className="block text-xs font-medium text-slate-300 mb-1 flex justify-between">
              <span>Failover SQL Migration:</span>
              {!permissions.canEditSchema && (
                <span className="text-rose-400 font-mono text-[10px]">🔒 Locked</span>
              )}
            </label>
            <textarea
              rows={3}
              disabled={!permissions.canEditSchema}
              value={unsavedWork.sqlQueryDraft}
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

      {/* Partially Completed Actions (Progress & Checklist) */}
      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
        <div>
          <div className="flex justify-between text-xs mb-1.5">
            <span className="text-slate-300 font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              Batch Migration Pipeline (Partially Completed Action):
            </span>
            <span className="text-amber-400 font-bold font-mono">
              {partialActions.batchMigrationProgress}%
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={partialActions.batchMigrationProgress}
            onChange={(e) =>
              updateOperationalState((s) => {
                s.partialActions.batchMigrationProgress = Number(e.target.value);
                return s;
              }, `Migration at ${e.target.value}%`)
            }
            className="w-full accent-indigo-500 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {partialActions.deploymentChecklist.map((item, idx) => (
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
    </div>
  );
}