import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  ClipboardPaste,
  Cpu,
  FileCheck2,
  FileSearch,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from './Navbar';

interface HowItWorksPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onJudgeDemo: () => void;
}

const PIPELINE_STEPS = [
  {
    num: '01',
    title: 'Paste',
    subtitle: 'Raw client input (15–4,000 chars)',
    description:
      'Drop in any messy email, WhatsApp thread, or Slack message. BriefReady trims and sanitizes the text without altering your client’s wording.',
    icon: ClipboardPaste,
    accent: 'text-[#06756C] dark:text-[#07A99C]',
    badge: 'Input gate',
  },
  {
    num: '02',
    title: 'Rules + AI',
    subtitle: 'Lexicon scan + structured extraction',
    description:
      'A deterministic regex engine flags subjective words (time, budget, design, usability, quantity) in parallel with strict JSON extraction at temperature 0.1.',
    icon: Cpu,
    accent: 'text-[#F5A623]',
    badge: 'Parallel pass',
  },
  {
    num: '03',
    title: 'Evidence check',
    subtitle: 'Quote verification & Hallucination Shield',
    description:
      'Every Confirmed claim must match a verbatim or ≥90% fuzzy quote in the original message. Anything unbacked is rejected and moved to Missing.',
    icon: ShieldCheck,
    accent: 'text-[#0B2A5B] dark:text-slate-200',
    badge: 'Zero assumptions',
  },
  {
    num: '04',
    title: 'Brief',
    subtitle: 'Readiness score, risk & questions',
    description:
      'Generates a facts-only brief, deliverables checklist, rework risk estimate, X-ray readings, and up to 10 prioritized questions ready for your client.',
    icon: FileCheck2,
    accent: 'text-[#15803D] dark:text-[#22C55E]',
    badge: 'Editable output',
  },
];

const WHY_IT_MATTERS = [
  {
    step: '01. Scope mismatch',
    desc: 'A client writes "show my products" while picturing cart checkout, tax rules, and an admin inventory dashboard.',
    icon: FileSearch,
    tone: 'text-[#F5A623]',
  },
  {
    step: '02. Rework',
    desc: 'You design a clean brochure site; the client wanted dark mode, bold motion, and custom photography.',
    icon: RefreshCw,
    tone: 'text-[#07A99C]',
  },
  {
    step: '03. Wasted time',
    desc: 'Days vanish rebuilding layouts, chasing copy and photos, and refactoring undocumented features.',
    icon: AlertTriangle,
    tone: 'text-[#F5A623]',
  },
  {
    step: '04. Disputes',
    desc: 'Without a quote-verified baseline, milestone sign-offs turn into endless revisions and invoice friction.',
    icon: ShieldCheck,
    tone: 'text-[#EF4444]',
  },
];

const NEVER_DO_LIST = [
  'Never invent unstated features (like Stripe checkout, logins, or admin panels) and mark them Confirmed.',
  'Never pick page counts, hosting providers, or tech stacks on behalf of your client.',
  'Never treat subjective words like "modern", "ASAP", or "not very high" as clear requirements.',
  'Never hide how scores are computed—the Readiness ratio and Rework Risk formula stay transparent.',
  'Never lock you into AI output—every requirement, priority, and question is inline-editable and movable.',
];

const HandDrawnArrow: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 42 16"
    fill="none"
    aria-hidden="true"
    className={`h-4 w-9 text-[#8FA3BF] ${className}`}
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

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({
  theme,
  onToggleTheme,
  onJudgeDemo,
}) => {
  return (
    <div className="paper-grain">
      {/* Editorial Header */}
      <section className="border-b border-[#0B2A5B]/15 py-10 sm:py-14 dark:border-[#8FA3BF]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-[#8FA3BF]/30 pb-3">
            <p className="text-xs font-medium text-[#06756C] dark:text-[#07A99C]">
              How BriefReady Works · 4-Stage Pipeline
            </p>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>

          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-[#0B2A5B] sm:text-5xl dark:text-white">
                Four stages between a vague message and a safe quote.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#0B2A5B]/80 sm:text-lg dark:text-slate-300">
                BriefReady treats AI as a structured extraction assistant—never a decision-maker. Every confirmed fact must survive a deterministic quote check.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
              <button
                type="button"
                onClick={onJudgeDemo}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#07A99C] px-4 py-2.5 text-sm font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
              >
                <span>Play Judge Demo</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <Link
                to="/sample-briefs"
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[#0B2A5B]/25 bg-white px-4 py-2.5 text-sm font-medium text-[#0B2A5B] transition-colors hover:border-[#0B2A5B] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-[#8FA3BF]/35 dark:bg-[#0B2044] dark:text-slate-200"
              >
                <span>Browse 9 sample briefs</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Animated Pipeline */}
      <section className="py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#06756C] dark:text-[#07A99C]">
              Verification pipeline
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#0B2A5B] sm:text-3xl dark:text-white">
              Paste → Rules + AI → Evidence check → Brief
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {PIPELINE_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <motion.div
                  key={step.num}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.25, delay: index * 0.06 }}
                  className="relative flex flex-col justify-between rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-dotted border-[#8FA3BF]/50 pb-2.5">
                      <span className="font-mono text-xs font-bold text-[#06756C] dark:text-[#07A99C]">
                        Step {step.num}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-[#0B2A5B]/65 dark:text-slate-400">
                        {step.badge}
                      </span>
                    </div>

                    <div className="mt-4 flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#8FA3BF]/40 bg-[#FAFAF7] dark:border-slate-700 dark:bg-slate-900">
                        <Icon className={`h-5 w-5 ${step.accent}`} />
                      </div>
                      <div>
                        <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
                          {step.title}
                        </h3>
                        <p className="text-[11px] text-[#0B2A5B]/65 dark:text-slate-400">
                          {step.subtitle}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3.5 text-sm leading-relaxed text-[#0B2A5B]/80 dark:text-slate-300">
                      {step.description}
                    </p>
                  </div>

                  {index < PIPELINE_STEPS.length - 1 && (
                    <div className="mt-4 flex items-center justify-between border-t border-dotted border-[#8FA3BF]/50 pt-3 text-xs font-medium text-[#0B2A5B]/75 dark:text-slate-300">
                      <span>Next: {PIPELINE_STEPS[index + 1].title}</span>
                      <HandDrawnArrow />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Full-width Navy Band: Why It Matters */}
      <section className="border-y border-[#0B2A5B] bg-[#0B2A5B] py-14 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-[#07A99C]">
              Why it matters
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white sm:text-3xl">
              Scope mismatch → Rework → Wasted time → Disputes
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Unverified assumptions compound at every stage of delivery. Catching gaps in five seconds prevents weeks of friction.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_IT_MATTERS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.22, delay: idx * 0.05 }}
                  className="rounded-[10px] border border-[#8FA3BF]/30 bg-white/5 p-5"
                >
                  <Icon className={`h-5 w-5 ${item.tone}`} />
                  <h3 className="font-display mt-3 text-base font-semibold text-white">
                    {item.step}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
                    {item.desc}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* What BriefReady will never do */}
      <section className="py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-6 shadow-xs sm:p-8 dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
            <div className="flex items-center gap-2.5 border-b border-[#0B2A5B]/15 pb-4 dark:border-[#8FA3BF]/20">
              <Ban className="h-5 w-5 text-[#EF4444]" />
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B2A5B] dark:text-white">
                  What BriefReady will never do
                </h2>
                <p className="mt-0.5 text-xs text-[#0B2A5B]/70 dark:text-slate-300">
                  Guardrails built directly into the prompt and deterministic validator:
                </p>
              </div>
            </div>

            <ul className="mt-5 divide-y divide-dotted divide-[#8FA3BF]/50">
              {NEVER_DO_LIST.map((rule) => (
                <li
                  key={rule}
                  className="flex items-start gap-3 py-3.5 text-sm text-[#0B2A5B] dark:text-slate-200"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#07A99C]" />
                  <span>{rule}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
