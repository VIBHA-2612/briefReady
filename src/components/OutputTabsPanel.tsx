import React, { useEffect, useRef, useState } from 'react';
import {
  CheckSquare,
  ChevronDown,
  Copy,
  Download,
  FileCode2,
  FileText,
  HelpCircle,
  Layers,
  MessageSquareReply,
  Play,
  Printer,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import type { AnalysisResult, RoundHistoryEntry } from '../lib/types';
import { AmbiguityXray } from './AmbiguityXray';
import { ClientReplyMode } from './ClientReplyMode';
import { HallucinationShield } from './HallucinationShield';

export type WorkspaceTab =
  | 'brief'
  | 'checklist'
  | 'questions'
  | 'shield'
  | 'xray'
  | 'reply';

interface OutputTabsPanelProps {
  result: AnalysisResult | null;
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  activeXrayTerm: string | null;
  onSelectXrayTerm: (term: string) => void;
  onInjectFakeClaim: (claim: { requirement: string; evidence: string; category: string }) => void;
  onCopyText: (text: string, label: string) => void;
  onExportMarkdown: () => void;
  onExportText: () => void;
  onExportJson: () => void;
  onShareBrief: () => void;
  onPrintPdf: () => void;
  onOpenExternal: (url: string, label: string, fallbackCopyText?: string) => void;
  onLoadExample: () => void;
  suggestedReply?: string;
  roundHistory: RoundHistoryEntry[];
  isSubmittingReply: boolean;
  onSubmitReply: (replyText: string) => void;
}

const EmptyTabState: React.FC<{
  title: string;
  description: string;
  onLoadExample: () => void;
}> = ({ title, description, onLoadExample }) => (
  <div className="rounded-[10px] border border-[#8FA3BF]/45 bg-[#FAFAF7] p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
    <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">{title}</h3>
    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#0B2A5B]/75 dark:text-slate-300">
      {description}
    </p>
    <button
      type="button"
      onClick={onLoadExample}
      className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#07A99C] px-4 py-2 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
    >
      <Play className="h-3.5 w-3.5" />
      <span>Load example</span>
    </button>
  </div>
);

export const OutputTabsPanel: React.FC<OutputTabsPanelProps> = ({
  result,
  activeTab,
  onChangeTab,
  activeXrayTerm,
  onSelectXrayTerm,
  onInjectFakeClaim,
  onCopyText,
  onExportMarkdown,
  onExportText,
  onExportJson,
  onShareBrief,
  onPrintPdf,
  onOpenExternal,
  onLoadExample,
  suggestedReply,
  roundHistory,
  isSubmittingReply,
  onSubmitReply,
}) => {
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!downloadMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDownloadMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDownloadMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [downloadMenuOpen]);

  const tabs: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'brief', label: 'Brief', icon: FileText },
    { id: 'checklist', label: 'Checklist', icon: CheckSquare },
    { id: 'questions', label: 'Questions', icon: HelpCircle, badge: result?.questions.length },
    { id: 'shield', label: 'Hallucination Shield', icon: ShieldCheck, badge: result?.shield.length },
    { id: 'xray', label: 'X-ray', icon: Layers, badge: result?.xray.length },
    { id: 'reply', label: 'Client Reply', icon: MessageSquareReply },
  ];

  const copyBriefText = () => {
    if (!result) return;
    const lines = [
      `PROJECT BRIEF`,
      `Summary: ${result.brief.projectSummary}`,
      '',
      `CONFIRMED FACTS:`,
      ...result.brief.confirmedFacts.map((f) => `- [${f.category}] ${f.statement} ("${f.evidence}")`),
      '',
      `TO BE CONFIRMED:`,
      ...result.brief.toBeConfirmed.map((t) => `- ${t.topic}: ${t.question}`),
    ];
    onCopyText(lines.join('\n'), 'Copied brief to clipboard');
  };

  const copyChecklistText = () => {
    if (!result) return;
    const lines = [
      'DELIVERABLES CHECKLIST',
      '',
      'Confirmed:',
      ...result.checklist.confirmed.map((c) => `[x] ${c}`),
      '',
      'To be confirmed:',
      ...result.checklist.toBeConfirmed.map((t) => `[ ] ${t}`),
    ];
    onCopyText(lines.join('\n'), 'Copied checklist to clipboard');
  };

  const copyQuestionsText = () => {
    if (!result) return;
    const lines = result.questions.map(
      (q, idx) => `${idx + 1}. [${q.priority.toUpperCase()}] ${q.question}`
    );
    onCopyText(lines.join('\n'), 'Copied questions to clipboard');
  };

  return (
    <div id="output-tabs-panel" className="rounded-[10px] border border-[#0B2A5B]/20 bg-white shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
      {/* Tab navigation bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 border-b border-[#8FA3BF]/35 px-4 py-3">
        <div role="tablist" aria-label="Brief outputs and safeguards" className="flex flex-wrap items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] ${
                  isActive
                    ? 'bg-[#07A99C] text-[#0B2A5B]'
                    : 'text-[#0B2A5B]/75 hover:bg-[#FAFAF7] hover:text-[#0B2A5B] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-[#0B2A5B]' : 'text-[#8FA3BF]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Export & Share actions */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              disabled={!result}
              aria-haspopup="menu"
              aria-expanded={downloadMenuOpen}
              onClick={() => setDownloadMenuOpen((open) => !open)}
              title={result ? 'Download brief as Markdown, text, or JSON' : 'Analyze a message first to download'}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {downloadMenuOpen && result && (
              <div
                role="menu"
                aria-label="Download formats"
                className="absolute right-0 z-30 mt-1.5 w-48 rounded-[8px] border border-[#0B2A5B]/20 bg-white py-1 shadow-md dark:border-slate-700 dark:bg-slate-900"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    onExportMarkdown();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:bg-[#FAFAF7] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5 text-[#07A99C]" />
                  <span>Download Markdown (.md)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    onExportText();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:bg-[#FAFAF7] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileText className="h-3.5 w-3.5 text-[#8FA3BF]" />
                  <span>Download as text (.txt)</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setDownloadMenuOpen(false);
                    onExportJson();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:bg-[#FAFAF7] dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <FileCode2 className="h-3.5 w-3.5 text-[#0B2A5B] dark:text-slate-300" />
                  <span>Download JSON (.json)</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={!result}
            onClick={onPrintPdf}
            title={result ? 'Print or save as PDF' : 'Analyze a message first to print'}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print / PDF</span>
          </button>

          <button
            type="button"
            onClick={onShareBrief}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-5 print-only-container">
        {activeTab === 'brief' && (
          !result ? (
            <EmptyTabState
              title="No brief generated yet"
              description="Paste a client message or load the sample clothing brief to generate a quote-verified project summary."
              onLoadExample={onLoadExample}
            />
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
                    Evidence-Verified Project Brief
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#0B2A5B]/80 dark:text-slate-300">
                    {result.brief.projectSummary}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyBriefText}
                  className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] shrink-0 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy brief</span>
                </button>
              </div>

              <div>
                <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#15803D] dark:text-[#4ADE80]">
                  Confirmed facts (explicitly stated)
                </h4>
                {result.brief.confirmedFacts.length === 0 ? (
                  <p className="mt-2 text-xs text-[#0B2A5B]/65 dark:text-slate-400">No confirmed facts yet.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {result.brief.confirmedFacts.map((fact) => (
                      <li
                        key={fact.id}
                        className="rounded-[8px] border border-[#8FA3BF]/40 bg-[#FAFAF7] p-3 text-sm dark:border-slate-800 dark:bg-slate-950/60"
                      >
                        <span className="font-semibold text-[#0B2A5B] dark:text-white">
                          {fact.statement}
                        </span>
                        <span className="ml-2 text-xs text-[#0B2A5B]/65 dark:text-slate-400">
                          ({fact.category})
                        </span>
                        <div className="mt-1.5 flex items-center gap-2 text-xs">
                          <span className="hidden sm:inline-block w-6 border-b border-dotted border-[#8FA3BF]" />
                          <p className="font-mono text-[#0B2A5B]/75 dark:text-slate-400">
                            Evidence: &ldquo;{fact.evidence}&rdquo;
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-[#9A5B00] dark:text-[#FBBF24]">
                  To be confirmed before starting
                </h4>
                {result.brief.toBeConfirmed.length === 0 ? (
                  <p className="mt-2 text-xs text-[#0B2A5B]/65 dark:text-slate-400">Everything is confirmed.</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {result.brief.toBeConfirmed.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-[8px] border border-[#8FA3BF]/40 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#0A1D3D]"
                      >
                        <p className="font-semibold text-[#0B2A5B] dark:text-white">
                          {item.topic}{' '}
                          <span className="font-normal text-[#0B2A5B]/65 dark:text-slate-400">
                            · {item.reason}
                          </span>
                        </p>
                        <p className="mt-1 font-medium text-[#06756C] dark:text-[#07A99C]">
                          Question: {item.question}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )
        )}

        {activeTab === 'checklist' && (
          !result ? (
            <EmptyTabState
              title="No deliverables checklist yet"
              description="Analyze a message to split confirmed deliverables from items that still need client confirmation."
              onLoadExample={onLoadExample}
            />
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
                  Deliverables Checklist
                </h3>
                <button
                  type="button"
                  onClick={copyChecklistText}
                  className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy checklist</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-[8px] border border-[#22C55E]/40 bg-[#22C55E]/6 p-4">
                  <h4 className="font-mono text-xs font-bold uppercase tracking-wide text-[#15803D] dark:text-[#4ADE80]">
                    Confirmed ({result.checklist.confirmed.length})
                  </h4>
                  <ul className="mt-2.5 space-y-2 text-xs text-[#0B2A5B] dark:text-slate-200">
                    {result.checklist.confirmed.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono font-bold text-[#22C55E]">[✓]</span>
                        <span>{line}</span>
                      </li>
                    ))}
                    {result.checklist.confirmed.length === 0 && (
                      <li className="text-[#0B2A5B]/65 dark:text-slate-400">No confirmed deliverables yet.</li>
                    )}
                  </ul>
                </div>

                <div className="rounded-[8px] border border-[#F5A623]/50 bg-[#F5A623]/8 p-4">
                  <h4 className="font-mono text-xs font-bold uppercase tracking-wide text-[#9A5B00] dark:text-[#FBBF24]">
                    To be confirmed ({result.checklist.toBeConfirmed.length})
                  </h4>
                  <ul className="mt-2.5 space-y-2 text-xs text-[#0B2A5B] dark:text-slate-200">
                    {result.checklist.toBeConfirmed.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono font-bold text-[#9A5B00] dark:text-[#F5A623]">[ ]</span>
                        <span>{line}</span>
                      </li>
                    ))}
                    {result.checklist.toBeConfirmed.length === 0 && (
                      <li className="text-[#0B2A5B]/65 dark:text-slate-400">All deliverables confirmed.</li>
                    )}
                  </ul>
                </div>
              </div>
            </div>
          )
        )}

        {activeTab === 'questions' && (
          !result ? (
            <EmptyTabState
              title="No client questions generated yet"
              description="Load an example or analyze a client inquiry to build up to 10 prioritized, deduplicated questions."
              onLoadExample={onLoadExample}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
                    Prioritized Client Questions (max 10)
                  </h3>
                  <p className="text-xs text-[#0B2A5B]/65 dark:text-slate-400">
                    Ordered High → Medium → Low, de-duplicated automatically.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={copyQuestionsText}
                  className="no-print inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy questions</span>
                </button>
              </div>

              {result.questions.length === 0 ? (
                <p className="text-sm text-[#0B2A5B]/65 dark:text-slate-400">No follow-up questions needed.</p>
              ) : (
                <ol className="space-y-2.5">
                  {result.questions.map((q, idx) => (
                    <li
                      key={q.id + idx}
                      className="rounded-[8px] border border-[#8FA3BF]/40 bg-[#FAFAF7] p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                    >
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-[#8FA3BF] tabular-nums">
                          #{idx + 1}
                        </span>
                        <span
                          className={`font-semibold capitalize ${
                            q.priority === 'high'
                              ? 'text-[#B91C1C] dark:text-[#F87171]'
                              : q.priority === 'medium'
                                ? 'text-[#9A5B00] dark:text-[#FBBF24]'
                                : 'text-[#0B2A5B]/70 dark:text-slate-400'
                          }`}
                        >
                          {q.priority} priority
                        </span>
                        <span aria-hidden="true" className="text-[#8FA3BF]">·</span>
                        <span className="text-[#0B2A5B]/65 dark:text-slate-400">{q.category}</span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-[#0B2A5B] dark:text-white">
                        {q.question}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )
        )}

        {activeTab === 'shield' && (
          <HallucinationShield
            shield={result?.shield ?? []}
            hasResult={Boolean(result)}
            onInjectFakeClaim={onInjectFakeClaim}
            onLoadExample={onLoadExample}
          />
        )}

        {activeTab === 'xray' && (
          <AmbiguityXray
            xray={result?.xray ?? []}
            hasResult={Boolean(result)}
            activeTerm={activeXrayTerm}
            onSelectTerm={onSelectXrayTerm}
            onLoadExample={onLoadExample}
          />
        )}

        {activeTab === 'reply' && (
          <ClientReplyMode
            questions={result?.questions ?? []}
            hasResult={Boolean(result)}
            suggestedReply={suggestedReply}
            roundHistory={roundHistory}
            isSubmittingReply={isSubmittingReply}
            onCopyMessage={(txt) => onCopyText(txt, 'Copied client outreach message')}
            onOpenExternal={onOpenExternal}
            onSubmitReply={onSubmitReply}
            onLoadExample={onLoadExample}
          />
        )}
      </div>
    </div>
  );
};
