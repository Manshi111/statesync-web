"use client";

import React from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import { Shield, Lock, Unlock, Rocket } from "lucide-react";

export default function RoleMatrix() {
  const { opState, setRole } = useStateSyncStore();
  const { permissions } = opState;

  const roles = [
    {
      role: "admin" as const,
      label: "Admin",
      desc: "Full operational access. Can edit schema, trigger production rollout and override conflict merges.",
    },
    {
      role: "editor" as const,
      label: "Editor",
      desc: "Can edit dashboard widgets, forms and scratchpads. Production deployment is strictly locked.",
    },
    {
      role: "viewer" as const,
      label: "Viewer",
      desc: "Read-only telemetry access. All inputs and deployment controls are locked.",
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
      <div>
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-indigo-400" />
          Role-Based Operational Permissions (RBAC Matrix)
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Permissions state enforces operational security barriers synchronized across terminals.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {roles.map((item) => {
          const isCurrent = permissions.currentRole === item.role;
          return (
            <button
              key={item.role}
              onClick={() => setRole(item.role)}
              className={`p-4 rounded-xl border text-left transition-all ${
                isCurrent
                  ? "bg-indigo-950/70 border-indigo-500 text-white shadow-md shadow-indigo-500/10 ring-1 ring-indigo-500/50"
                  : "bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold uppercase tracking-wider">{item.label}</span>
                {isCurrent ? (
                  <Unlock className="w-3.5 h-3.5 text-indigo-400" />
                ) : (
                  <Lock className="w-3.5 h-3.5 text-slate-600" />
                )}
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">{item.desc}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-slate-200">
            Production Rollout Action Barrier:
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {permissions.canDeploy
              ? "Authorized: Your current terminal role (Admin) permits live production deployment."
              : "Access Denied: Current role cannot trigger deployment actions. Switch to Admin above to unlock."}
          </p>
        </div>
        <button
          disabled={!permissions.canDeploy}
          onClick={() => alert("🎉 Production Deployment Triggered with Reconstructed State!")}
          className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-30 disabled:hover:bg-indigo-600 transition shadow-lg shadow-indigo-600/20 flex items-center gap-2"
        >
          <Rocket className="w-3.5 h-3.5" />
          {permissions.canDeploy ? "Execute Rollout" : "🔒 Locked (Admin Only)"}
        </button>
      </div>
    </div>
  );
}