"use client";

import React from "react";
import { useStateSyncStore } from "@/store/useStateSyncStore";
import { Calculator, TrendingUp, DollarSign, Server } from "lucide-react";

export default function CalcScratchpad() {
  const { opState, updateOperationalState } = useStateSyncStore();
  const { tempCalculations } = opState;

  const updateCalculations = (
    base: number,
    growth: number,
    serverCost: number
  ) => {
    updateOperationalState((s) => {
      s.tempCalculations.baseRevenue = base;
      s.tempCalculations.projectedGrowthPct = growth;
      s.tempCalculations.serverCostDeduction = serverCost;
      s.tempCalculations.calculatedNetROI = Math.round(
        base * (1 + growth / 100) - serverCost
      );
      return s;
    }, "Recalculated Temp Scratchpad");
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-xl">
      <div>
        <h2 className="text-sm font-bold text-white flex items-center gap-2">
          <Calculator className="w-4 h-4 text-amber-400" />
          Live Operational Scratchpad &amp; Temporary Calculations
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Temporary computations in progress survive tab switches and cross-device handoffs without hitting DB tables.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Input Variables */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3.5 text-xs">
          <div>
            <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-indigo-400" />
              Monthly Baseline Revenue ($):
            </label>
            <input
              type="number"
              value={tempCalculations.baseRevenue}
              onChange={(e) =>
                updateCalculations(
                  Number(e.target.value),
                  tempCalculations.projectedGrowthPct,
                  tempCalculations.serverCostDeduction
                )
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              Projected Growth Rate (%):
            </label>
            <input
              type="number"
              step="0.5"
              value={tempCalculations.projectedGrowthPct}
              onChange={(e) =>
                updateCalculations(
                  tempCalculations.baseRevenue,
                  Number(e.target.value),
                  tempCalculations.serverCostDeduction
                )
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1.5">
              <Server className="w-3.5 h-3.5 text-rose-400" />
              Server Infrastructure Deductions ($):
            </label>
            <input
              type="number"
              value={tempCalculations.serverCostDeduction}
              onChange={(e) =>
                updateCalculations(
                  tempCalculations.baseRevenue,
                  tempCalculations.projectedGrowthPct,
                  Number(e.target.value)
                )
              }
              className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Dynamic Result Card */}
        <div className="bg-gradient-to-br from-indigo-950/70 via-slate-950 to-slate-950 p-5 rounded-xl border border-indigo-500/30 flex flex-col justify-between shadow-inner">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
              Live Net ROI Output
            </span>
            <h3
              className="text-3xl font-extrabold text-emerald-400 mt-3 font-mono tracking-tight"
              suppressHydrationWarning
            >
              ${tempCalculations.calculatedNetROI.toLocaleString("en-US")}
            </h3>
            <p className="text-xs text-slate-400 mt-2 font-mono">
              Formula: <code>(Base * (1 + Growth%)) - ServerCost</code>
            </p>
          </div>

          <div className="pt-4 border-t border-slate-800/80 text-[11px] text-slate-400">
            State envelope preserves mathematical calculations in active memory across all connected terminals.
          </div>
        </div>
      </div>
    </div>
  );
}