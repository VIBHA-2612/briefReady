import { findVagueTermInText, getDefaultClarifyingQuestion } from './lexicon';
import type {
  AIExtractionPayload,
  ConfirmedItem,
  MissingItem,
  ShieldLogEntry,
  UnclearItem,
  VagueFlag,
} from './types';

export interface EvidenceMatch {
  matched: boolean;
  start: number;
  end: number;
  exactText: string;
  method: 'exact' | 'normalized' | 'fuzzy' | 'none';
  similarity: number;
}

interface NormalizedMapping {
  normalized: string;
  origIndices: number[];
}

function buildNormalizedMapping(input: string): NormalizedMapping {
  let normalized = '';
  const origIndices: number[] = [];
  let inWhitespace = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      if (normalized.length > 0 && !inWhitespace) {
        normalized += ' ';
        origIndices.push(i);
        inWhitespace = true;
      }
    } else {
      normalized += ch.toLowerCase();
      origIndices.push(i);
      inWhitespace = false;
    }
  }

  if (normalized.endsWith(' ')) {
    normalized = normalized.slice(0, -1);
    origIndices.pop();
  }

  return { normalized, origIndices };
}

function normalizeSimple(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  let prev = new Array<number>(n + 1);
  let curr = new Array<number>(n + 1);

  for (let j = 0; j <= n; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= n; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    const tmp = prev;
    prev = curr;
    curr = tmp;
  }

  return prev[n];
}

export function stringSimilarity(a: string, b: string): number {
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = levenshteinDistance(a, b);
  return 1 - dist / maxLen;
}

/**
 * Verifies that `quote` exists in `originalMessage` via:
 * 1) Direct exact or case-insensitive match
 * 2) Whitespace + case normalized substring match
 * 3) Fuzzy window match (similarity >= 0.9)
 * Always returns exact character offsets in `originalMessage`.
 */
export function matchEvidenceInMessage(
  originalMessage: string,
  quote: string,
  fuzzyThreshold = 0.9
): EvidenceMatch {
  const trimmedQuote = quote.trim();
  if (!trimmedQuote || trimmedQuote.length < 2 || !originalMessage) {
    return { matched: false, start: -1, end: -1, exactText: '', method: 'none', similarity: 0 };
  }

  // 1. Direct exact substring
  const exactIdx = originalMessage.indexOf(trimmedQuote);
  if (exactIdx !== -1) {
    return {
      matched: true,
      start: exactIdx,
      end: exactIdx + trimmedQuote.length,
      exactText: originalMessage.slice(exactIdx, exactIdx + trimmedQuote.length),
      method: 'exact',
      similarity: 1,
    };
  }

  // 2. Normalized whitespace + case match mapped back to original offsets
  const { normalized: normMsg, origIndices } = buildNormalizedMapping(originalMessage);
  const normQuote = normalizeSimple(trimmedQuote);
  if (!normQuote) {
    return { matched: false, start: -1, end: -1, exactText: '', method: 'none', similarity: 0 };
  }

  const normIdx = normMsg.indexOf(normQuote);
  if (normIdx !== -1) {
    const start = origIndices[normIdx];
    const end = origIndices[normIdx + normQuote.length - 1] + 1;
    const isExactCase = originalMessage.slice(start, end) === trimmedQuote;
    return {
      matched: true,
      start,
      end,
      exactText: originalMessage.slice(start, end),
      method: isExactCase ? 'exact' : 'normalized',
      similarity: 1,
    };
  }

  // 3. Fuzzy match (>= 0.9) over sliding word/character spans in normMsg
  if (normQuote.length >= 6 && normMsg.length >= normQuote.length * 0.85) {
    const wordTokens: Array<{ text: string; normStart: number; normEnd: number }> = [];
    const tokenRegex = /\S+/g;
    let match: RegExpExecArray | null;
    while ((match = tokenRegex.exec(normMsg)) !== null) {
      wordTokens.push({
        text: match[0],
        normStart: match.index,
        normEnd: match.index + match[0].length,
      });
    }

    const quoteWordCount = normQuote.split(' ').length;
    const minWords = Math.max(1, quoteWordCount - 1);
    const maxWords = Math.min(wordTokens.length, quoteWordCount + 2);

    let bestSim = 0;
    let bestNormStart = -1;
    let bestNormEnd = -1;

    for (let i = 0; i < wordTokens.length; i++) {
      for (let w = minWords; w <= maxWords && i + w <= wordTokens.length; w++) {
        const spanStart = wordTokens[i].normStart;
        const spanEnd = wordTokens[i + w - 1].normEnd;
        const candidate = normMsg.slice(spanStart, spanEnd);
        if (Math.abs(candidate.length - normQuote.length) > Math.ceil(normQuote.length * 0.2)) {
          continue;
        }
        const sim = stringSimilarity(candidate, normQuote);
        if (sim > bestSim) {
          bestSim = sim;
          bestNormStart = spanStart;
          bestNormEnd = spanEnd;
        }
      }
    }

    if (bestSim >= fuzzyThreshold && bestNormStart !== -1 && bestNormEnd > bestNormStart) {
      const start = origIndices[bestNormStart];
      const end = origIndices[bestNormEnd - 1] + 1;
      return {
        matched: true,
        start,
        end,
        exactText: originalMessage.slice(start, end),
        method: 'fuzzy',
        similarity: Number(bestSim.toFixed(3)),
      };
    }
  }

  return { matched: false, start: -1, end: -1, exactText: '', method: 'none', similarity: 0 };
}

export interface ValidationOutput {
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  shield: ShieldLogEntry[];
}

function rangesOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return !(aEnd <= bStart || aStart >= bEnd);
}

/**
 * Pure, deterministic Evidence Validator:
 * - Rejects Confirmed items with no valid quote -> adds Missing item + logs in shield
 * - Downgrades Unclear items with no valid quote -> adds Missing item + logs in shield
 * - Moves Confirmed items whose quote contains a vague term -> Unclear + logs in shield
 * - Auto-creates Unclear items for lexicon vague terms missed by AI
 */
export function validateAnalysisOutput(
  originalMessage: string,
  aiRaw: AIExtractionPayload,
  vagueFlags: VagueFlag[]
): ValidationOutput {
  const confirmed: ConfirmedItem[] = [];
  const unclear: UnclearItem[] = [];
  const missing: MissingItem[] = aiRaw.missing.map((m, idx) => ({
    id: m.id || `M-${idx + 1}`,
    item: m.item,
    category: m.category,
    priority: m.priority,
    question: m.question,
  }));
  const shield: ShieldLogEntry[] = [];

  let nextMissingIdx = missing.length + 1;
  let nextUnclearIdx = aiRaw.unclear.length + 1;

  // 1. Validate Confirmed items
  for (const item of aiRaw.confirmed) {
    const match = matchEvidenceInMessage(originalMessage, item.evidence);

    if (!match.matched) {
      // REJECT: No valid quote in the original message
      shield.push({
        action: 'rejected',
        item: item.requirement,
        claimedEvidence: item.evidence || '(no quote provided)',
        reason: 'Quote not found in the original client message. Moved to Missing to prevent scope assumption.',
        source: 'ai',
      });
      missing.push({
        id: `M-${nextMissingIdx++}`,
        item: item.requirement,
        category: item.category || 'Scope',
        priority: 'high',
        question: `The message did not explicitly specify "${item.requirement}". Do you require this, and if so, what are the exact details?`,
      });
      continue;
    }

    // Check if the matched quote contains a vague word
    const vagueInQuote = findVagueTermInText(match.exactText);
    if (vagueInQuote) {
      shield.push({
        action: 'downgraded',
        item: item.requirement,
        claimedEvidence: match.exactText,
        reason: `Quote contains a vague ${vagueInQuote.category} term ("${vagueInQuote.term}"). Moved from Confirmed to Unclear.`,
        source: 'ai',
      });
      unclear.push({
        id: `U-${nextUnclearIdx++}`,
        requirement: item.requirement,
        evidence: match.exactText,
        reason: `Contains a vague term ("${vagueInQuote.term}")`,
        clarifying_question: getDefaultClarifyingQuestion(vagueInQuote.term, vagueInQuote.category),
        start: match.start,
        end: match.end,
      });
      continue;
    }

    confirmed.push({
      id: item.id,
      requirement: item.requirement,
      evidence: match.exactText,
      category: item.category,
      start: match.start,
      end: match.end,
    });
  }

  // 2. Validate Unclear items
  for (const item of aiRaw.unclear) {
    const match = matchEvidenceInMessage(originalMessage, item.evidence);

    if (!match.matched) {
      shield.push({
        action: 'downgraded',
        item: item.requirement,
        claimedEvidence: item.evidence || '(no quote provided)',
        reason: 'Unclear item lacked a verifiable quote in the client message. Moved to Missing.',
        source: 'ai',
      });
      missing.push({
        id: `M-${nextMissingIdx++}`,
        item: item.requirement,
        category: 'Clarification',
        priority: 'medium',
        question: item.clarifying_question,
      });
      continue;
    }

    unclear.push({
      id: item.id,
      requirement: item.requirement,
      evidence: match.exactText,
      reason: item.reason,
      clarifying_question: item.clarifying_question,
      start: match.start,
      end: match.end,
    });
  }

  // 3. Ensure every lexicon vague term is represented in Unclear
  for (const flag of vagueFlags) {
    const coveredByUnclear = unclear.some((u) => {
      if (typeof u.start === 'number' && typeof u.end === 'number') {
        if (rangesOverlap(u.start, u.end, flag.start, flag.end)) {
          return true;
        }
      }
      return u.evidence.toLowerCase().includes(flag.term.toLowerCase());
    });

    if (!coveredByUnclear) {
      const exactTerm = originalMessage.slice(flag.start, flag.end);
      unclear.push({
        id: `U-${nextUnclearIdx++}`,
        requirement: `Ambiguous ${flag.category} requirement ("${exactTerm}")`,
        evidence: exactTerm,
        reason: `Contains a vague ${flag.category} term ("${exactTerm}") detected by the rule engine.`,
        clarifying_question: getDefaultClarifyingQuestion(exactTerm, flag.category),
        start: flag.start,
        end: flag.end,
      });
    }
  }

  // Normalize sequential IDs cleanly
  const normalizedConfirmed = confirmed.map((item, idx) => ({
    ...item,
    id: item.id || `C-${idx + 1}`,
  }));
  const normalizedUnclear = unclear.map((item, idx) => ({
    ...item,
    id: item.id || `U-${idx + 1}`,
  }));
  const normalizedMissing = missing.map((item, idx) => ({
    ...item,
    id: item.id || `M-${idx + 1}`,
  }));

  return {
    confirmed: normalizedConfirmed,
    unclear: normalizedUnclear,
    missing: normalizedMissing,
    shield,
  };
}

/**
 * Injects a synthetic Confirmed claim and runs it through the exact validator
 * so users can watch the Hallucination Shield block unverified claims live.
 */
export function testInjectFakeClaim(
  originalMessage: string,
  fakeClaim: { requirement: string; evidence: string; category: string }
): {
  rejected: boolean;
  shieldEntry: ShieldLogEntry;
  missingItem?: MissingItem;
  confirmedItem?: ConfirmedItem;
} {
  const match = matchEvidenceInMessage(originalMessage, fakeClaim.evidence);
  if (!match.matched) {
    return {
      rejected: true,
      shieldEntry: {
        action: 'rejected',
        item: fakeClaim.requirement,
        claimedEvidence: fakeClaim.evidence,
        reason: `Blocked hallucination: "${fakeClaim.evidence}" does not appear anywhere in the client's message. Moved to Missing.`,
        source: 'injected_test',
      },
      missingItem: {
        id: `M-SHIELD-${Date.now().toString().slice(-4)}`,
        item: fakeClaim.requirement,
        category: fakeClaim.category,
        priority: 'high',
        question: `Do you need ${fakeClaim.requirement.toLowerCase()}? It was not mentioned in your message.`,
      },
    };
  }

  return {
    rejected: false,
    shieldEntry: {
      action: 'downgraded',
      item: fakeClaim.requirement,
      claimedEvidence: match.exactText,
      reason: 'Claim matched text in message.',
      source: 'injected_test',
    },
    confirmedItem: {
      id: `C-TEST-${Date.now().toString().slice(-4)}`,
      requirement: fakeClaim.requirement,
      evidence: match.exactText,
      category: fakeClaim.category,
      start: match.start,
      end: match.end,
    },
  };
}
