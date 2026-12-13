import React, { useEffect, useState } from 'react';
import { Check, HelpCircle, Play, X } from 'lucide-react';
import type { ReadinessSummary } from '../lib/types';

interface ReadinessCardProps {
  readiness: ReadinessSummary | null;
  onLoadExample?: () => void;
}

export const ReadinessCard: React.FC<ReadinessCardProps> = ({ readiness, onLoadExample }) => {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    if (!readiness) {
      setDisplayScore(0);
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplayScore(readiness.score);
      return;
    }

    let rafId = 0;
    const startVal = displayScore;
    const target = readiness.score;
    const duration = 550;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayScore(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readiness?.score]);

  if (!readiness) {
    return (
      <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#06756C] dark:text-[#07A99C]">
          Readiness Score
        </p>
        <h2 className="font-display mt-1 text-lg font-bold text-[#0B2A5B] dark:text-white">
          No message analyzed yet
        </h2>
        <p className="mt-1 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
          Analyze a client message to calculate the confirmed-to-total ratio and detect high-priority blockers.
        </p>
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

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (displayScore / 100) * circumference;

  const palette =
    readiness.level === 'ready'
      ? {
          ring: 'stroke-[#22C55E]',
          text: 'text-[#15803D] dark:text-[#4ADE80]',
          stamp: 'stamp-confirmed',
          pillBg: 'bg-[#22C55E]',
          blockerBox: 'border-[#22C55E]/40 bg-[#22C55E]/8 text-[#0B2A5B] dark:text-emerald-200',
          label: 'Ready',
          Icon: Check,
        }
      : readiness.level === 'almost'
        ? {
            ring: 'stroke-[#F5A623]',
            text: 'text-[#9A5B00] dark:text-[#FBBF24]',
            stamp: 'stamp-unclear',
            pillBg: 'bg-[#F5A623]',
            blockerBox: 'border-[#F5A623]/50 bg-[#F5A623]/10 text-[#0B2A5B] dark:text-amber-200',
            label: 'Almost ready',
            Icon: HelpCircle,
          }
        : {
            ring: 'stroke-[#EF4444]',
            text: 'text-[#B91C1C] dark:text-[#F87171]',
            stamp: 'stamp-missing',
            pillBg: 'bg-[#EF4444]',
            blockerBox: 'border-[#EF4444]/40 bg-[#EF4444]/8 text-[#0B2A5B] dark:text-red-200',
            label: 'Not ready',
            Icon: X,
          };

  const StatusIcon = palette.Icon;

  return (
    <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        {/* Animated SVG ring */}
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
          <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              strokeWidth="8"
              className="stroke-[#8FA3BF]/25"
            />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className={`${palette.ring} transition-[stroke-dashoffset] duration-300`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`font-display text-2xl font-bold tabular-nums ${palette.text}`}>
              {displayScore}%
            </span>
            <span className="text-[11px] font-medium text-[#0B2A5B]/65 dark:text-slate-400">
              Readiness
            </span>
          </div>
        </div>

        {/* Verdict and counts */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`${palette.stamp} inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-bold uppercase`}
            >
              <StatusIcon className="h-3 w-3 stroke-[3]" />
              <span>{palette.label}</span>
            </span>
            <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
            <span className="font-mono tabular-nums font-semibold text-[#0B2A5B] dark:text-slate-200">
              {readiness.confirmedCount} of {readiness.totalCount} confirmed
            </span>
          </div>

          <h2 className="font-display mt-2 text-lg font-bold text-[#0B2A5B] dark:text-white">
            {readiness.verdict}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#0B2A5B]/80 dark:text-slate-300">
            <span className="font-mono tabular-nums">
              Confirmed: <strong className="text-[#15803D] dark:text-[#4ADE80]">{readiness.confirmedCount}</strong>
            </span>
            <span className="font-mono tabular-nums">
              Unclear: <strong className="text-[#9A5B00] dark:text-[#FBBF24]">{readiness.unclearCount}</strong>
            </span>
            <span className="font-mono tabular-nums">
              Missing: <strong className="text-[#B91C1C] dark:text-[#F87171]">{readiness.missingCount}</strong>
            </span>
          </div>
        </div>
      </div>

      {/* High-priority missing blockers */}
      {readiness.highPriorityMissing.length > 0 && (
        <div className={`mt-4 rounded-[8px] border p-3.5 ${palette.blockerBox}`}>
          <p className="text-xs font-bold">
            Unresolved high-priority blockers ({readiness.highPriorityMissing.length}):
          </p>
          <ul className="mt-1.5 grid grid-cols-1 gap-1 sm:grid-cols-2">
            {readiness.highPriorityMissing.slice(0, 6).map((item) => (
              <li key={item.id} className="truncate text-xs">
                • {item.item}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
