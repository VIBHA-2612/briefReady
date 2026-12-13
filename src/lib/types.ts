import { z } from 'zod';

export const VagueCategorySchema = z.enum([
  'time',
  'budget',
  'design',
  'performance',
  'usability',
  'quantity',
]);

export type VagueCategory = z.infer<typeof VagueCategorySchema>;

export interface VagueFlag {
  term: string;
  category: VagueCategory;
  start: number;
  end: number;
}

export const MissingPrioritySchema = z.enum(['high', 'medium', 'low']);
export type MissingPriority = z.infer<typeof MissingPrioritySchema>;

export const AIConfirmedSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().min(1),
  evidence: z.string(),
  category: z.string().min(1),
});

export const AIUnclearSchema = z.object({
  id: z.string().min(1),
  requirement: z.string().min(1),
  evidence: z.string(),
  reason: z.string().min(1),
  clarifying_question: z.string().min(1),
});

export const AIMissingSchema = z.object({
  id: z.string().min(1),
  item: z.string().min(1),
  category: z.string().min(1),
  priority: MissingPrioritySchema,
  question: z.string().min(1),
});

export const AIDeliverableSchema = z.object({
  item: z.string().min(1),
  status: z.enum(['confirmed', 'to_be_confirmed']),
});

export const XrayReadingSchema = z.object({
  meaning: z.string().min(1),
  impact: z.string().min(1),
});

export const AIXrayItemSchema = z.object({
  term: z.string().min(1),
  readings: z.array(XrayReadingSchema).min(3).max(3),
});

export const AIExtractionSchema = z.object({
  project_summary: z.string().min(1),
  confirmed: z.array(AIConfirmedSchema),
  unclear: z.array(AIUnclearSchema),
  missing: z.array(AIMissingSchema),
  deliverables: z.array(AIDeliverableSchema),
  xray: z.array(AIXrayItemSchema),
});

export type AIExtractionPayload = z.infer<typeof AIExtractionSchema>;

export interface ConfirmedItem {
  id: string;
  requirement: string;
  evidence: string;
  category: string;
  start?: number;
  end?: number;
}

export interface UnclearItem {
  id: string;
  requirement: string;
  evidence: string;
  reason: string;
  clarifying_question: string;
  start?: number;
  end?: number;
}

export interface MissingItem {
  id: string;
  item: string;
  category: string;
  priority: MissingPriority;
  question: string;
}

export interface DeliverableItem {
  item: string;
  status: 'confirmed' | 'to_be_confirmed';
}

export interface XrayReading {
  meaning: string;
  impact: string;
}

export interface XrayEntry {
  term: string;
  category?: VagueCategory;
  readings: XrayReading[];
  clarifying_question?: string;
}

export interface ShieldLogEntry {
  action: 'rejected' | 'downgraded';
  item: string;
  claimedEvidence?: string;
  reason: string;
  source: 'ai' | 'injected_test';
}

export type ReadinessLevel = 'not_ready' | 'almost' | 'ready';

export interface ReadinessSummary {
  score: number;
  confirmedCount: number;
  unclearCount: number;
  missingCount: number;
  totalCount: number;
  level: ReadinessLevel;
  verdict: string;
  highPriorityMissing: MissingItem[];
}

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface RiskSummary {
  points: number;
  level: RiskLevel;
  minHours: number;
  maxHours: number;
  summary: string;
  formula: string;
  breakdown: {
    highMissing: number;
    unclear: number;
    mediumMissing: number;
    lowMissing: number;
  };
}

export interface BriefData {
  projectSummary: string;
  confirmedFacts: Array<{
    id: string;
    category: string;
    statement: string;
    evidence: string;
  }>;
  toBeConfirmed: Array<{
    id: string;
    topic: string;
    type: 'unclear' | 'missing';
    reason: string;
    question: string;
  }>;
}

export interface ChecklistData {
  confirmed: string[];
  toBeConfirmed: string[];
}

export interface QuestionItem {
  id: string;
  priority: MissingPriority;
  category: string;
  question: string;
  sourceType: 'missing' | 'unclear';
}

export interface AnalysisResult {
  message: string;
  projectSummary: string;
  vagueFlags: VagueFlag[];
  confirmed: ConfirmedItem[];
  unclear: UnclearItem[];
  missing: MissingItem[];
  deliverables: DeliverableItem[];
  brief: BriefData;
  checklist: ChecklistData;
  questions: QuestionItem[];
  readiness: ReadinessSummary;
  risk: RiskSummary;
  xray: XrayEntry[];
  shield: ShieldLogEntry[];
  mode: 'ai' | 'mock';
}

export interface RoundHistoryEntry {
  round: number;
  label: string;
  score: number;
  confirmedCount: number;
  totalCount: number;
}
