import { describe, expect, it } from 'vitest';
import {
  assembleAnalysisResult,
  computeReadinessScore,
  computeReworkRisk,
  generateBrief,
  generateChecklist,
  generateQuestions,
} from '../generators';
import { detectVagueTerms } from '../lexicon';
import { buildMockAIExtraction, SAMPLE_MESSAGES } from '../samples';
import type { AIExtractionPayload, ConfirmedItem, MissingItem, UnclearItem } from '../types';
import { matchEvidenceInMessage, validateAnalysisOutput } from '../validator';

const CLOTHING_MSG =
  'I want a modern website for my clothing business. It should show my products and look attractive. I will send you the logo. I need it done ASAP as my budget is not very high.';

describe('Rule Engine Lexicon (detectVagueTerms)', () => {
  it('detects and categorizes vague terms with exact offsets', () => {
    const flags = detectVagueTerms(CLOTHING_MSG);
    const terms = flags.map((f) => ({ term: f.term, category: f.category }));

    expect(terms).toEqual([
      { term: 'modern', category: 'design' },
      { term: 'attractive', category: 'design' },
      { term: 'ASAP', category: 'time' },
      { term: 'not very high', category: 'budget' },
    ]);

    for (const flag of flags) {
      expect(CLOTHING_MSG.slice(flag.start, flag.end)).toBe(flag.term);
    }
  });

  it('detects usability, performance, and quantity terms without overlap', () => {
    const msg = 'Need a fast, user-friendly app with a lot of pages soon.';
    const flags = detectVagueTerms(msg);
    expect(flags.map((f) => `${f.category}:${f.term}`)).toEqual([
      'performance:fast',
      'usability:user-friendly',
      'quantity:a lot of',
      'time:soon',
    ]);
  });
});

describe('Evidence Validator', () => {
  it('matches exact, case/whitespace-normalized, and fuzzy >= 0.9 quotes with original offsets', () => {
    const msg = 'Please   build a\nwebsite for   my clothing business.   I will send you the logo.';

    const exact = matchEvidenceInMessage(msg, 'I will send you the logo');
    expect(exact.matched).toBe(true);
    expect(exact.method).toBe('exact');
    expect(msg.slice(exact.start, exact.end)).toBe('I will send you the logo');

    const normalized = matchEvidenceInMessage(msg, 'WEBSITE FOR MY CLOTHING BUSINESS');
    expect(normalized.matched).toBe(true);
    expect(normalized.method).toBe('normalized');
    expect(msg.slice(normalized.start, normalized.end)).toBe('website for   my clothing business');

    // Fuzzy >= 0.9 (1 character typo in a 24-char quote -> similarity > 0.95)
    const fuzzy = matchEvidenceInMessage(msg, 'I will send you the logoo');
    expect(fuzzy.matched).toBe(true);
    expect(fuzzy.method).toBe('fuzzy');
    expect(fuzzy.similarity).toBeGreaterThanOrEqual(0.9);
  });

  it('REQUIRED: rejects "Online payments" with "customers can pay online" and accepts "I will send you the logo" with exact offsets', () => {
    const aiRaw: AIExtractionPayload = {
      project_summary: 'Clothing business site',
      confirmed: [
        {
          id: 'C-1',
          requirement: 'Online payments',
          evidence: 'customers can pay online',
          category: 'Functionality',
        },
        {
          id: 'C-2',
          requirement: 'Client provides logo',
          evidence: 'I will send you the logo',
          category: 'Content Responsibility',
        },
      ],
      unclear: [],
      missing: [],
      deliverables: [],
      xray: [],
    };

    const flags = detectVagueTerms(CLOTHING_MSG);
    const result = validateAnalysisOutput(CLOTHING_MSG, aiRaw, flags);

    // Online payments must be REJECTED and moved to Missing
    expect(result.confirmed.some((c) => c.requirement === 'Online payments')).toBe(false);
    expect(result.missing.some((m) => m.item === 'Online payments')).toBe(true);
    expect(
      result.shield.some((s) => s.action === 'rejected' && s.item === 'Online payments')
    ).toBe(true);

    // "I will send you the logo" must be ACCEPTED with exact offsets
    const logoItem = result.confirmed.find((c) => c.requirement === 'Client provides logo');
    expect(logoItem).toBeDefined();
    expect(logoItem!.start).toBe(CLOTHING_MSG.indexOf('I will send you the logo'));
    expect(logoItem!.end).toBe(
      CLOTHING_MSG.indexOf('I will send you the logo') + 'I will send you the logo'.length
    );
    expect(CLOTHING_MSG.slice(logoItem!.start!, logoItem!.end!)).toBe('I will send you the logo');
  });

  it('downgrades Confirmed item containing a vague term to Unclear and auto-creates missed vague terms', () => {
    const aiRaw: AIExtractionPayload = {
      project_summary: 'Clothing site',
      confirmed: [
        {
          id: 'C-1',
          requirement: 'Modern website design',
          evidence: 'modern website',
          category: 'Design',
        },
      ],
      unclear: [
        {
          id: 'U-FAKE',
          requirement: 'Unknown unclear item',
          evidence: 'nonexistent quote in text',
          reason: 'Not stated',
          clarifying_question: 'Is this needed?',
        },
      ],
      missing: [],
      deliverables: [],
      xray: [],
    };

    const flags = detectVagueTerms(CLOTHING_MSG);
    const result = validateAnalysisOutput(CLOTHING_MSG, aiRaw, flags);

    expect(result.confirmed).toHaveLength(0);
    expect(result.shield.some((s) => s.action === 'downgraded')).toBe(true);
    expect(result.missing.some((m) => m.item === 'Unknown unclear item')).toBe(true);
    // All lexicon vague flags not covered by AI should be auto-created in unclear
    expect(result.unclear.length).toBeGreaterThanOrEqual(4);
  });
});

describe('Readiness Score, Risk Formula, and Clothing Benchmark', () => {
  it('produces exact expected clothing benchmark: 3 Confirmed, 5 Unclear, 8 Missing, 19% readiness, Not ready', () => {
    const flags = detectVagueTerms(CLOTHING_MSG);
    const aiRaw = buildMockAIExtraction(CLOTHING_MSG);
    const validated = validateAnalysisOutput(CLOTHING_MSG, aiRaw, flags);
    const full = assembleAnalysisResult({
      message: CLOTHING_MSG,
      projectSummary: aiRaw.project_summary,
      vagueFlags: flags,
      confirmed: validated.confirmed,
      unclear: validated.unclear,
      missing: validated.missing,
      shield: validated.shield,
      aiXray: aiRaw.xray,
      aiDeliverables: aiRaw.deliverables,
      mode: 'mock',
    });

    expect(full.confirmed).toHaveLength(3);
    expect(full.unclear).toHaveLength(5);
    expect(full.missing).toHaveLength(8);
    expect(full.readiness.score).toBe(19);
    expect(full.readiness.level).toBe('not_ready');
    expect(full.readiness.verdict).toBe('Not ready to start. Clarify high-priority items first.');
    expect(full.shield.length).toBeGreaterThanOrEqual(1);
  });

  it('enforces Readiness thresholds: not_ready when high missing exists even at 80%', () => {
    const confirmed: ConfirmedItem[] = Array.from({ length: 8 }, (_, i) => ({
      id: `C-${i}`,
      requirement: `Req ${i}`,
      evidence: 'quote',
      category: 'Scope',
    }));
    const missingHigh: MissingItem[] = [
      {
        id: 'M-1',
        item: 'Budget',
        category: 'Budget',
        priority: 'high',
        question: 'What is your budget?',
      },
    ];
    const rHigh = computeReadinessScore(confirmed, [], missingHigh);
    expect(rHigh.score).toBe(89);
    expect(rHigh.level).toBe('not_ready');

    const missingLow: MissingItem[] = [
      {
        id: 'M-1',
        item: 'Revisions',
        category: 'Approval',
        priority: 'low',
        question: 'How many revisions?',
      },
    ];
    const rReady = computeReadinessScore(confirmed, [], missingLow);
    expect(rReady.score).toBe(89);
    expect(rReady.level).toBe('ready');
    expect(rReady.verdict).toBe('Ready to start, with minor clarifications.');
  });

  it('calculates Rework Risk deterministically from formula', () => {
    const unclear: UnclearItem[] = [
      {
        id: 'U-1',
        requirement: 'Modern look',
        evidence: 'modern',
        reason: 'Vague',
        clarifying_question: 'Share references?',
      },
    ];
    const missing: MissingItem[] = [
      { id: 'M-1', item: 'Budget', category: 'Budget', priority: 'high', question: 'Budget?' },
      { id: 'M-2', item: 'Hosting', category: 'Hosting', priority: 'medium', question: 'Hosting?' },
      { id: 'M-3', item: 'Revisions', category: 'Approval', priority: 'low', question: 'Revisions?' },
    ];
    // 3*1 + 2*1 + 1*1 + 0.5*1 = 6.5 pts -> Medium, 13..26 hrs
    const risk = computeReworkRisk(unclear, missing);
    expect(risk.points).toBe(6.5);
    expect(risk.level).toBe('Medium');
    expect(risk.minHours).toBe(13);
    expect(risk.maxHours).toBe(26);
  });
});

describe('Generators & Sample Integrity', () => {
  it('generates brief, checklist, and prioritized de-duplicated questions (max 10)', () => {
    const confirmed: ConfirmedItem[] = [
      { id: 'C-1', requirement: 'Logo provided', evidence: 'I will send logo', category: 'Content' },
    ];
    const unclear: UnclearItem[] = [
      {
        id: 'U-1',
        requirement: 'Modern style',
        evidence: 'modern',
        reason: 'Subjective',
        clarifying_question: 'What references do you like?',
      },
    ];
    const missing: MissingItem[] = [
      { id: 'M-1', item: 'Revisions', category: 'Approval', priority: 'low', question: 'How many revisions?' },
      { id: 'M-2', item: 'Budget', category: 'Budget', priority: 'high', question: 'What is your budget?' },
      // Duplicate question text to test deduplication
      { id: 'M-3', item: 'Budget cap', category: 'Budget', priority: 'high', question: 'What is your budget?' },
    ];

    const brief = generateBrief('Summary', confirmed, unclear, missing);
    expect(brief.confirmedFacts).toHaveLength(1);
    expect(brief.toBeConfirmed).toHaveLength(4);

    const checklist = generateChecklist(confirmed, unclear, missing);
    expect(checklist.confirmed).toHaveLength(1);
    expect(checklist.toBeConfirmed).toHaveLength(4);

    const questions = generateQuestions(unclear, missing, 10);
    expect(questions[0].priority).toBe('high');
    expect(questions).toHaveLength(3); // deduplicated from 4 down to 3
  });

  it('ensures all 9 sample messages validate with 100% quote coverage for Confirmed items', () => {
    expect(SAMPLE_MESSAGES.length).toBeGreaterThanOrEqual(8);
    for (const sample of SAMPLE_MESSAGES) {
      const flags = detectVagueTerms(sample.message);
      const aiRaw = buildMockAIExtraction(sample.message);
      const validated = validateAnalysisOutput(sample.message, aiRaw, flags);
      for (const c of validated.confirmed) {
        expect(typeof c.start).toBe('number');
        expect(typeof c.end).toBe('number');
        expect(c.start!).toBeGreaterThanOrEqual(0);
        expect(sample.message.slice(c.start!, c.end!)).toBe(c.evidence);
      }
    }
  });

  it('never invents Confirmed items for gibberish or non-English fallback inputs', () => {
    const gibberish = 'asdfghjkl qwertyuiop zxcvbnm 1234567890 !!!';
    const gAi = buildMockAIExtraction(gibberish);
    const gVal = validateAnalysisOutput(gibberish, gAi, detectVagueTerms(gibberish));
    expect(gVal.confirmed).toHaveLength(0);

    const spanish = 'Hola, quiero una página web moderna para mi tienda de ropa pronto.';
    const sAi = buildMockAIExtraction(spanish);
    const sVal = validateAnalysisOutput(spanish, sAi, detectVagueTerms(spanish));
    expect(sVal.confirmed).toHaveLength(0);
  });
});

import { buildMailtoUrl, buildWhatsAppUrl } from '../browserActions';
import { formatBriefAsText, recomputeDerivedResult } from '../generators';

describe('Browser Actions & Live State Recompute', () => {
  it('builds valid WhatsApp URLs with digit extraction and ~1500-char graceful truncation', () => {
    const longMsg = 'Question line with details about website scope. '.repeat(45);
    const wa = buildWhatsAppUrl(longMsg, '+1 (555) 234-5678');
    expect(wa.phoneValid).toBe(true);
    expect(wa.truncated).toBe(true);
    expect(wa.url.startsWith('https://wa.me/15552345678?text=')).toBe(true);
    expect(decodeURIComponent(wa.url.split('?text=')[1]).length).toBeLessThanOrEqual(1500);

    const badPhone = buildWhatsAppUrl('Hello', 'abc');
    expect(badPhone.phoneValid).toBe(false);
    expect(badPhone.phoneError).toBeTruthy();
  });

  it('builds mailto URLs with %0D%0A line breaks and optional To validation', () => {
    const mail = buildMailtoUrl('Subject', 'Line 1\nLine 2', 'client@example.com');
    expect(mail.emailValid).toBe(true);
    expect(mail.url).toContain('mailto:client%40example.com?');
    expect(mail.url).toContain('Line%201%0D%0ALine%202');

    const badMail = buildMailtoUrl('Subject', 'Body', 'not-an-email');
    expect(badMail.emailValid).toBe(false);
  });

  it('recomputes score, risk, brief, checklist, questions, and plain-text export on edits', () => {
    const flags = detectVagueTerms(CLOTHING_MSG);
    const aiRaw = buildMockAIExtraction(CLOTHING_MSG);
    const validated = validateAnalysisOutput(CLOTHING_MSG, aiRaw, flags);
    const initial = assembleAnalysisResult({
      message: CLOTHING_MSG,
      projectSummary: aiRaw.project_summary,
      vagueFlags: flags,
      confirmed: validated.confirmed,
      unclear: validated.unclear,
      missing: validated.missing,
      shield: validated.shield,
      aiXray: aiRaw.xray,
      aiDeliverables: aiRaw.deliverables,
      mode: 'mock',
    });

    const edited = recomputeDerivedResult({
      ...initial,
      confirmed: [...initial.confirmed, { id: 'C-EXTRA', requirement: 'Budget $1,200', evidence: 'Manual', category: 'Budget' }],
      missing: initial.missing.slice(1),
    });

    expect(edited.readiness.confirmedCount).toBe(initial.readiness.confirmedCount + 1);
    expect(edited.brief.confirmedFacts.length).toBe(edited.confirmed.length);
    expect(edited.checklist.confirmed.length).toBe(edited.confirmed.length);
    expect(formatBriefAsText(edited)).toContain('Budget $1,200');
  });
});
