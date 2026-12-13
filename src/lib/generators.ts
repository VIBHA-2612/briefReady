import { getDefaultClarifyingQuestion, getDefaultXrayReadings } from './lexicon';
import type {
  AnalysisResult,
  BriefData,
  ChecklistData,
  ConfirmedItem,
  DeliverableItem,
  MissingItem,
  MissingPriority,
  QuestionItem,
  ReadinessLevel,
  ReadinessSummary,
  RiskLevel,
  RiskSummary,
  ShieldLogEntry,
  UnclearItem,
  VagueFlag,
  XrayEntry,
} from './types';

export function computeReadinessScore(
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[],
  missing: MissingItem[]
): ReadinessSummary {
  const confirmedCount = confirmed.length;
  const unclearCount = unclear.length;
  const missingCount = missing.length;
  const totalCount = confirmedCount + unclearCount + missingCount;

  const score = totalCount === 0 ? 0 : Math.round((confirmedCount / totalCount) * 100);
  const highPriorityMissing = missing.filter((m) => m.priority === 'high');

  let level: ReadinessLevel;
  let verdict: string;

  if (score < 40 || highPriorityMissing.length > 0) {
    level = 'not_ready';
    verdict = 'Not ready to start. Clarify high-priority items first.';
  } else if (score < 75) {
    level = 'almost';
    verdict = 'Almost there. Clarify the remaining items before starting.';
  } else {
    level = 'ready';
    verdict = 'Ready to start, with minor clarifications.';
  }

  return {
    score,
    confirmedCount,
    unclearCount,
    missingCount,
    totalCount,
    level,
    verdict,
    highPriorityMissing,
  };
}

export function computeReworkRisk(
  unclear: UnclearItem[],
  missing: MissingItem[]
): RiskSummary {
  const highMissing = missing.filter((m) => m.priority === 'high').length;
  const mediumMissing = missing.filter((m) => m.priority === 'medium').length;
  const lowMissing = missing.filter((m) => m.priority === 'low').length;
  const unclearCount = unclear.length;

  const points = Number(
    (3 * highMissing + 2 * unclearCount + 1 * mediumMissing + 0.5 * lowMissing).toFixed(1)
  );

  let level: RiskLevel;
  if (points <= 4) {
    level = 'Low';
  } else if (points <= 10) {
    level = 'Medium';
  } else if (points <= 20) {
    level = 'High';
  } else {
    level = 'Critical';
  }

  const minHours = Math.round(points * 2);
  const maxHours = Math.round(points * 4);

  const summary =
    points === 0
      ? 'Estimated 0 rework hours at risk based on validated scope.'
      : `Starting now risks about ${minHours}–${maxHours} hours of rework.`;

  return {
    points,
    level,
    minHours,
    maxHours,
    summary,
    formula: '3 × High Missing + 2 × Unclear + 1 × Medium Missing + 0.5 × Low Missing',
    breakdown: {
      highMissing,
      unclear: unclearCount,
      mediumMissing,
      lowMissing,
    },
  };
}

export function generateBrief(
  projectSummary: string,
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[],
  missing: MissingItem[]
): BriefData {
  return {
    projectSummary,
    confirmedFacts: confirmed.map((c) => ({
      id: c.id,
      category: c.category,
      statement: c.requirement,
      evidence: c.evidence,
    })),
    toBeConfirmed: [
      ...unclear.map((u) => ({
        id: u.id,
        topic: u.requirement,
        type: 'unclear' as const,
        reason: u.reason,
        question: u.clarifying_question,
      })),
      ...missing.map((m) => ({
        id: m.id,
        topic: m.item,
        type: 'missing' as const,
        reason: `Missing (${m.priority} priority · ${m.category})`,
        question: m.question,
      })),
    ],
  };
}

export function generateChecklist(
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[],
  missing: MissingItem[]
): ChecklistData {
  return {
    confirmed: confirmed.map((c) => `${c.requirement} (${c.category})`),
    toBeConfirmed: [
      ...unclear.map((u) => `Clarify: ${u.requirement}`),
      ...missing.map((m) => `Confirm (${m.priority}): ${m.item}`),
    ],
  };
}

export function generateDeliverables(
  confirmed: ConfirmedItem[],
  unclear: UnclearItem[],
  missing: MissingItem[],
  aiDeliverables?: DeliverableItem[]
): DeliverableItem[] {
  const result: DeliverableItem[] = [];
  const seen = new Set<string>();

  for (const c of confirmed) {
    const key = c.requirement.toLowerCase().trim();
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ item: c.requirement, status: 'confirmed' });
    }
  }

  for (const u of unclear) {
    const key = u.requirement.toLowerCase().trim();
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ item: u.requirement, status: 'to_be_confirmed' });
    }
  }

  for (const m of missing) {
    const key = m.item.toLowerCase().trim();
    if (!seen.has(key)) {
      seen.add(key);
      result.push({ item: m.item, status: 'to_be_confirmed' });
    }
  }

  if (aiDeliverables) {
    for (const d of aiDeliverables) {
      const key = d.item.toLowerCase().trim();
      // Never promote an unconfirmed AI deliverable above validated confirmed items
      if (!seen.has(key) && d.status === 'to_be_confirmed') {
        seen.add(key);
        result.push({ item: d.item, status: 'to_be_confirmed' });
      }
    }
  }

  return result;
}

const PRIORITY_WEIGHT: Record<MissingPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function generateQuestions(
  unclear: UnclearItem[],
  missing: MissingItem[],
  maxQuestions = 10
): QuestionItem[] {
  const combined: QuestionItem[] = [];

  for (const m of missing) {
    combined.push({
      id: m.id,
      priority: m.priority,
      category: m.category,
      question: m.question.trim(),
      sourceType: 'missing',
    });
  }

  for (const u of unclear) {
    combined.push({
      id: u.id,
      priority: 'medium',
      category: 'Ambiguity',
      question: u.clarifying_question.trim(),
      sourceType: 'unclear',
    });
  }

  combined.sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]);

  // De-duplicate by normalized text
  const seen = new Set<string>();
  const deduped: QuestionItem[] = [];
  for (const q of combined) {
    const norm = q.question.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    deduped.push(q);
    if (deduped.length >= maxQuestions) break;
  }

  return deduped;
}

export function buildXrayEntries(
  vagueFlags: VagueFlag[],
  aiXray: Array<{ term: string; readings: Array<{ meaning: string; impact: string }> }>,
  unclear: UnclearItem[]
): XrayEntry[] {
  const entries: XrayEntry[] = [];
  const seenTerms = new Set<string>();

  for (const flag of vagueFlags) {
    const key = flag.term.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);

    const matchedAi = aiXray.find(
      (x) =>
        x.term.toLowerCase() === key ||
        x.term.toLowerCase().includes(key) ||
        key.includes(x.term.toLowerCase())
    );

    const matchedUnclear = unclear.find(
      (u) =>
        u.evidence.toLowerCase().includes(key) ||
        u.requirement.toLowerCase().includes(key)
    );

    entries.push({
      term: flag.term,
      category: flag.category,
      readings:
        matchedAi && matchedAi.readings.length === 3
          ? matchedAi.readings
          : getDefaultXrayReadings(flag.term, flag.category),
      clarifying_question:
        matchedUnclear?.clarifying_question ||
        getDefaultClarifyingQuestion(flag.term, flag.category),
    });
  }

  // Also include any AI xray terms not already covered by lexicon
  for (const x of aiXray) {
    const key = x.term.toLowerCase();
    if (seenTerms.has(key)) continue;
    seenTerms.add(key);
    const matchedUnclear = unclear.find((u) => u.evidence.toLowerCase().includes(key));
    entries.push({
      term: x.term,
      readings: x.readings.slice(0, 3),
      clarifying_question:
        matchedUnclear?.clarifying_question ||
        `What specifically do you mean by "${x.term}" for this project?`,
    });
  }

  return entries;
}

export function assembleAnalysisResult(params: {
  message: string;
  projectSummary: string;
  vagueFlags: VagueFlag[];
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  shield: ShieldLogEntry[];
  aiXray?: Array<{ term: string; readings: Array<{ meaning: string; impact: string }> }>;
  aiDeliverables?: DeliverableItem[];
  mode: 'ai' | 'mock';
}): AnalysisResult {
  const readiness = computeReadinessScore(params.confirmed, params.unclear, params.missing);
  const risk = computeReworkRisk(params.unclear, params.missing);
  const brief = generateBrief(
    params.projectSummary,
    params.confirmed,
    params.unclear,
    params.missing
  );
  const checklist = generateChecklist(params.confirmed, params.unclear, params.missing);
  const deliverables = generateDeliverables(
    params.confirmed,
    params.unclear,
    params.missing,
    params.aiDeliverables
  );
  const questions = generateQuestions(params.unclear, params.missing, 10);
  const xray = buildXrayEntries(params.vagueFlags, params.aiXray ?? [], params.unclear);

  return {
    message: params.message,
    projectSummary: params.projectSummary,
    vagueFlags: params.vagueFlags,
    confirmed: params.confirmed,
    unclear: params.unclear,
    missing: params.missing,
    deliverables,
    brief,
    checklist,
    questions,
    readiness,
    risk,
    xray,
    shield: params.shield,
    mode: params.mode,
  };
}

export function recomputeDerivedResult(current: AnalysisResult): AnalysisResult {
  const readiness = computeReadinessScore(current.confirmed, current.unclear, current.missing);
  const risk = computeReworkRisk(current.unclear, current.missing);
  const brief = generateBrief(
    current.projectSummary,
    current.confirmed,
    current.unclear,
    current.missing
  );
  const checklist = generateChecklist(current.confirmed, current.unclear, current.missing);
  const deliverables = generateDeliverables(current.confirmed, current.unclear, current.missing);
  const questions = generateQuestions(current.unclear, current.missing, 10);

  return {
    ...current,
    readiness,
    risk,
    brief,
    checklist,
    deliverables,
    questions,
  };
}

export function formatBriefAsMarkdown(result: AnalysisResult): string {
  const lines: string[] = [];
  lines.push('# Project Brief — BriefReady');
  lines.push('');
  lines.push(`**Summary:** ${result.projectSummary}`);
  lines.push(
    `**Readiness Score:** ${result.readiness.score}% (${result.readiness.confirmedCount} of ${result.readiness.totalCount} confirmed) — ${result.readiness.verdict}`
  );
  lines.push(
    `**Rework Risk Estimate:** ${result.risk.level} (${result.risk.minHours}–${result.risk.maxHours} hours at risk)`
  );
  lines.push('');
  lines.push('## Confirmed Facts (Backed by Client Quotes)');
  if (result.brief.confirmedFacts.length === 0) {
    lines.push('- None confirmed yet.');
  } else {
    for (const fact of result.brief.confirmedFacts) {
      lines.push(`- **[${fact.category}]** ${fact.statement} — _"${fact.evidence}"_`);
    }
  }
  lines.push('');
  lines.push('## To Be Confirmed');
  if (result.brief.toBeConfirmed.length === 0) {
    lines.push('- All requirements confirmed.');
  } else {
    for (const item of result.brief.toBeConfirmed) {
      lines.push(`- **${item.topic}** (${item.reason})`);
      lines.push(`  - Question: ${item.question}`);
    }
  }
  lines.push('');
  lines.push('## Prioritized Client Questions');
  result.questions.forEach((q, i) => {
    lines.push(`${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`);
  });
  lines.push('');
  lines.push('---');
  lines.push('_Generated with BriefReady ("Ask before you assume."). Results must be reviewed._');
  return lines.join('\n');
}

export function formatBriefAsText(result: AnalysisResult): string {
  const lines: string[] = [];
  lines.push('PROJECT BRIEF — BRIEFREADY');
  lines.push('========================================');
  lines.push(`Summary: ${result.projectSummary}`);
  lines.push(
    `Readiness Score: ${result.readiness.score}% (${result.readiness.confirmedCount} of ${result.readiness.totalCount} confirmed) — ${result.readiness.verdict}`
  );
  lines.push(
    `Rework Risk Estimate: ${result.risk.level} (${result.risk.minHours}–${result.risk.maxHours} hours at risk)`
  );
  lines.push('');
  lines.push('CONFIRMED FACTS (BACKED BY CLIENT QUOTES):');
  if (result.brief.confirmedFacts.length === 0) {
    lines.push('  - None confirmed yet.');
  } else {
    for (const fact of result.brief.confirmedFacts) {
      lines.push(`  - [${fact.category}] ${fact.statement} ("${fact.evidence}")`);
    }
  }
  lines.push('');
  lines.push('DELIVERABLES CHECKLIST:');
  if (result.checklist.confirmed.length > 0) {
    for (const item of result.checklist.confirmed) {
      lines.push(`  [x] ${item}`);
    }
  }
  if (result.checklist.toBeConfirmed.length > 0) {
    for (const item of result.checklist.toBeConfirmed) {
      lines.push(`  [ ] ${item}`);
    }
  }
  lines.push('');
  lines.push('PRIORITIZED CLIENT QUESTIONS:');
  if (result.questions.length === 0) {
    lines.push('  - No follow-up questions needed.');
  } else {
    result.questions.forEach((q, i) => {
      lines.push(`  ${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`);
    });
  }
  lines.push('');
  lines.push('---');
  lines.push('Generated with BriefReady ("Ask before you assume."). Results must be reviewed.');
  return lines.join('\n');
}
