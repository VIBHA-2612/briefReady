import React, { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

const PIPELINE_STEPS = [
  'Scanning for vague words...',
  'Extracting requirements...',
  'Verifying every quote against the message...',
  'Building your brief',
];

interface StagedLoaderProps {
  active: boolean;
}

export const StagedLoader: React.FC<StagedLoaderProps> = ({ active }) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!active) {
      setStepIdx(0);
      return;
    }
    setStepIdx(0);
    const timers = [
      setTimeout(() => setStepIdx(1), 550),
      setTimeout(() => setStepIdx(2), 1150),
      setTimeout(() => setStepIdx(3), 1750),
    ];
    return () => timers.forEach(clearTimeout);
  }, [active]);

  return (
    <div className="paper-grain mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full rounded-[12px] border border-[#0B2A5B]/20 bg-white p-7 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
      >
        <div className="flex items-center gap-3.5 border-b border-[#8FA3BF]/30 pb-4">
          <img
            src="/assets/briefready-icon.png"
            alt="BriefReady"
            className="h-11 w-11 rounded-[8px] border border-[#8FA3BF]/30 bg-[#FAFAF7] p-1"
          />
          <div>
            <p className="font-mono text-xs font-semibold text-[#06756C] dark:text-[#07A99C]">
              Verification Pipeline
            </p>
            <h2 className="font-display text-xl font-bold text-[#0B2A5B] dark:text-white">
              Checking every claim against the client&apos;s words
            </h2>
          </div>
        </div>

        <ol className="mt-6 space-y-3">
          {PIPELINE_STEPS.map((label, idx) => {
            const done = idx < stepIdx;
            const current = idx === stepIdx;
            return (
              <li
                key={label}
                className={`flex items-center gap-3 rounded-[8px] border px-4 py-3 text-sm transition-colors ${
                  done
                    ? 'border-[#22C55E]/50 bg-[#22C55E]/8 text-[#15803D] dark:text-emerald-300'
                    : current
                      ? 'border-[#07A99C] bg-[#07A99C]/10 font-semibold text-[#0B2A5B] dark:text-white'
                      : 'border-[#8FA3BF]/30 bg-[#FAFAF7] text-[#8FA3BF] dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                }`}
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center">
                  {done ? (
                    <Check className="h-4 w-4 text-[#22C55E]" />
                  ) : current ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#07A99C]" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-[#8FA3BF]/60" />
                  )}
                </span>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
      </motion.div>
    </div>
  );
};
