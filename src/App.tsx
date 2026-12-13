import { useCallback, useEffect, useMemo, useState } from 'react';
import confetti from 'canvas-confetti';
import { AlertTriangle, Check, Copy, RefreshCw, RotateCcw, X } from 'lucide-react';
import { Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AccuracyPage } from './components/AccuracyPage';
import { Footer } from './components/Footer';
import { HowItWorksPage } from './components/HowItWorksPage';
import { LandingHero } from './components/LandingHero';
import { MessageEvidenceViewer, type SelectedHighlight } from './components/MessageEvidenceViewer';
import { Navbar, ThemeToggle } from './components/Navbar';
import { NotFoundPage } from './components/NotFoundPage';
import { OutputTabsPanel, type WorkspaceTab } from './components/OutputTabsPanel';
import { ReadinessCard } from './components/ReadinessCard';
import { RequirementsSections } from './components/RequirementsSections';
import { ReworkRiskMeter } from './components/ReworkRiskMeter';
import { SampleBriefsPage } from './components/SampleBriefsPage';
import { StagedLoader } from './components/StagedLoader';
import {
  copyTextReliable,
  downloadBlobFile,
  openExternalSafe,
  shareBriefSafe,
} from './lib/browserActions';
import {
  formatBriefAsMarkdown,
  formatBriefAsText,
  recomputeDerivedResult,
} from './lib/generators';
import { SAMPLE_MESSAGES, type SampleMessage } from './lib/samples';
import type {
  AnalysisResult,
  MissingPriority,
  RoundHistoryEntry,
} from './lib/types';
import { testInjectFakeClaim } from './lib/validator';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  const navigate = useNavigate();

  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('briefready-theme');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [inputMessage, setInputMessage] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);
  const [showEmptyWorkspace, setShowEmptyWorkspace] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [roundHistory, setRoundHistory] = useState<RoundHistoryEntry[]>([]);
  const [selectedHighlight, setSelectedHighlight] = useState<SelectedHighlight | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('brief');
  const [activeXrayTerm, setActiveXrayTerm] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    copyValue?: string;
    copyLabel?: string;
  } | null>(null);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('briefready-theme', theme);
  }, [theme]);

  const showToast = useCallback(
    (msg: string, options?: { copyValue?: string; copyLabel?: string; durationMs?: number }) => {
      const payload = {
        message: msg,
        copyValue: options?.copyValue,
        copyLabel: options?.copyLabel,
      };
      setToast(payload);
      setTimeout(() => {
        setToast((prev) => (prev?.message === msg ? null : prev));
      }, options?.durationMs ?? (options?.copyValue ? 7000 : 2800));
    },
    []
  );

  const fireConfettiIfReady = useCallback((nextResult: AnalysisResult, previousLevel?: string) => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    if (nextResult.readiness.level === 'ready' && previousLevel !== 'ready') {
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.65 },
      });
    }
  }, []);

  const fetchAnalysisWithRetry = useCallback(async (trimmed: string): Promise<AnalysisResult> => {
    const attemptRequest = async (): Promise<AnalysisResult> => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30_000);
      try {
        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: trimmed }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const err = new Error(data?.error || 'Analysis failed. Please try again.');
          (err as Error & { status?: number }).status = res.status;
          throw err;
        }
        return data as AnalysisResult;
      } finally {
        clearTimeout(timeoutId);
      }
    };

    try {
      return await attemptRequest();
    } catch (firstErr) {
      const status = (firstErr as Error & { status?: number })?.status;
      const isAbort = firstErr instanceof Error && firstErr.name === 'AbortError';
      // Retry once on transient network / 5xx errors (not 4xx validation or 30s timeout)
      if (!isAbort && (!status || status >= 500)) {
        return await attemptRequest();
      }
      throw firstErr;
    }
  }, []);

  const runAnalysis = useCallback(
    async (rawText: string, options?: { isReplyRound?: boolean }) => {
      if (isAnalyzing || isSubmittingReply) return;

      const trimmed = rawText.trim();
      if (trimmed.length === 0) {
        setError('Please paste a client message first (at least 15 characters).');
        return;
      }
      if (trimmed.length < 15) {
        setError('Please enter at least 15 characters so BriefReady has enough context.');
        return;
      }
      if (trimmed.length > 4000) {
        setError('Message exceeds 4,000 characters. Please shorten it.');
        return;
      }

      setError(null);
      if (options?.isReplyRound) {
        setIsSubmittingReply(true);
      } else {
        setIsAnalyzing(true);
        setSelectedHighlight(null);
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const minStagedDelay = options?.isReplyRound || prefersReduced ? 0 : 2100;
      const startTime = Date.now();

      try {
        const parsed = await fetchAnalysisWithRetry(trimmed);

        const elapsed = Date.now() - startTime;
        if (elapsed < minStagedDelay) {
          await new Promise((r) => setTimeout(r, minStagedDelay - elapsed));
        }

        const prevLevel = result?.readiness.level;
        setResult(parsed);
        setShowEmptyWorkspace(false);
        setActiveXrayTerm(parsed.xray[0]?.term ?? null);
        setSelectedHighlight(null);

        if (options?.isReplyRound) {
          setRoundHistory((prev) => [
            ...prev,
            {
              round: prev.length + 1,
              label: `Round ${prev.length + 1}`,
              score: parsed.readiness.score,
              confirmedCount: parsed.readiness.confirmedCount,
              totalCount: parsed.readiness.totalCount,
            },
          ]);
          fireConfettiIfReady(parsed, prevLevel);
          showToast(`Updated brief: Readiness is now ${parsed.readiness.score}%`);
        } else {
          setRoundHistory([
            {
              round: 1,
              label: 'Round 1',
              score: parsed.readiness.score,
              confirmedCount: parsed.readiness.confirmedCount,
              totalCount: parsed.readiness.totalCount,
            },
          ]);
          setActiveTab('brief');
          fireConfettiIfReady(parsed);
        }
      } catch (err) {
        const msg =
          err instanceof Error && err.name === 'AbortError'
            ? 'Request timed out after 30 seconds. Please retry.'
            : err instanceof Error
              ? err.message
              : 'Something went wrong while analyzing the message.';
        setError(msg);
      } finally {
        setIsAnalyzing(false);
        setIsSubmittingReply(false);
      }
    },
    [
      fetchAnalysisWithRetry,
      fireConfettiIfReady,
      isAnalyzing,
      isSubmittingReply,
      result?.readiness.level,
      showToast,
    ]
  );

  const handleJudgeDemo = useCallback(() => {
    if (isAnalyzing || isSubmittingReply) return;
    const clothing = SAMPLE_MESSAGES[0];
    setInputMessage(clothing.message);
    setShowEmptyWorkspace(false);
    navigate('/');
    runAnalysis(clothing.message);
  }, [isAnalyzing, isSubmittingReply, navigate, runAnalysis]);

  const handleSelectSampleAndAnalyze = useCallback(
    (sample: SampleMessage) => {
      if (isAnalyzing || isSubmittingReply) return;
      setInputMessage(sample.message);
      setShowEmptyWorkspace(false);
      navigate('/');
      runAnalysis(sample.message);
    },
    [isAnalyzing, isSubmittingReply, navigate, runAnalysis]
  );

  const handleNewBrief = useCallback(() => {
    setResult(null);
    setShowEmptyWorkspace(false);
    setRoundHistory([]);
    setSelectedHighlight(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const matchedSample = useMemo(() => {
    if (!result) return undefined;
    const base = result.message.split('\n\nClient Reply:\n')[0].trim().toLowerCase();
    return SAMPLE_MESSAGES.find((s) => s.message.trim().toLowerCase() === base);
  }, [result]);

  // Live editing handlers
  const updateResultAndRecompute = useCallback(
    (updater: (prev: AnalysisResult) => AnalysisResult) => {
      setResult((prev) => {
        if (!prev) return prev;
        const next = recomputeDerivedResult(updater(prev));
        fireConfettiIfReady(next, prev.readiness.level);
        return next;
      });
    },
    [fireConfettiIfReady]
  );

  const handleEditConfirmed = (id: string, requirement: string) => {
    updateResultAndRecompute((prev) => ({
      ...prev,
      confirmed: prev.confirmed.map((c) => (c.id === id ? { ...c, requirement } : c)),
    }));
    showToast('Confirmed requirement updated');
  };

  const handleEditUnclear = (id: string, requirement: string, clarifyingQuestion: string) => {
    updateResultAndRecompute((prev) => ({
      ...prev,
      unclear: prev.unclear.map((u) =>
        u.id === id
          ? {
              ...u,
              requirement,
              clarifying_question: clarifyingQuestion || u.clarifying_question,
            }
          : u
      ),
    }));
    showToast('Unclear item updated');
  };

  const handleEditMissing = (
    id: string,
    item: string,
    question: string,
    priority: MissingPriority
  ) => {
    updateResultAndRecompute((prev) => ({
      ...prev,
      missing: prev.missing.map((m) =>
        m.id === id
          ? {
              ...m,
              item,
              question: question || m.question,
              priority,
            }
          : m
      ),
    }));
    showToast('Missing requirement updated');
  };

  const handleDeleteItem = (section: 'confirmed' | 'unclear' | 'missing', id: string) => {
    updateResultAndRecompute((prev) => ({
      ...prev,
      confirmed: section === 'confirmed' ? prev.confirmed.filter((x) => x.id !== id) : prev.confirmed,
      unclear: section === 'unclear' ? prev.unclear.filter((x) => x.id !== id) : prev.unclear,
      missing: section === 'missing' ? prev.missing.filter((x) => x.id !== id) : prev.missing,
    }));
    if (selectedHighlight?.id === id) setSelectedHighlight(null);
    showToast('Item removed');
  };

  const handleMoveItem = (
    from: 'confirmed' | 'unclear' | 'missing',
    to: 'confirmed' | 'unclear' | 'missing',
    id: string
  ) => {
    if (from === to) return;
    updateResultAndRecompute((prev) => {
      let title = '';
      let evidence = '';
      let start: number | undefined;
      let end: number | undefined;
      let question = '';

      if (from === 'confirmed') {
        const found = prev.confirmed.find((x) => x.id === id);
        if (!found) return prev;
        title = found.requirement;
        evidence = found.evidence;
        start = found.start;
        end = found.end;
        question = `Please clarify exact scope for "${found.requirement}".`;
      } else if (from === 'unclear') {
        const found = prev.unclear.find((x) => x.id === id);
        if (!found) return prev;
        title = found.requirement;
        evidence = found.evidence;
        start = found.start;
        end = found.end;
        question = found.clarifying_question;
      } else {
        const found = prev.missing.find((x) => x.id === id);
        if (!found) return prev;
        title = found.item;
        evidence = 'Confirmed manually during review';
        question = found.question;
      }

      const nextConfirmed =
        from === 'confirmed' ? prev.confirmed.filter((x) => x.id !== id) : [...prev.confirmed];
      const nextUnclear =
        from === 'unclear' ? prev.unclear.filter((x) => x.id !== id) : [...prev.unclear];
      const nextMissing =
        from === 'missing' ? prev.missing.filter((x) => x.id !== id) : [...prev.missing];

      if (to === 'confirmed') {
        nextConfirmed.push({
          id: `C-${nextConfirmed.length + 1}`,
          requirement: title,
          evidence: evidence || 'Confirmed during manual review',
          category: 'Reviewed',
          start,
          end,
        });
      } else if (to === 'unclear') {
        nextUnclear.push({
          id: `U-${nextUnclear.length + 1}`,
          requirement: title,
          evidence: evidence || title,
          reason: 'Marked for clarification during review.',
          clarifying_question: question || `Can you clarify details for "${title}"?`,
          start,
          end,
        });
      } else {
        nextMissing.push({
          id: `M-${nextMissing.length + 1}`,
          item: title,
          category: 'Scope',
          priority: 'high',
          question: question || `Do you require "${title}", and what are the details?`,
        });
      }

      return {
        ...prev,
        confirmed: nextConfirmed,
        unclear: nextUnclear,
        missing: nextMissing,
      };
    });
    showToast(`Moved item to ${to}`);
  };

  const handleInjectFakeClaim = (claim: { requirement: string; evidence: string; category: string }) => {
    if (!result) return;
    const check = testInjectFakeClaim(result.message, claim);
    updateResultAndRecompute((prev) => ({
      ...prev,
      shield: [check.shieldEntry, ...prev.shield],
      missing: check.missingItem ? [check.missingItem, ...prev.missing] : prev.missing,
      confirmed: check.confirmedItem ? [...prev.confirmed, check.confirmedItem] : prev.confirmed,
    }));
    showToast(
      check.rejected
        ? `Hallucination Shield blocked "${claim.requirement}"`
        : `Claim matched quote in message`
    );
  };

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      const ok = await copyTextReliable(text);
      showToast(ok ? label : 'Copy blocked by browser — please select text manually');
    },
    [showToast]
  );

  const handleExportMarkdown = () => {
    if (!result) return;
    const md = formatBriefAsMarkdown(result);
    const ok = downloadBlobFile(md, 'briefready-project-brief.md', 'text/markdown;charset=utf-8');
    showToast(ok ? 'Downloaded briefready-project-brief.md' : 'Download failed');
  };

  const handleExportText = () => {
    if (!result) return;
    const txt = formatBriefAsText(result);
    const ok = downloadBlobFile(txt, 'briefready-project-brief.txt', 'text/plain;charset=utf-8');
    showToast(ok ? 'Downloaded briefready-project-brief.txt' : 'Download failed');
  };

  const handleExportJson = () => {
    if (!result) return;
    const json = JSON.stringify(result, null, 2);
    const ok = downloadBlobFile(json, 'briefready-analysis.json', 'application/json;charset=utf-8');
    showToast(ok ? 'Downloaded briefready-analysis.json' : 'Download failed');
  };

  const handleShareBrief = async () => {
    const shareUrl = window.location.href;
    const summaryText = result
      ? `BriefReady audit (${result.readiness.score}% ready): ${result.projectSummary}`
      : 'BriefReady — Ask before you assume. Verify client briefs before you quote.';
    const outcome = await shareBriefSafe({
      title: 'BriefReady Project Brief',
      text: summaryText,
      url: shareUrl,
    });
    if (outcome === 'shared') {
      showToast('Shared brief');
    } else if (outcome === 'copied') {
      showToast('Copied link to clipboard');
    } else if (outcome === 'failed') {
      showToast('Unable to share automatically — copy the URL below:', {
        copyValue: shareUrl,
        copyLabel: 'Copy link',
      });
    }
  };

  const handleOpenExternal = useCallback(
    (url: string, label: string) => {
      const { opened } = openExternalSafe(url);
      if (!opened) {
        showToast(`Browser blocked opening ${label}. Copy the link below:`, {
          copyValue: url,
          copyLabel: 'Copy link',
        });
      }
    },
    [showToast]
  );

  const handleSelectVagueTerm = (term: string) => {
    setActiveXrayTerm(term);
    setActiveTab('xray');
    document.getElementById('output-tabs-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleSelectQuote = (item: { id: string; start?: number; end?: number; label: string }) => {
    if (selectedHighlight?.id === item.id) {
      setSelectedHighlight(null);
      return;
    }
    if (typeof item.start === 'number' && typeof item.end === 'number' && item.start >= 0) {
      setSelectedHighlight({
        id: item.id,
        start: item.start,
        end: item.end,
        label: item.label,
      });
    } else {
      showToast('Manually edited item has no span offset in original message');
    }
  };

  const showWorkspace = Boolean(result) || showEmptyWorkspace;

  const analyzerView = isAnalyzing ? (
    <StagedLoader active={isAnalyzing} />
  ) : !showWorkspace ? (
    <LandingHero
      message={inputMessage}
      onChangeMessage={(val) => {
        setInputMessage(val);
        if (error) setError(null);
      }}
      onAnalyze={(override) => runAnalysis(override ?? inputMessage)}
      onJudgeDemo={handleJudgeDemo}
      onOpenWorkspace={() => {
        setShowEmptyWorkspace(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      isLoading={isAnalyzing}
      error={error}
      theme={theme}
      onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
    />
  ) : (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Workspace utility bar */}
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#0B2A5B]/20 bg-white px-4 py-3 shadow-xs dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
          <span className="font-semibold text-[#0B2A5B] dark:text-white">
            BriefReady Workspace
          </span>
          {result && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Round {roundHistory.length || 1}</span>
            </>
          )}
          {result?.mode === 'mock' && (
            <>
              <span aria-hidden="true">·</span>
              <span
                title="Live Gemini analysis was unavailable for this request, so built-in demo data is shown."
                className="inline-flex items-center rounded border border-[#F5A623] bg-[#F5A623]/15 px-2 py-0.5 text-[11px] font-semibold text-[#9A5B00] dark:border-[#F5A623]/60 dark:bg-[#F5A623]/15 dark:text-[#FBBF24]"
              >
                Demo data
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>
            {result
              ? 'Results must be reviewed. Everything is editable.'
              : 'Empty workspace — inspect any tab or load an example.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ThemeToggle
            theme={theme}
            onToggle={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          />
          <button
            type="button"
            onClick={handleNewBrief}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#8FA3BF]/60 bg-[#FAFAF7] px-3 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{result ? 'Analyze another message' : 'Back to message input'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="no-print mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-3 text-xs text-[#B91C1C] dark:border-[#EF4444]/50 dark:bg-[#EF4444]/15 dark:text-red-200"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-[#EF4444]" />
            <span>{error}</span>
          </div>
          {result && (
            <button
              type="button"
              disabled={isAnalyzing || isSubmittingReply}
              onClick={() => runAnalysis(result.message)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#EF4444] px-3 py-1 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Two-column workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* LEFT sticky column */}
        <div className="lg:col-span-5 lg:sticky lg:top-20">
          <MessageEvidenceViewer
            message={result?.message ?? null}
            vagueFlags={result?.vagueFlags ?? []}
            selectedHighlight={selectedHighlight}
            onSelectVagueTerm={handleSelectVagueTerm}
            onClearHighlight={() => setSelectedHighlight(null)}
            onCopyMessage={(msg) => handleCopyText(msg, 'Copied client message')}
            onLoadExample={handleJudgeDemo}
            roundHistory={roundHistory}
          />
        </div>

        {/* RIGHT column */}
        <div className="space-y-6 lg:col-span-7">
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ReadinessCard readiness={result?.readiness ?? null} onLoadExample={handleJudgeDemo} />
            </div>
            <div className="xl:col-span-5">
              <ReworkRiskMeter risk={result?.risk ?? null} onLoadExample={handleJudgeDemo} />
            </div>
          </div>

          {/* Output & signature features tabs */}
          <OutputTabsPanel
            result={result}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            activeXrayTerm={activeXrayTerm}
            onSelectXrayTerm={(term) => {
              setActiveXrayTerm(term);
              setActiveTab('xray');
            }}
            onInjectFakeClaim={handleInjectFakeClaim}
            onCopyText={handleCopyText}
            onExportMarkdown={handleExportMarkdown}
            onExportText={handleExportText}
            onExportJson={handleExportJson}
            onShareBrief={handleShareBrief}
            onPrintPdf={() => window.print()}
            onOpenExternal={handleOpenExternal}
            onLoadExample={handleJudgeDemo}
            suggestedReply={matchedSample?.suggestedReply}
            roundHistory={roundHistory}
            isSubmittingReply={isSubmittingReply}
            onSubmitReply={(replyText) => {
              if (!result) return;
              const combined = `${result.message}\n\nClient Reply:\n${replyText}`;
              runAnalysis(combined, { isReplyRound: true });
            }}
          />

          {/* Editable Confirmed / Unclear / Missing breakdown */}
          {result && (
            <RequirementsSections
              confirmed={result.confirmed}
              unclear={result.unclear}
              missing={result.missing}
              selectedHighlight={selectedHighlight}
              onSelectQuote={handleSelectQuote}
              onEditConfirmed={handleEditConfirmed}
              onEditUnclear={handleEditUnclear}
              onEditMissing={handleEditMissing}
              onDeleteItem={handleDeleteItem}
              onMoveItem={handleMoveItem}
            />
          )}
        </div>
      </div>
    </main>
  );

  return (
    <div className="paper-grain flex min-h-screen flex-col text-[#0B2A5B] dark:text-slate-100">
      <ScrollToTop />
      <Navbar onStartDemo={handleJudgeDemo} isLoading={isAnalyzing || isSubmittingReply} />

      <div className="flex-1">
        <Routes>
          <Route path="/" element={analyzerView} />
          <Route
            path="/how-it-works"
            element={
              <HowItWorksPage
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onJudgeDemo={handleJudgeDemo}
              />
            }
          />
          <Route
            path="/sample-briefs"
            element={
              <SampleBriefsPage
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onSelectAndAnalyze={handleSelectSampleAndAnalyze}
                onJudgeDemo={handleJudgeDemo}
              />
            }
          />
          <Route
            path="/accuracy"
            element={
              <AccuracyPage
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onSelectAndAnalyze={handleSelectSampleAndAnalyze}
                onJudgeDemo={handleJudgeDemo}
              />
            }
          />
          <Route
            path="/about"
            element={
              <AccuracyPage
                theme={theme}
                onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                onSelectAndAnalyze={handleSelectSampleAndAnalyze}
                onJudgeDemo={handleJudgeDemo}
              />
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </div>

      <Footer />

      {/* Toast notification with optional Copy link fallback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-4 z-50 flex max-w-sm flex-wrap items-center gap-2 rounded-[10px] border border-[#0B2A5B]/20 bg-[#0B2A5B] px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:border-[#07A99C]/40 dark:bg-[#07A99C] dark:text-[#0B2A5B]"
        >
          <Check className="h-3.5 w-3.5 shrink-0 text-[#07A99C] dark:text-[#0B2A5B]" />
          <span className="flex-1">{toast.message}</span>
          {toast.copyValue && (
            <button
              type="button"
              onClick={async () => {
                const ok = await copyTextReliable(toast.copyValue!);
                setToast({ message: ok ? 'Copied link to clipboard' : 'Copy failed' });
              }}
              className="inline-flex items-center gap-1 rounded bg-[#07A99C] px-2.5 py-1 text-[11px] font-bold text-[#0B2A5B] hover:bg-[#06968A] dark:bg-[#0B2A5B] dark:text-white"
            >
              <Copy className="h-3 w-3" />
              <span>{toast.copyLabel || 'Copy link'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-0.5 text-slate-300 hover:text-white dark:text-[#0B2A5B]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
