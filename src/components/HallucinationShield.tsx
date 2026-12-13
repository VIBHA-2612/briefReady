import React, { useState } from 'react';
import { AlertOctagon, Play, ShieldAlert, ShieldCheck, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { ShieldLogEntry } from '../lib/types';

interface HallucinationShieldProps {
  shield: ShieldLogEntry[];
  hasResult?: boolean;
  onInjectFakeClaim: (claim: { requirement: string; evidence: string; category: string }) => void;
  onLoadExample?: () => void;
}

const PRESET_FAKE_CLAIMS = [
  {
    requirement: 'Online payments',
    evidence: 'customers can pay online',
    category: 'Functionality',
  },
  {
    requirement: 'Mobile iOS & Android app',
    evidence: 'native app for iPhone and Android',
    category: 'Scope',
  },
  {
    requirement: 'Multi-language translation',
    evidence: 'available in English, Spanish, and French',
    category: 'Functionality',
  },
];

export const HallucinationShield: React.FC<HallucinationShieldProps> = ({
  shield,
  hasResult = true,
  onInjectFakeClaim,
  onLoadExample,
}) => {
  const [showCareless, setShowCareless] = useState(false);
  const [customReq, setCustomReq] = useState('Online payments');
  const [customQuote, setCustomQuote] = useState('customers can pay online');
  const [justBlocked, setJustBlocked] = useState<string | null>(null);

  const handleFoolIt = (claim = { requirement: customReq, evidence: customQuote, category: 'Functionality' }) => {
    if (!hasResult || !claim.requirement.trim() || !claim.evidence.trim()) return;
    onInjectFakeClaim(claim);
    setJustBlocked(claim.requirement);
    setTimeout(() => setJustBlocked(null), 3000);
  };

  if (!hasResult) {
    return (
      <div className="rounded-[10px] border border-[#8FA3BF]/45 bg-[#FAFAF7] p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[8px] bg-[#0B2A5B] text-[#07A99C]">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <h3 className="font-display mt-3 text-base font-bold text-[#0B2A5B] dark:text-white">
          Hallucination Shield is standing by
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#0B2A5B]/75 dark:text-slate-300">
          Once a client message is analyzed, you can inspect rejected AI claims and stress-test the Evidence Validator live.
        </p>
        {onLoadExample && (
          <button
            type="button"
            onClick={onLoadExample}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#07A99C] px-4 py-2 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Load example</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header summary */}
      <div className="flex flex-col gap-4 rounded-[10px] border border-[#0B2A5B]/20 bg-[#FAFAF7] p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#8FA3BF]/25 dark:bg-slate-950/60">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] bg-[#0B2A5B] text-[#07A99C]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
              Invented requirements blocked:{' '}
              <span className="font-mono tabular-nums text-[#06756C] dark:text-[#07A99C]">
                {shield.length}
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
              Every Confirmed claim must match a verbatim or ≥90% fuzzy quote in the client&apos;s message. Unbacked claims are rejected and moved to Missing.
            </p>
          </div>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[#0B2A5B] dark:text-slate-200 shrink-0">
          <input
            type="checkbox"
            checked={showCareless}
            onChange={(e) => setShowCareless(e.target.checked)}
            className="h-4 w-4 rounded border-[#8FA3BF] text-[#07A99C] focus:ring-[#07A99C]"
          />
          <span>Show what a careless AI would have said</span>
        </label>
      </div>

      {/* Try to fool it interactive test */}
      <div className="rounded-[10px] border border-[#0B2A5B]/25 bg-white p-4 dark:border-[#8FA3BF]/25 dark:bg-[#0A1D3D]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono text-xs font-bold text-[#0B2A5B] dark:text-white">
              Live Validator Stress Test
            </p>
            <p className="mt-0.5 text-xs text-[#0B2A5B]/70 dark:text-slate-300">
              Inject a fake Confirmed claim into the validator and watch BriefReady block it before it enters the brief.
            </p>
          </div>
          <button
            type="button"
            disabled={!customReq.trim() || !customQuote.trim()}
            onClick={() => handleFoolIt()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#07A99C] px-3.5 py-2 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Try to fool it</span>
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="fake-req" className="block text-[11px] font-semibold text-[#0B2A5B] dark:text-slate-200">
              Fake Confirmed claim
            </label>
            <input
              id="fake-req"
              type="text"
              value={customReq}
              onChange={(e) => setCustomReq(e.target.value)}
              className="mt-1 w-full rounded-[8px] border border-[#8FA3BF]/60 bg-[#FAFAF7] px-3 py-1.5 text-xs text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="fake-quote" className="block text-[11px] font-semibold text-[#0B2A5B] dark:text-slate-200">
              Hallucinated quote
            </label>
            <input
              id="fake-quote"
              type="text"
              value={customQuote}
              onChange={(e) => setCustomQuote(e.target.value)}
              className="mt-1 w-full rounded-[8px] border border-[#8FA3BF]/60 bg-[#FAFAF7] px-3 py-1.5 font-mono text-xs text-[#0B2A5B] focus:border-[#07A99C] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-[#0B2A5B]/70 dark:text-slate-300">Presets:</span>
          {PRESET_FAKE_CLAIMS.map((preset) => (
            <button
              key={preset.requirement}
              type="button"
              onClick={() => {
                setCustomReq(preset.requirement);
                setCustomQuote(preset.evidence);
                handleFoolIt(preset);
              }}
              className="min-h-[32px] rounded-[6px] border border-[#8FA3BF]/60 bg-[#FAFAF7] px-2.5 py-1 font-medium text-[#0B2A5B] hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              + {preset.requirement}
            </button>
          ))}
        </div>

        {justBlocked && (
          <div
            role="status"
            className="mt-3 flex items-center gap-2 rounded-[8px] border border-[#EF4444]/50 bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#B91C1C] dark:text-red-200"
          >
            <AlertOctagon className="h-4 w-4 text-[#EF4444] shrink-0" />
            <span>
              Blocked &ldquo;{justBlocked}&rdquo; — quote not found in message. Moved to Missing!
            </span>
          </div>
        )}
      </div>

      {/* Shield log list */}
      {shield.length === 0 ? (
        <div className="rounded-[10px] border border-[#8FA3BF]/40 bg-white p-5 text-center dark:border-slate-800 dark:bg-[#0B2044]">
          <p className="text-sm font-semibold text-[#0B2A5B] dark:text-slate-200">
            All extracted claims matched verbatim quotes in the message.
          </p>
          <p className="mt-1 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
            Click &ldquo;Try to fool it&rdquo; above to see the Evidence Validator catch an unverified claim live.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
            {shield.map((entry, idx) => {
              const isRejected = entry.action === 'rejected';
              return (
                <motion.li
                  key={`${entry.item}-${idx}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-4 dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <ShieldAlert
                      className={`h-4 w-4 ${
                        isRejected ? 'text-[#EF4444]' : 'text-[#F5A623]'
                      }`}
                    />
                    <span
                      className={`${
                        isRejected ? 'stamp-missing' : 'stamp-unclear'
                      } rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase`}
                    >
                      {isRejected ? 'Rejected' : 'Downgraded'}
                    </span>
                    <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
                    <span className="text-xs text-[#0B2A5B]/65 dark:text-slate-400">
                      {entry.source === 'injected_test' ? 'Live injection test' : 'AI output check'}
                    </span>
                  </div>

                  <p
                    className={`mt-2 text-sm font-bold ${
                      showCareless
                        ? 'line-through text-[#B91C1C] dark:text-red-400'
                        : 'text-[#0B2A5B] dark:text-white'
                    }`}
                  >
                    {entry.item}
                  </p>

                  {showCareless && entry.claimedEvidence && (
                    <p className="font-mono mt-1 text-xs line-through text-[#0B2A5B]/60 dark:text-slate-400">
                      Careless AI claim: &ldquo;{entry.claimedEvidence}&rdquo; (confirmed)
                    </p>
                  )}

                  <p className="mt-1.5 text-xs leading-relaxed text-[#0B2A5B]/75 dark:text-slate-300">
                    {entry.reason}
                  </p>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
};
