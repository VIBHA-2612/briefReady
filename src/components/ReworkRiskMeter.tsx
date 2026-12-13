import React, { useState } from 'react';
import { Gauge, HelpCircle, Play } from 'lucide-react';
import type { RiskSummary } from '../lib/types';

interface ReworkRiskMeterProps {
  risk: RiskSummary | null;
  onLoadExample?: () => void;
}

const LEVELS: Array<RiskSummary['level']> = ['Low', 'Medium', 'High', 'Critical'];

export const ReworkRiskMeter: React.FC<ReworkRiskMeterProps> = ({ risk, onLoadExample }) => {
  const [showFormula, setShowFormula] = useState(false);

  if (!risk) {
    return (
      <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-[#0B2A5B] dark:text-slate-300" />
            <h3 className="font-display text-sm font-bold text-[#0B2A5B] dark:text-white">
              Rework Risk Meter
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowFormula((v) => !v)}
            aria-expanded={showFormula}
            className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-medium text-[#0B2A5B]/80 hover:bg-[#0B2A5B]/5 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Formula</span>
          </button>
        </div>

        <p className="mt-2 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
          Rework risk hours are estimated once a brief is analyzed.
        </p>

        {showFormula && (
          <div className="mt-3 rounded-[8px] border border-[#8FA3BF]/50 bg-[#FAFAF7] p-3 text-xs text-[#0B2A5B] dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
            <p className="font-semibold">Transparent estimate formula:</p>
            <p className="font-mono mt-1 text-[11px]">
              3 × High Missing + 2 × Unclear + 1 × Medium Missing + 0.5 × Low Missing
            </p>
          </div>
        )}

        {onLoadExample && (
          <button
            type="button"
            onClick={onLoadExample}
            className="mt-3 inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#07A99C] px-3.5 py-1.5 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Load example</span>
          </button>
        )}
      </div>
    );
  }

  const activeIdx = LEVELS.indexOf(risk.level);
  const barColors = [
    'bg-[#22C55E]',
    'bg-[#F5A623]',
    'bg-[#EA580C]',
    'bg-[#EF4444]',
  ];

  const badgeTone =
    risk.level === 'Low'
      ? 'text-[#15803D] dark:text-[#4ADE80]'
      : risk.level === 'Medium'
        ? 'text-[#9A5B00] dark:text-[#FBBF24]'
        : risk.level === 'High'
          ? 'text-[#C2410C] dark:text-orange-400'
          : 'text-[#B91C1C] dark:text-[#F87171]';

  return (
    <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Gauge className="h-4 w-4 text-[#0B2A5B] dark:text-slate-300" />
          <h3 className="font-display text-sm font-bold text-[#0B2A5B] dark:text-white">
            Rework Risk Meter
          </h3>
          <span className="text-xs text-[#0B2A5B]/65 dark:text-slate-400">· Estimate</span>
        </div>

        <button
          type="button"
          onClick={() => setShowFormula((v) => !v)}
          aria-expanded={showFormula}
          className="inline-flex min-h-[34px] items-center gap-1 rounded-[6px] px-2 py-1 text-xs font-medium text-[#0B2A5B]/80 hover:bg-[#0B2A5B]/5 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Formula</span>
        </button>
      </div>

      {/* Segmented Gauge */}
      <div className="mt-3 grid grid-cols-4 gap-1.5" role="img" aria-label={`Rework risk level: ${risk.level}`}>
        {LEVELS.map((lvl, idx) => {
          const isReached = idx <= activeIdx;
          return (
            <div key={lvl} className="space-y-1">
              <div
                className={`h-2.5 w-full rounded-full transition-colors ${
                  isReached ? barColors[activeIdx] : 'bg-[#8FA3BF]/25'
                }`}
              />
              <p
                className={`text-[11px] font-medium ${
                  idx === activeIdx
                    ? badgeTone + ' font-bold'
                    : 'text-[#8FA3BF] dark:text-slate-500'
                }`}
              >
                {lvl}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-sm font-semibold text-[#0B2A5B] dark:text-white">
          Estimated rework hours at risk:{' '}
          <span className={`font-mono tabular-nums ${badgeTone}`}>
            {risk.minHours}–{risk.maxHours} hrs
          </span>
        </p>
        <span className="font-mono text-xs tabular-nums text-[#0B2A5B]/65 dark:text-slate-400">
          {risk.points} risk pts
        </span>
      </div>

      <p className="mt-1 text-xs text-[#0B2A5B]/75 dark:text-slate-300">{risk.summary}</p>

      {showFormula && (
        <div className="mt-3 rounded-[8px] border border-[#8FA3BF]/50 bg-[#FAFAF7] p-3 text-xs text-[#0B2A5B] dark:border-slate-700 dark:bg-slate-950/60 dark:text-slate-300">
          <p className="font-semibold">Transparent estimate formula:</p>
          <p className="font-mono mt-1 text-[11px]">{risk.formula}</p>
          <p className="font-mono mt-1.5 text-[11px] text-[#0B2A5B]/70 dark:text-slate-400">
            Current: 3×{risk.breakdown.highMissing} + 2×{risk.breakdown.unclear} + 1×
            {risk.breakdown.mediumMissing} + 0.5×{risk.breakdown.lowMissing} = {risk.points} pts (×2
            to ×4 hrs)
          </p>
        </div>
      )}
    </div>
  );
};
