import React from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { SAMPLE_MESSAGES, type SampleMessage } from '../lib/samples';
import { ThemeToggle } from './Navbar';

interface SampleBriefsPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectAndAnalyze: (sample: SampleMessage) => void;
  onJudgeDemo: () => void;
}

const LEAD_SAMPLE = SAMPLE_MESSAGES[0];
const OTHER_SAMPLES = SAMPLE_MESSAGES.slice(1);

export const SampleBriefsPage: React.FC<SampleBriefsPageProps> = ({
  theme,
  onToggleTheme,
  onSelectAndAnalyze,
  onJudgeDemo,
}) => {
  return (
    <div className="paper-grain">
      {/* Editorial Header */}
      <section className="border-b border-[#0B2A5B]/15 py-10 sm:py-14 dark:border-[#8FA3BF]/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex items-center justify-between gap-4 border-b border-[#8FA3BF]/30 pb-3">
            <p className="text-xs font-medium text-[#06756C] dark:text-[#07A99C]">
              Sample Briefs · 9 Benchmark Scenarios
            </p>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          </div>

          <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="font-display text-balance text-3xl font-bold tracking-tight text-[#0B2A5B] sm:text-5xl dark:text-white">
                Test any client message pattern in one click.
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#0B2A5B]/80 dark:text-slate-300">
                From a 17-character &ldquo;Make me a website&rdquo; prompt to contradictory budgets and well-scoped SaaS specs. Click any scenario to load it into the Analyzer and run the full pipeline automatically.
              </p>
            </div>

            <div className="lg:col-span-4 lg:flex lg:justify-end">
              <button
                type="button"
                onClick={onJudgeDemo}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#07A99C] px-5 py-2.5 text-sm font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
              >
                <Play className="h-4 w-4" />
                <span>Run Clothing Demo</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Benchmark Showcase */}
      <section className="py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Featured Lead Scenario */}
            {LEAD_SAMPLE && (
              <motion.button
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
                onClick={() => onSelectAndAnalyze(LEAD_SAMPLE)}
                className="group flex flex-col justify-between rounded-[12px] border border-[#0B2A5B]/25 bg-white p-6 text-left shadow-xs transition-colors hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] lg:col-span-5 dark:border-[#8FA3BF]/30 dark:bg-[#0B2044]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="stamp-unclear rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                      Featured · {LEAD_SAMPLE.categoryTag}
                    </span>
                    <span className="font-mono text-[11px] tabular-nums text-[#0B2A5B]/60 dark:text-slate-400">
                      {LEAD_SAMPLE.message.length} chars
                    </span>
                  </div>

                  <h2 className="font-display mt-3 text-2xl font-bold text-[#0B2A5B] dark:text-white">
                    {LEAD_SAMPLE.label}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#0B2A5B]/75 dark:text-slate-300">
                    {LEAD_SAMPLE.description}
                  </p>

                  <div className="notepad-lines mt-5 rounded-[8px] border border-[#8FA3BF]/40 p-4 dark:border-slate-700">
                    <p className="font-mono text-[13px] leading-7 text-[#0B2A5B] dark:text-slate-200">
                      &ldquo;{LEAD_SAMPLE.message}&rdquo;
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-dotted border-[#8FA3BF]/60 pt-3.5 text-xs font-bold text-[#06756C] dark:text-[#07A99C]">
                  <span>Load &amp; analyze this brief</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </div>
              </motion.button>
            )}

            {/* 8 Additional Scenarios */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
              {OTHER_SAMPLES.map((sample, idx) => (
                <motion.button
                  key={sample.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2, delay: idx * 0.025 }}
                  onClick={() => onSelectAndAnalyze(sample)}
                  className="group flex flex-col justify-between rounded-[10px] border border-[#0B2A5B]/20 bg-white p-4 text-left shadow-xs transition-colors hover:border-[#07A99C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C] dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] font-semibold text-[#06756C] dark:text-[#07A99C]">
                        {sample.categoryTag}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[#0B2A5B]/55 dark:text-slate-400">
                        {sample.message.length} chars
                      </span>
                    </div>

                    <h2 className="font-display mt-1.5 text-base font-bold text-[#0B2A5B] dark:text-white">
                      {sample.label}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[#0B2A5B]/75 dark:text-slate-300">
                      {sample.description}
                    </p>

                    <div className="mt-3 rounded-[6px] border border-[#8FA3BF]/30 bg-[#FAFAF7] p-2.5 dark:border-slate-700 dark:bg-slate-900">
                      <p className="font-mono line-clamp-3 text-[11px] leading-relaxed text-[#0B2A5B]/85 dark:text-slate-300">
                        &ldquo;{sample.message}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between border-t border-dotted border-[#8FA3BF]/50 pt-2.5">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2A5B] group-hover:text-[#06756C] dark:text-slate-200 dark:group-hover:text-[#07A99C]">
                      <span>Load &amp; analyze</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
