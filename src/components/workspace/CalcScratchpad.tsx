'use client';
import React, { useState, useEffect } from 'react';
import { Calculator, DollarSign, TrendingUp, Server, RefreshCw } from 'lucide-react';
import { useStateSyncStore } from '../../store/useStateSyncStore';
import { OperationalState } from '../../types/statesync';
export default function CalcScratchpad() {
  const { state, updateState } = useStateSyncStore();
  const { tempCalculations } = state;
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const handleUpdate = (field: keyof typeof tempCalculations, val: number) => {
    updateState((prev: OperationalState) => {
      const nextCalc = {
        ...prev.tempCalculations,
        [field]: val,
      };
      // Live Net ROI Formula: Baseline + (Baseline * Growth%) - Server Deductions
      const gross = nextCalc.baselineRevenue * (1 + nextCalc.projectedGrowthPct / 100);
      nextCalc.calculatedNetROI = Math.round(gross - nextCalc.serverCostDeduction);
      return {
        ...prev,
        tempCalculations: nextCalc,
      };
    });
  };
  if (!mounted) {
    return (
      <div className="p-8 text-center text-gray-500 font-mono text-xs">
        Loading Calculator Telemetry...
      </div>
    );
  }
 return (
    <div className="bg-[#0b101b] border border-gray-800 rounded-xl p-6 space-y-6">
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div className="flex items-center gap-2">
          <Calculator className="w-5 h-5 text-cyan-400" />
          <h2 className="text-sm font-semibold text-white tracking-wide">
            Temporary Calculations (Zero DB Persistence)
          </h2>
        </div>
        <span className="text-[10px] font-mono bg-cyan-950/60 text-cyan-300 border border-cyan-800/50 px-2 py-0.5 rounded">
          Live StateSync Engine
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Baseline Revenue */}
        <div className="bg-[#070b14] border border-gray-800/80 rounded-lg p-4 space-y-2">
          <label className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
            <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
            Baseline Revenue ($)
          </label>
          <input
            type="number"
            value={tempCalculations.baselineRevenue}
            onChange={(e) => handleUpdate('baselineRevenue', Number(e.target.value))}
            className="w-full bg-black/40 border border-gray-800 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Projected Growth % */}
        <div className="bg-[#070b14] border border-gray-800/80 rounded-lg p-4 space-y-2">
          <label className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-cyan-400" />
            Projected Growth (%)
          </label>
          <input
            type="number"
            value={tempCalculations.projectedGrowthPct}
            onChange={(e) => handleUpdate('projectedGrowthPct', Number(e.target.value))}
            className="w-full bg-black/40 border border-gray-800 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
          />
        </div>

        {/* Server Deductions */}
        <div className="bg-[#070b14] border border-gray-800/80 rounded-lg p-4 space-y-2">
          <label className="text-xs text-gray-400 font-medium flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-rose-400" />
            Server Deductions ($)
          </label>
          <input
            type="number"
            value={tempCalculations.serverCostDeduction}
            onChange={(e) => handleUpdate('serverCostDeduction', Number(e.target.value))}
            className="w-full bg-black/40 border border-gray-800 rounded-lg px-3 py-2 text-sm font-mono text-white focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Net ROI Summary Card */}
      <div className="bg-gradient-to-r from-cyan-950/30 to-indigo-950/30 border border-cyan-500/20 rounded-xl p-5 flex items-center justify-between">
        <div>
          <span className="text-xs text-gray-400 font-mono uppercase tracking-wider">
            Calculated Net ROI (RFC 6902 Synced)
          </span>
          <div className="text-2xl font-bold font-mono text-cyan-300 mt-1">
            ${tempCalculations.calculatedNetROI.toLocaleString('en-US')}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-cyan-400 font-mono bg-cyan-950/60 border border-cyan-500/30 px-3 py-1.5 rounded-lg">
          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
          Reactive Sync Active
        </div>
      </div>
    </div>
  );
}