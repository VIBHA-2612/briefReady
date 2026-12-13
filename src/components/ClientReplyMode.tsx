import React, { useMemo, useState } from 'react';
import { Copy, Mail, MessageCircle, Play, Send, Sparkles } from 'lucide-react';
import { buildMailtoUrl, buildWhatsAppUrl } from '../lib/browserActions';
import type { QuestionItem, RoundHistoryEntry } from '../lib/types';

interface ClientReplyModeProps {
  questions: QuestionItem[];
  hasResult?: boolean;
  suggestedReply?: string;
  roundHistory: RoundHistoryEntry[];
  isSubmittingReply: boolean;
  onCopyMessage: (text: string) => void;
  onOpenExternal: (url: string, label: string, fallbackCopyText?: string) => void;
  onSubmitReply: (replyText: string) => void;
  onLoadExample?: () => void;
}

export const ClientReplyMode: React.FC<ClientReplyModeProps> = ({
  questions,
  hasResult = true,
  suggestedReply,
  roundHistory,
  isSubmittingReply,
  onCopyMessage,
  onOpenExternal,
  onSubmitReply,
  onLoadExample,
}) => {
  const [replyText, setReplyText] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [recipientEmail, setRecipientEmail] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);

  const clientOutreachMessage = useMemo(() => {
    const topQuestions = questions.slice(0, 6);
    if (topQuestions.length === 0) {
      return 'Hi! Thanks for sharing the project details. Everything looks clear—we are ready to finalize the scope and kick off.';
    }
    const numbered = topQuestions.map((q, i) => `${i + 1}. ${q.question}`).join('\n');
    return `Hi! Thanks for reaching out about your project.\n\nTo give you an accurate quote and timeline without making assumptions, could you clarify a few quick points?\n\n${numbered}\n\nOnce you reply, I will put together a confirmed scope and timeline for you.`;
  }, [questions]);

  const whatsapp = useMemo(
    () => buildWhatsAppUrl(clientOutreachMessage, whatsappPhone),
    [clientOutreachMessage, whatsappPhone]
  );

  const mailto = useMemo(
    () =>
      buildMailtoUrl(
        'Quick questions to finalize your project brief',
        clientOutreachMessage,
        recipientEmail
      ),
    [clientOutreachMessage, recipientEmail]
  );

  if (!hasResult) {
    return (
      <div className="rounded-[10px] border border-[#8FA3BF]/45 bg-[#FAFAF7] p-6 text-center dark:border-slate-800 dark:bg-slate-950/60">
        <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
          Client Reply Mode
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[#0B2A5B]/75 dark:text-slate-300">
          Analyze a client message first to generate a polite outreach message for WhatsApp or Email, then paste the client&apos;s reply to re-score readiness.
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

  const handleApplyReply = () => {
    if (isSubmittingReply) return;
    const trimmed = replyText.trim();
    if (trimmed.length < 5) {
      setReplyError('Please enter at least 5 characters from the client reply.');
      return;
    }
    if (trimmed.length > 2500) {
      setReplyError('Reply is too long (max 2,500 characters). Please shorten it.');
      return;
    }
    setReplyError(null);
    onSubmitReply(trimmed);
  };

  return (
    <div className="space-y-6">
      {/* Part 1: Send to client */}
      <section className="rounded-[10px] border border-[#0B2A5B]/20 bg-white p-5 dark:border-[#8FA3BF]/25 dark:bg-[#0B2044]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
              Send to client
            </h3>
            <p className="mt-0.5 text-xs text-[#0B2A5B]/70 dark:text-slate-400">
              Polite, prioritized outreach message ready for WhatsApp or email.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onCopyMessage(clientOutreachMessage)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] border border-[#8FA3BF]/60 bg-white px-3 py-1.5 text-xs font-medium text-[#0B2A5B] hover:bg-[#FAFAF7] focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              disabled={!whatsapp.phoneValid}
              onClick={() => onOpenExternal(whatsapp.url, 'WhatsApp', clientOutreachMessage)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Send to WhatsApp</span>
            </button>
            <button
              type="button"
              disabled={!mailto.emailValid}
              onClick={() => onOpenExternal(mailto.url, 'Email draft', clientOutreachMessage)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#0B2A5B] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#103878] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#07A99C]"
            >
              <Mail className="h-3.5 w-3.5" />
              <span>Send by Email</span>
            </button>
          </div>
        </div>

        {/* Optional recipient fields with validation */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wa-phone-input" className="block text-[11px] font-semibold text-[#0B2A5B] dark:text-slate-200">
              Client WhatsApp number (optional)
            </label>
            <input
              id="wa-phone-input"
              type="tel"
              value={whatsappPhone}
              onChange={(e) => setWhatsappPhone(e.target.value)}
              placeholder="+1 555 234 5678"
              aria-invalid={!whatsapp.phoneValid}
              className="mt-1 w-full rounded-[8px] border border-[#8FA3BF]/60 bg-[#FAFAF7] px-3 py-1.5 font-mono text-xs text-[#0B2A5B] placeholder:text-[#8FA3BF] focus:border-[#07A99C] focus:outline-none focus:ring-2 focus:ring-[#07A99C]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {whatsapp.phoneError && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-red-300">
                {whatsapp.phoneError}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email-to-input" className="block text-[11px] font-semibold text-[#0B2A5B] dark:text-slate-200">
              Recipient email &ldquo;To&rdquo; (optional)
            </label>
            <input
              id="email-to-input"
              type="email"
              value={recipientEmail}
              onChange={(e) => setRecipientEmail(e.target.value)}
              placeholder="client@company.com"
              aria-invalid={!mailto.emailValid}
              className="mt-1 w-full rounded-[8px] border border-[#8FA3BF]/60 bg-[#FAFAF7] px-3 py-1.5 text-xs text-[#0B2A5B] placeholder:text-[#8FA3BF] focus:border-[#07A99C] focus:outline-none focus:ring-2 focus:ring-[#07A99C]/30 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            {mailto.emailError && (
              <p role="alert" className="mt-1 text-[11px] font-medium text-[#B91C1C] dark:text-red-300">
                {mailto.emailError}
              </p>
            )}
          </div>
        </div>

        {whatsapp.truncated && (
          <p className="mt-2 text-[11px] text-[#9A5B00] dark:text-[#FBBF24]">
            Note: WhatsApp links are gracefully trimmed under ~1,500 characters. Use Copy for the full text.
          </p>
        )}

        <pre className="notepad-lines font-mono mt-3.5 whitespace-pre-wrap rounded-[8px] border border-[#8FA3BF]/45 p-4 text-xs leading-[28px] text-[#0B2A5B] dark:border-slate-700 dark:text-slate-200">
          {clientOutreachMessage}
        </pre>
      </section>

      {/* Part 2: Paste client reply */}
      <section className="rounded-[10px] border border-[#07A99C]/50 bg-[#07A99C]/8 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B2A5B] dark:text-white">
              Paste client reply
            </h3>
            <p className="mt-0.5 text-xs text-[#0B2A5B]/75 dark:text-slate-300">
              Re-runs the Evidence Validator across the original message plus the client&apos;s reply. Reaching 75%+ with no high blockers unlocks Ready status.
            </p>
          </div>
          {suggestedReply && (
            <button
              type="button"
              disabled={isSubmittingReply}
              onClick={() => {
                setReplyText(suggestedReply);
                setReplyError(null);
              }}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#07A99C] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2A5B] hover:bg-[#FAFAF7] disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-[#07A99C] dark:bg-slate-900 dark:text-slate-100"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#07A99C]" />
              <span>Fill sample reply</span>
            </button>
          )}
        </div>

        <textarea
          rows={4}
          value={replyText}
          onChange={(e) => {
            setReplyText(e.target.value);
            if (replyError) setReplyError(null);
          }}
          aria-label="Client reply message"
          placeholder='Paste what the client replied — e.g. "We need 4 pages (Home, Shop, About, Contact). No online payments yet—just a product catalog for 25 items. Budget is $1,200, launch May 15."'
          className="notepad-lines font-mono mt-3 w-full rounded-[8px] border border-[#8FA3BF]/60 px-3.5 py-2.5 text-xs leading-[28px] text-[#0B2A5B] placeholder:text-[#8FA3BF] focus:border-[#07A99C] focus:outline-none focus:ring-2 focus:ring-[#07A99C]/30 dark:border-slate-700 dark:text-white"
        />

        {replyError && (
          <p role="alert" className="mt-2 text-xs font-medium text-[#B91C1C] dark:text-red-300">
            {replyError}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          {roundHistory.length > 0 && (
            <p className="font-mono text-xs tabular-nums text-[#0B2A5B]/75 dark:text-slate-300">
              History: {roundHistory.map((r) => `Round ${r.round}: ${r.score}%`).join(' → ')}
            </p>
          )}
          <button
            type="button"
            disabled={isSubmittingReply}
            onClick={handleApplyReply}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-[8px] bg-[#07A99C] px-4 py-2 text-xs font-bold text-[#0B2A5B] transition-colors hover:bg-[#06968A] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2A5B]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>{isSubmittingReply ? 'Re-verifying brief...' : 'Apply reply & re-analyze'}</span>
          </button>
        </div>
      </section>
    </div>
  );
};
