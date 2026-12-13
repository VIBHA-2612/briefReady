import React, { useEffect, useMemo, useRef } from 'react';
import { Copy, Eye, Play, Sparkles } from 'lucide-react';
import type { RoundHistoryEntry, VagueFlag } from '../lib/types';

export interface SelectedHighlight {
  id: string;
  start: number;
  end: number;
  label: string;
}

interface MessageEvidenceViewerProps {
  message: string | null;
  vagueFlags: VagueFlag[];
  selectedHighlight: SelectedHighlight | null;
  onSelectVagueTerm: (term: string) => void;
  onClearHighlight: () => void;
  onCopyMessage?: (message: string) => void;
  onLoadExample?: () => void;
  roundHistory: RoundHistoryEntry[];
}

interface TextSegment {
  text: string;
  start: number;
  end: number;
  isSelected: boolean;
  vagueFlag?: VagueFlag;
}

function buildSegments(
  message: string,
  vagueFlags: VagueFlag[],
  selectedHighlight: SelectedHighlight | null
): TextSegment[] {
  const boundaries = new Set<number>([0, message.length]);

  for (const flag of vagueFlags) {
    if (flag.start >= 0 && flag.end <= message.length && flag.start < flag.end) {
      boundaries.add(flag.start);
      boundaries.add(flag.end);
    }
  }

  if (
    selectedHighlight &&
    selectedHighlight.start >= 0 &&
    selectedHighlight.end <= message.length &&
    selectedHighlight.start < selectedHighlight.end
  ) {
    boundaries.add(selectedHighlight.start);
    boundaries.add(selectedHighlight.end);
  }

  const sorted = Array.from(boundaries).sort((a, b) => a - b);
  const segments: TextSegment[] = [];

  for (let i = 0; i < sorted.length - 1; i++) {
    const start = sorted[i];
    const end = sorted[i + 1];
    if (start >= end) continue;

    const isSelected = Boolean(
      selectedHighlight && start >= selectedHighlight.start && end <= selectedHighlight.end
    );
    const vagueFlag = vagueFlags.find((f) => start >= f.start && end <= f.end);

    segments.push({
      text: message.slice(start, end),
      start,
      end,
      isSelected,
      vagueFlag,
    });
  }

  return segments;
}

export const MessageEvidenceViewer: React.FC<MessageEvidenceViewerProps> = ({
  message,
  vagueFlags,
  selectedHighlight,
  onSelectVagueTerm,
  onClearHighlight,
  onCopyMessage,
  onLoadExample,
  roundHistory,
}) => {
  const selectedRef = useRef<HTMLButtonElement | null>(null);

  const segments = useMemo(
    () => (message ? buildSegments(message, vagueFlags, selectedHighlight) : []),
    [message, vagueFlags, selectedHighlight]
  );

  useEffect(() => {
    if (selectedHighlight && selectedRef.current) {
      selectedRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [selectedHighlight]);

  const uniqueFlags = useMemo(() => {
    const seen = new Set<string>();
    return vagueFlags.filter((f) => {
      const k = f.term.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [vagueFlags]);

  if (!message) {
    return (
      <aside className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <h2 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
          Original client message
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#0B2A5B]/70 dark:text-slate-300">
          No client message has been analyzed yet. Load an example brief to see verified quotes and amber vague-term highlights.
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
      </aside>
    );
  }

  let attachedRef = false;

  return (
    <aside className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#8FA3BF]/35 pb-3.5">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
            Original client message
          </h2>
          <p className="mt-0.5 text-xs text-[#0B2A5B]/70 dark:text-slate-300">
            Click any requirement on the right to verify its quote, or click an amber mark for X-ray.
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-1.5 shrink-0">
          {onCopyMessage && (
            <button
              type="button"
              onClick={() => onCopyMessage(message)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-2.5 py-1 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy message</span>
            </button>
          )}
          {selectedHighlight && (
            <button
              type="button"
              onClick={onClearHighlight}
              className="min-h-[36px] rounded-[8px] border border-[#07A99C] bg-[#07A99C]/10 px-2.5 py-1 text-xs font-semibold text-[#0B2A5B] hover:bg-[#07A99C]/20 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:text-white"
            >
              Clear selection
            </button>
          )}
        </div>
      </div>

      {/* Notepad-styled evidence viewer (safe React rendering only) */}
      <div className="notepad-lines font-mono mt-4 max-h-[340px] overflow-y-auto rounded-[8px] border border-[#8FA3BF]/45 p-4 text-[13px] leading-[28px] text-[#0B2A5B] whitespace-pre-wrap dark:border-slate-700 dark:text-slate-100">
        {segments.map((seg, idx) => {
          if (seg.isSelected) {
            const assignRef = !attachedRef;
            attachedRef = true;
            return (
              <button
                key={`${seg.start}-${idx}`}
                ref={assignRef ? selectedRef : undefined}
                type="button"
                onClick={onClearHighlight}
                title={`Verified quote for: ${selectedHighlight?.label ?? ''}`}
                className="inline rounded bg-[#07A99C]/25 px-1 py-0.5 font-semibold text-[#0B2A5B] ring-2 ring-[#07A99C] transition-colors focus-visible:outline-2 focus-visible:outline-[#0B2A5B] dark:bg-[#07A99C]/35 dark:text-white"
              >
                {seg.text}
              </button>
            );
          }

          if (seg.vagueFlag) {
            const flag = seg.vagueFlag;
            return (
              <button
                key={`${seg.start}-${idx}`}
                type="button"
                onClick={() => onSelectVagueTerm(flag.term)}
                title={`Vague ${flag.category} term — click to inspect Ambiguity X-ray`}
                className="highlighter-amber inline font-semibold text-[#0B2A5B] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:text-amber-100"
              >
                {seg.text}
              </button>
            );
          }

          return <React.Fragment key={`${seg.start}-${idx}`}>{seg.text}</React.Fragment>;
        })}
      </div>

      {/* Legend */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="highlighter-amber font-mono text-[11px] font-semibold">vague</span>
          <span>Vague term ({vagueFlags.length})</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded bg-[#07A99C]/30 ring-1 ring-[#07A99C]" />
          <span>Selected quote</span>
        </span>
        {selectedHighlight && (
          <span className="inline-flex items-center gap-1 font-semibold text-[#06756C] dark:text-[#07A99C]">
            <Eye className="h-3.5 w-3.5" />
            <span className="truncate max-w-[190px]">{selectedHighlight.label}</span>
          </span>
        )}
      </div>

      {/* Quick X-ray triggers */}
      {uniqueFlags.length > 0 && (
        <div className="mt-4 border-t border-dotted border-[#8FA3BF]/60 pt-3.5">
          <p className="mb-2 text-xs font-medium text-[#0B2A5B]/70 dark:text-slate-300">
            Flagged vague phrases (click to X-ray):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {uniqueFlags.map((flag) => (
              <button
                key={`${flag.term}-${flag.start}`}
                type="button"
                onClick={() => onSelectVagueTerm(flag.term)}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-[8px] border border-[#F5A623]/60 bg-[#F5A623]/10 px-2.5 py-1 text-xs font-medium text-[#0B2A5B] transition-colors hover:bg-[#F5A623]/20 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:text-amber-200"
              >
                <Sparkles className="h-3 w-3 text-[#C77D00] dark:text-[#F5A623]" />
                <span>{flag.term}</span>
                <span className="font-mono text-[11px] text-[#9A5B00] dark:text-amber-300">
                  · {flag.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Timeline Sparkline across Clarification Rounds */}
      {roundHistory.length > 1 && (
        <div className="mt-4 border-t border-dotted border-[#8FA3BF]/60 pt-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-[#0B2A5B] dark:text-slate-200">
              Readiness across rounds
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#06756C] dark:text-[#07A99C]">
              {roundHistory.map((r) => `R${r.round}: ${r.score}%`).join(' → ')}
            </span>
          </div>
          <div className="mt-2 flex items-end gap-2 h-10">
            {roundHistory.map((entry) => (
              <div key={entry.round} className="flex flex-1 flex-col items-center gap-1">
                <div className="w-full rounded-[4px] bg-[#8FA3BF]/20 h-7 flex items-end overflow-hidden">
                  <div
                    className={`w-full transition-all duration-500 ${
                      entry.score >= 75
                        ? 'bg-[#22C55E]'
                        : entry.score >= 40
                          ? 'bg-[#F5A623]'
                          : 'bg-[#EF4444]'
                    }`}
                    style={{ height: `${Math.max(12, entry.score)}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] text-[#0B2A5B]/60 tabular-nums dark:text-slate-400">
                  R{entry.round}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
};
