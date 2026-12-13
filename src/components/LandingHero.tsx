import React, { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, HelpCircle, Play, X } from 'lucide-react';
import { motion } from 'motion/react';
import { SAMPLE_MESSAGES, type SampleMessage } from '../lib/samples';
import { ThemeToggle } from './Navbar';

interface LandingHeroProps {
  message: string;
  onChangeMessage: (val: string) => void;
  onAnalyze: (overrideMessage?: string) => void;
  onJudgeDemo: () => void;
  onOpenWorkspace: () => void;
  isLoading?: boolean;
  error: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

const FEATURED_SAMPLES = SAMPLE_MESSAGES.filter((s) => s.featured);
const LEAD_SCENARIO = SAMPLE_MESSAGES[0];
const OTHER_SCENARIOS = SAMPLE_MESSAGES.slice(1);

const HandDrawnArrow: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 42 16"
    fill="none"
    aria-hidden="true"
    className={`h-4 w-10 text-[#8FA3BF] ${className}`}
  >
    <path
      d="M2 9.5C12 6.5 25 6.8 38 8.5M38 8.5L32.5 3.5M38 8.5L32 13"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const LandingHero: React.FC<LandingHeroProps> = ({
  message,
  onChangeMessage,
  onAnalyze,
  onJudgeDemo,
  onOpenWorkspace,
  isLoading = false,
  error,
  theme,
  onToggleTheme,
}) => {
  const [selectedSampleId, setSelectedSampleId] = useState<string | null>(null);
  const trimmedLen = message.trim().length;
  const isTooShort = trimmedLen > 0 && trimmedLen < 15;
  const isTooLong = trimmedLen > 4000;

  const handleSelectSample = (sample: SampleMessage) => {
    setSelectedSampleId(sample.id);
    onChangeMessage(sample.message);
  };

  return (
    <div className="paper-grain">
      {/* Asymmetric Editorial Hero */}
      <section className="border-b border-[#0B2A5B]/15 py-10 sm:py-14 lg:py-16 dark:border-[#8FA3BF]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Quiet utility line */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#8FA3BF]/30 pb-3">
            <p className="text-xs font-medium text-[#06756C] dark:text-[#07A99C]">
              Client Brief Auditor · Evidence-verified
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenWorkspace}
                className="min-h-[34px] rounded-lg border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] transition-colors hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Inspect workspace tabs
              </button>
              <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12"
          >
            {/* LEFT COLUMN: Editorial Headline + Live Annotated Preview */}
            <div className="lg:col-span-6">
              <h1 className="font-display text-balance text-4xl font-bold tracking-tight text-[#0B2A5B] sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08] dark:text-white">
                Stop building what clients didn&apos;t say.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-[#0B2A5B]/80 sm:text-lg dark:text-slate-300">
                Paste what the client sent. We&apos;ll show you what they didn&apos;t say.
              </p>

              {/* Live annotated product preview (real product instead of generic illustration) */}
              <div className="mt-8 rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#8FA3BF]/30 pb-3">
                  <span className="font-mono text-xs font-semibold text-[#0B2A5B] dark:text-slate-200">
                    Annotated Message Preview
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded border border-[#0B2A5B]/20 bg-[#FAFAF7] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#0B2A5B] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    <span className="h-2 w-2 rounded-full bg-[#EF4444]" />
                    3 of 16 confirmed
                  </span>
                </div>

                <p className="font-mono mt-4 text-[13px] leading-7 text-[#0B2A5B] dark:text-slate-200">
                  &ldquo;I want a{' '}
                  <span className="highlighter-amber font-medium">modern</span> website for my
                  clothing business. It should{' '}
                  <span className="underline decoration-[#22C55E] decoration-2 underline-offset-4">
                    show my products
                  </span>{' '}
                  and{' '}
                  <span className="highlighter-amber font-medium">look attractive</span>. I will
                  send you the logo. I need it done{' '}
                  <span className="highlighter-amber font-medium">ASAP</span> as my budget is{' '}
                  <span className="highlighter-amber font-medium">not very high</span>.&rdquo;
                </p>

                {/* Status pill & dotted connector readout matching the logo's pills */}
                <div className="mt-4 space-y-2 border-t border-dotted border-[#8FA3BF]/60 pt-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2A5B] dark:text-slate-200">
                      <span className="inline-flex h-4 w-5 items-center justify-center rounded-full bg-[#22C55E] text-white">
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span>Client provides logo</span>
                    </span>
                    <span className="hidden sm:block flex-1 border-b border-dotted border-[#8FA3BF]" />
                    <span className="stamp-confirmed rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      Confirmed
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2A5B] dark:text-slate-200">
                      <span className="inline-flex h-4 w-5 items-center justify-center rounded-full bg-[#F5A623] text-[#0B2A5B]">
                        <HelpCircle className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <span>&ldquo;Modern&rdquo; &amp; &ldquo;ASAP&rdquo; lack concrete criteria</span>
                    </span>
                    <span className="hidden sm:block flex-1 border-b border-dotted border-[#8FA3BF]" />
                    <span className="stamp-unclear rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      Unclear
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#0B2A5B] dark:text-slate-200">
                      <span className="inline-flex h-4 w-5 items-center justify-center rounded-full bg-[#EF4444] text-white">
                        <X className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span>Online checkout &amp; payment method unstated</span>
                    </span>
                    <span className="hidden sm:block flex-1 border-b border-dotted border-[#8FA3BF]" />
                    <span className="stamp-missing rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                      Missing
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: WhatsApp-style / Lined-Paper Notepad Input Card */}
            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-[12px] border border-[#0B2A5B]/25 bg-white shadow-sm dark:border-[#8FA3BF]/30 dark:bg-[#0A1D3D]">
                {/* Notepad header bar */}
                <div className="flex items-center justify-between gap-3 border-b border-[#0B2A5B]/15 bg-[#0B2A5B] px-4 py-3 text-white dark:border-[#8FA3BF]/20">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/briefready-icon.png"
                      alt=""
                      className="h-6 w-6 rounded bg-[#FAFAF7] p-0.5"
                    />
                    <div>
                      <label htmlFor="client-message-input" className="block text-xs font-semibold text-white">
                        Incoming Client Message
                      </label>
                      <span className="block text-[11px] text-[#8FA3BF]">
                        WhatsApp, email, or call notes
                      </span>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      isTooLong
                        ? 'text-red-300'
                        : isTooShort
                          ? 'text-amber-300'
                          : 'text-slate-200'
                    }`}
                  >
                    {trimmedLen.toLocaleString()} / 4,000
                  </span>
                </div>

                {/* Lined-paper monospace textarea */}
                <div className="p-4 sm:p-5">
                  <textarea
                    id="client-message-input"
                    rows={7}
                    value={message}
                    onChange={(e) => {
                      setSelectedSampleId(null);
                      onChangeMessage(e.target.value);
                    }}
                    placeholder='Paste what the client sent — e.g. "I want a modern website for my clothing business. It should show my products and look attractive. I will send you the logo. I need it done ASAP as my budget is not very high."'
                    className="notepad-lines font-mono w-full resize-y rounded-[8px] border border-[#8FA3BF]/50 px-3.5 py-3 text-[13px] leading-[28px] text-[#0B2A5B] placeholder:text-[#8FA3BF] focus:border-[#07A99C] focus:outline-none focus:ring-2 focus:ring-[#07A99C]/30 dark:border-slate-700 dark:text-slate-100 dark:placeholder:text-slate-400"
                  />

                  {(isTooShort || isTooLong || error) && (
                    <div
                      role="alert"
                      className="mt-3 flex items-start gap-2 rounded-[8px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#B91C1C] dark:text-red-300"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                      <span>
                        {error ||
                          (isTooLong
                            ? 'Please shorten the message below 4,000 characters.'
                            : 'Please enter at least 15 characters for a reliable review.')}
                      </span>
                    </div>
                  )}

                  {/* Sample quick-fill chips */}
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-[#0B2A5B]/70 dark:text-slate-300">
                      Load sample:
                    </span>
                    {FEATURED_SAMPLES.map((sample) => (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleSelectSample(sample)}
                        className={`rounded-[8px] border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] ${
                          selectedSampleId === sample.id
                            ? 'border-[#07A99C] bg-[#07A99C]/15 font-semibold text-[#0B2A5B] dark:text-white'
                            : 'border-[#8FA3BF]/60 bg-[#FAFAF7] text-[#0B2A5B] hover:border-[#0B2A5B]/40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                        }`}
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>

                  {/* Primary action row */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#8FA3BF]/30 pt-4">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={onJudgeDemo}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#0B2A5B]/25 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2A5B] transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <Play className="h-3.5 w-3.5 text-[#07A99C]" />
                      <span>Judge demo</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading || isTooLong}
                      onClick={() => onAnalyze()}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] bg-[#07A99C] px-5 py-2.5 text-sm font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
                    >
                      <span>{isLoading ? 'Analyzing...' : 'Analyze message'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="mt-3 text-[11px] text-[#0B2A5B]/65 dark:text-slate-400">
                    Evidence-verified · Vague-word detection · Never invents requirements · Results must be reviewed.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Full-width Navy Band: Why it matters */}
      <section className="border-b border-[#0B2A5B]/20 bg-[#0B2A5B] py-12 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <p className="font-mono text-xs font-semibold text-[#07A99C]">
                Why it matters
              </p>
              <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-white">
                How unchallenged assumptions turn into unpaid hours
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-8 lg:grid-cols-4">
              {[
                { label: '01. Scope mismatch', text: 'Client pictures online checkout while you quote a static showcase.' },
                { label: '02. Rework', text: 'Subjective words like "modern" force complete visual redesigns.' },
                { label: '03. Wasted time', text: 'Waiting on missing photos, copy, and domain access stalls delivery.' },
                { label: '04. Disputes', text: 'No quote-verified baseline turns sign-offs into invoice tension.' },
              ].map((step) => (
                <div key={step.label} className="border-t border-[#8FA3BF]/35 pt-3">
                  <h3 className="font-display text-sm font-bold text-white">{step.label}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{step.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works with hand-drawn-style arrows */}
      <section className="border-b border-[#0B2A5B]/15 py-14 dark:border-[#8FA3BF]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold text-[#06756C] dark:text-[#07A99C]">
              How it works
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B2A5B] sm:text-3xl dark:text-white">
              Four verification steps before you quote
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 items-stretch gap-4 md:grid-cols-7">
            {[
              { title: '01. Paste', body: 'Drop the raw email, WhatsApp note, or transcript (15–4,000 chars).' },
              { title: '02. Rules + AI', body: 'Regex lexicon flags vague words while Gemini extracts structured facts.' },
              { title: '03. Evidence check', body: 'Every Confirmed claim must match a verbatim or ≥90% fuzzy quote.' },
              { title: '04. Brief', body: 'Review your Readiness Score, Rework Risk, checklist, and client questions.' },
            ].map((item, idx) => (
              <React.Fragment key={item.title}>
                <div className="flex flex-col justify-between rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-[#0B2A5B]/75 dark:text-slate-300">
                      {item.body}
                    </p>
                  </div>
                </div>
                {idx < 3 && (
                  <div className="hidden md:flex items-center justify-center">
                    <HandDrawnArrow />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Asymmetric Benchmark Scenarios (1 featured lead + compact list) */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-col justify-between gap-2 border-b border-[#0B2A5B]/15 pb-4 sm:flex-row sm:items-end dark:border-[#8FA3BF]/20">
            <div>
              <p className="font-mono text-xs font-semibold text-[#06756C] dark:text-[#07A99C]">
                Benchmark Library
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0B2A5B] dark:text-white">
                Try 9 real client scenarios
              </h2>
            </div>
            <p className="text-xs text-[#0B2A5B]/70 dark:text-slate-400">
              Click any scenario to load and run immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Featured Lead Scenario */}
            <div className="lg:col-span-5">
              <button
                type="button"
                onClick={() => {
                  handleSelectSample(LEAD_SCENARIO);
                  onAnalyze(LEAD_SCENARIO.message);
                }}
                className="flex h-full w-full flex-col justify-between rounded-[10px] border border-[#0B2A5B]/25 bg-white p-6 text-left transition-colors hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#06756C] dark:text-[#07A99C]">
                    Featured Benchmark · {LEAD_SCENARIO.categoryTag}
                  </span>
                  <h3 className="font-display mt-2 text-2xl font-bold text-[#0B2A5B] dark:text-white">
                    {LEAD_SCENARIO.label}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#0B2A5B]/80 dark:text-slate-300">
                    {LEAD_SCENARIO.description}
                  </p>
                  <p className="notepad-lines font-mono mt-4 rounded-[8px] border border-[#8FA3BF]/40 p-3.5 text-xs leading-[26px] text-[#0B2A5B] dark:border-slate-700 dark:text-slate-200">
                    &ldquo;{LEAD_SCENARIO.message}&rdquo;
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#0B2A5B] dark:text-[#07A99C]">
                  <span>Run featured benchmark</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#07A99C]" />
                </span>
              </button>
            </div>

            {/* Compact Two-Column Index for the other 8 */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
              {OTHER_SCENARIOS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    handleSelectSample(sample);
                    onAnalyze(sample.message);
                  }}
                  className="group flex flex-col justify-between rounded-[10px] border border-[#8FA3BF]/50 bg-white p-4 text-left transition-colors hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-[#06756C] dark:text-[#07A99C]">
                        {sample.categoryTag}
                      </span>
                      <span className="font-mono text-[#8FA3BF] tabular-nums">
                        {sample.message.length} chars
                      </span>
                    </div>
                    <h3 className="font-display mt-1 text-base font-bold text-[#0B2A5B] dark:text-white">
                      {sample.label}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-[#0B2A5B]/70 dark:text-slate-300">
                      {sample.description}
                    </p>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#0B2A5B] group-hover:text-[#06756C] dark:text-slate-200 dark:group-hover:text-[#07A99C]">
                    <span>Analyze</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
