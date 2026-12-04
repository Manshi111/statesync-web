'use client';
import React, { useState, useEffect } from 'react';
import { ShieldCheck, ShieldAlert, Lock, Unlock, UserCheck } from 'lucide-react';
import { useStateSyncStore } from '../../store/useStateSyncStore';
import { OperationalState } from '../../types/statesync';

export default function RoleMatrix() {
  const { state, updateState } = useStateSyncStore();
  const { permissions } = state;
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleRoleChange = (newRole: 'ADMIN' | 'EDITOR' | 'VIEWER') => {
    updateState((prev: OperationalState) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        role: newRole,
      },
    }));
  };

  const toggleLock = () => {
    updateState((prev: OperationalState) => ({
      ...prev,
      permissions: {
        ...prev.permissions,
        isLocked: !prev.permissions.isLocked,
      },
    }));
  };

  if (!mounted) {
    return (
      <div className="p-8 text-center text-gray-500 font-mono text-xs">
        Loading Role Matrix...
      </div>
    );
  }

  const roles: Array<'ADMIN' | 'EDITOR' | 'VIEWER'> = ['ADMIN', 'EDITOR', 'VIEWER'];

  return (
    <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-indigo-400" />
          <h2 className="text-sm font-semibold text-white tracking-wide">
            Role-Based Access Control (RBAC) Matrix
          </h2>
        </div>
        <button
          onClick={toggleLock}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-mono border transition-colors ${
            permissions.isLocked
              ? 'bg-rose-950/40 border-rose-500/40 text-rose-300'
              : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
          }`}
        >
          {permissions.isLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
          <span>{permissions.isLocked ? 'State Locked' : 'State Unlocked'}</span>
        </button>
      </div>

      {/* Role Selector Tabs */}
      <div className="grid grid-cols-3 gap-3">
        {roles.map((r) => {
          const isSelected = permissions.role === r;
          return (
            <button
              key={r}
              disabled={permissions.isLocked}
              onClick={() => handleRoleChange(r)}
              className={`p-4 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'bg-indigo-950/40 border-indigo-500/60 shadow-lg shadow-indigo-950/50'
                  : 'bg-[#070b14] border-gray-800/80 hover:border-gray-700 opacity-60'
              } ${permissions.isLocked ? 'cursor-not-allowed opacity-40' : ''}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-white tracking-wider">{r}</span>
                {isSelected && <UserCheck className="w-4 h-4 text-indigo-400" />}
              </div>
              <p className="text-[11px] text-gray-400 mt-2">
                {r === 'ADMIN' && 'Full authority: Write, Migrate, Deploy, Rollback.'}
                {r === 'EDITOR' && 'Draft changes, edit forms, calculate ROI.'}
                {r === 'VIEWER' && 'Read-only telemetry and live session monitoring.'}
              </p>
            </button>
          );
        })}
      </div>

      {/* Scope Telemetry */}
      <div className="bg-[#070b14] border border-gray-800/80 rounded-xl p-4 space-y-2">
        <span className="text-xs font-mono uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 text-indigo-400" />
          Active Granted Scopes
        </span>
        <div className="flex flex-wrap gap-2 pt-1">
          {permissions.scope.map((s) => (
            <span
              key={s}
              className="text-[11px] font-mono px-2.5 py-1 rounded-md bg-indigo-950/50 border border-indigo-800/40 text-indigo-300"
            >
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}