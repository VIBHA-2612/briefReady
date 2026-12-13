import React from 'react';
import { Compass, HelpCircle, Layers, Play } from 'lucide-react';
import type { XrayEntry } from '../lib/types';

interface AmbiguityXrayProps {
  xray: XrayEntry[];
  hasResult?: boolean;
  activeTerm: string | null;
  onSelectTerm: (term: string) => void;
  onLoadExample?: () => void;
}

export const AmbiguityXray: React.FC<AmbiguityXrayProps> = ({
  xray,
  hasResult = true,
  activeTerm,
  onSelectTerm,
  onLoadExample,
}) => {
  if (!hasResult) {
    return (
      <div className="rounded-[10px] border border-[#8FA3BF]/40 bg-[#FAFAF7] p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#F5A623]/60 bg-[#F5A623]/15 text-[#9A5B00]">
          <Layers className="h-5 w-5" />
        </div>
        <h3 className="font-display mt-3 text-base font-bold text-[#0B2A5B] dark:text-white">
          Ambiguity X-ray is ready
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#0B2A5B]/70 dark:text-slate-300">
          When a client uses subjective words like &ldquo;modern&rdquo;, &ldquo;ASAP&rdquo;, or &ldquo;not very high&rdquo;, X-ray expands each into 3 concrete interpretations and work impacts.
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

  if (xray.length === 0) {
    return (
      <div className="rounded-[10px] border border-[#8FA3BF]/40 bg-[#FAFAF7] p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
        <p className="text-sm font-semibold text-[#0B2A5B] dark:text-slate-200">
          No ambiguous terms were flagged in this message.
        </p>
        <p className="mt-1 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
          When a client uses subjective words like &ldquo;modern&rdquo;, &ldquo;ASAP&rdquo;, or &ldquo;cheap&rdquo;, Ambiguity X-ray expands each into 3 concrete interpretations.
        </p>
      </div>
    );
  }

  const selectedEntry =
    xray.find((x) => x.term.toLowerCase() === activeTerm?.toLowerCase()) ?? xray[0];

  const interpretationLabels = ['Option A · Lean', 'Option B · Mid-tier', 'Option C · High-scope'];

  return (
    <div className="space-y-5">
      {/* Term selector strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#0B2A5B]/70 dark:text-slate-400">
          Inspect vague term:
        </span>
        {xray.map((entry) => {
          const isSelected = entry.term.toLowerCase() === selectedEntry.term.toLowerCase();
          return (
            <button
              key={entry.term}
              type="button"
              onClick={() => onSelectTerm(entry.term)}
              className={`min-h-[36px] rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#07A99C] ${
                isSelected
                  ? 'border-[#F5A623] bg-[#F5A623]/20 text-[#0B2A5B] dark:text-amber-100'
                  : 'border-[#8FA3BF]/60 bg-white text-[#0B2A5B] hover:border-[#0B2A5B]/50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              &ldquo;{entry.term}&rdquo;
            </button>
          );
        })}
      </div>

      {/* Three-column "Same message, three different projects" spotlight */}
      <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8FA3BF]/35 pb-3">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#F5A623]" />
            <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
              &ldquo;{selectedEntry.term}&rdquo; could mean:
            </h3>
          </div>
          <span className="font-mono text-[11px] font-medium text-[#0B2A5B]/65 dark:text-slate-400">
            Possible readings — not client decisions
          </span>
        </div>

        <p className="mt-3 text-xs font-semibold text-[#06756C] dark:text-[#07A99C]">
          Same message, three different projects:
        </p>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {selectedEntry.readings.slice(0, 3).map((reading, idx) => (
            <div
              key={idx}
              className="flex flex-col justify-between rounded-[8px] border border-[#8FA3BF]/45 bg-[#FAFAF7] p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div>
                <p className="font-mono text-[11px] font-bold text-[#9A5B00] dark:text-[#FBBF24]">
                  {interpretationLabels[idx] || `Reading ${idx + 1}`}
                </p>
                <p className="mt-1.5 text-sm font-semibold leading-snug text-[#0B2A5B] dark:text-white">
                  {reading.meaning}
                </p>
              </div>
              <div className="mt-3 border-t border-dotted border-[#8FA3BF]/60 pt-2.5">
                <p className="text-[11px] font-medium text-[#0B2A5B]/60 dark:text-slate-400">
                  Impact on work:
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#0B2A5B] dark:text-slate-200">
                  {reading.impact}
                </p>
              </div>
            </div>
          ))}
        </div>

        {selectedEntry.clarifying_question && (
          <div className="mt-4 flex items-start gap-2.5 rounded-[8px] border border-[#07A99C]/40 bg-[#07A99C]/10 p-3.5">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#06756C] dark:text-[#07A99C]" />
            <div>
              <p className="text-xs font-bold text-[#0B2A5B] dark:text-white">
                Clarifying question to ask the client:
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-[#0B2A5B]/85 dark:text-slate-200">
                {selectedEntry.clarifying_question}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Compact overview of all other X-ray terms */}
      {xray.length > 1 && (
        <div className="space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B]/75 dark:text-slate-300">
            <Compass className="h-3.5 w-3.5" />
            <span>All flagged terms ({xray.length})</span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {xray
              .filter((x) => x.term.toLowerCase() !== selectedEntry.term.toLowerCase())
              .map((entry) => (
                <button
                  key={entry.term}
                  type="button"
                  onClick={() => onSelectTerm(entry.term)}
                  className="rounded-[8px] border border-[#8FA3BF]/50 bg-white p-3.5 text-left transition-colors hover:border-[#F5A623] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-800 dark:bg-[#0B2044]"
                >
                  <p className="font-mono text-xs font-bold text-[#0B2A5B] dark:text-white">
                    &ldquo;{entry.term}&rdquo;
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
                    3 possible readings · Click to compare impact
                  </p>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
