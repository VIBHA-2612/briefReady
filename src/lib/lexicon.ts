import type { VagueCategory, VagueFlag, XrayReading } from './types';

interface LexiconRule {
  category: VagueCategory;
  patterns: RegExp[];
}

const LEXICON_RULES: LexiconRule[] = [
  {
    category: 'time',
    patterns: [
      /\bas soon as possible\b/gi,
      /\bby next week\b/gi,
      /\bright away\b/gi,
      /\btight deadline\b/gi,
      /\bfast turnaround\b/gi,
      /\basap\b/gi,
      /\burgently\b/gi,
      /\burgent\b/gi,
      /\bquickly\b/gi,
      /\bsoon\b/gi,
    ],
  },
  {
    category: 'budget',
    patterns: [
      /\bdon'?t have much money\b/gi,
      /\bdo not have much money\b/gi,
      /\bnot very high\b/gi,
      /\blow budget\b/gi,
      /\btight budget\b/gi,
      /\bbudget[- ]friendly\b/gi,
      /\breasonable price\b/gi,
      /\baffordable\b/gi,
      /\binexpensive\b/gi,
      /\bcheap\b/gi,
    ],
  },
  {
    category: 'design',
    patterns: [
      /\beye[- ]catching\b/gi,
      /\bmodern\b/gi,
      /\bclean\b/gi,
      /\bsimple\b/gi,
      /\battractive\b/gi,
      /\bprofessional\b/gi,
      /\btrustworthy\b/gi,
      /\bbeautiful\b/gi,
      /\bnice\b/gi,
      /\bcatchy\b/gi,
      /\bsleek\b/gi,
      /\bminimalist\b/gi,
      /\bstunning\b/gi,
      /\bfresh\b/gi,
    ],
  },
  {
    category: 'performance',
    patterns: [
      /\blightweight\b/gi,
      /\bsmooth\b/gi,
      /\bfast\b/gi,
      /\bsnappy\b/gi,
      /\bquick\b/gi,
    ],
  },
  {
    category: 'usability',
    patterns: [
      /\buser[- ]friendly\b/gi,
      /\beasy to use\b/gi,
      /\bsimple to use\b/gi,
      /\bintuitive\b/gi,
      /\bseamless\b/gi,
      /\beasy\b/gi,
    ],
  },
  {
    category: 'quantity',
    patterns: [
      /\ba lot of\b/gi,
      /\bbunch of\b/gi,
      /\bvarious\b/gi,
      /\bseveral\b/gi,
      /\bmultiple\b/gi,
      /\bmany\b/gi,
      /\bsome\b/gi,
      /\bfew\b/gi,
    ],
  },
];

export function detectVagueTerms(message: string): VagueFlag[] {
  const candidates: VagueFlag[] = [];

  for (const rule of LEXICON_RULES) {
    for (const pattern of rule.patterns) {
      const regex = new RegExp(pattern.source, pattern.flags);
      let match: RegExpExecArray | null;
      while ((match = regex.exec(message)) !== null) {
        const term = match[0];
        const start = match.index;
        const end = start + term.length;
        candidates.push({
          term,
          category: rule.category,
          start,
          end,
        });
      }
    }
  }

  // Sort by start ascending, then longest match descending so compound phrases beat sub-tokens
  candidates.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    return (b.end - b.start) - (a.end - a.start);
  });

  // Deduplicate overlapping ranges
  const resolved: VagueFlag[] = [];
  for (const cand of candidates) {
    const overlaps = resolved.some(
      (existing) => !(cand.end <= existing.start || cand.start >= existing.end)
    );
    if (!overlaps) {
      resolved.push(cand);
    }
  }

  return resolved;
}

export function findVagueTermInText(text: string): VagueFlag | null {
  const flags = detectVagueTerms(text);
  return flags.length > 0 ? flags[0] : null;
}

export function getDefaultClarifyingQuestion(term: string, category: VagueCategory): string {
  const lower = term.toLowerCase();
  switch (category) {
    case 'time':
      return `You mentioned "${term}" — what exact calendar date do you need this live, and is there an external event or deadline driving it?`;
    case 'budget':
      return `You mentioned "${term}" — what approximate budget range (e.g. under $500, $500–$1,500, $1,500–$3,000) are you comfortable working within?`;
    case 'design':
      return `What does "${lower}" look like to you? Can you share 2–3 reference websites you like and mention any brand colors or fonts?`;
    case 'performance':
      return `When you say "${lower}", are there specific speed targets (such as mobile load time under 2 seconds) or heavy media assets we should plan for?`;
    case 'usability':
      return `Who is the primary user, and which specific workflow needs to feel "${lower}" (e.g., first-time checkout, non-technical admin editing)?`;
    case 'quantity':
      return `You mentioned "${term}" — roughly how many items, pages, or users should we plan for in version 1?`;
  }
}

export function getDefaultXrayReadings(term: string, category: VagueCategory): XrayReading[] {
  const lower = term.toLowerCase();
  if (lower.includes('modern')) {
    return [
      { meaning: 'Minimalist layout with clean typography and ample whitespace', impact: 'Design effort: baseline (1–2 days)' },
      { meaning: 'Bold dark-mode editorial aesthetic with motion transitions', impact: 'Adds +2 days of custom animation work' },
      { meaning: 'Trendy lookbook layout with full-bleed studio photography', impact: 'Requires high-res brand photography upfront' },
    ];
  }
  if (lower.includes('attractive') || lower.includes('beautiful') || lower.includes('nice') || lower.includes('catchy')) {
    return [
      { meaning: 'Consistent brand palette, crisp hierarchy, and clear calls to action', impact: 'Design effort: standard UI polish' },
      { meaning: 'Bespoke custom illustrations, micro-interactions, and visual storytelling', impact: 'Adds +3–4 days of illustration & art direction' },
      { meaning: 'High-conversion showcase with social proof and curated product cards', impact: 'Depends on real testimonials and product copy' },
    ];
  }
  if (lower.includes('asap') || category === 'time') {
    return [
      { meaning: 'Urgent launch within 3–5 business days using a streamlined scope', impact: 'Requires immediate content handoff and daily sign-offs' },
      { meaning: 'Target launch within 2–3 weeks with core pages only', impact: 'Standard sprint cadence; phased feature rollout' },
      { meaning: 'Flexible timeline, simply hoping to start discovery this week', impact: 'Normal scheduling with milestone approvals' },
    ];
  }
  if (lower.includes('not very high') || lower.includes('cheap') || lower.includes('low budget') || category === 'budget') {
    return [
      { meaning: 'Micro-budget ($300–$700) suited for a single landing page or template setup', impact: 'Excludes custom backends, payments, and bespoke motion' },
      { meaning: 'Starter budget ($800–$2,000) for a focused 3–5 page brochure site', impact: 'No custom integrations; client supplies copy and photos' },
      { meaning: 'Cost-conscious phased build ($2,000+) starting with MVP features', impact: 'Requires strict prioritization of v1 vs. v2 items' },
    ];
  }
  if (category === 'performance') {
    return [
      { meaning: 'Fast initial page loads (<2s) via compressed images and static delivery', impact: 'Standard optimization pass (+0.5 days)' },
      { meaning: 'Instant client-side filtering and zero-lag interactive transitions', impact: 'Requires structured data caching and client state' },
      { meaning: 'High-traffic edge architecture with CDN and Core Web Vitals SLA', impact: 'Adds infrastructure setup and load testing' },
    ];
  }
  if (category === 'usability') {
    return [
      { meaning: 'Clear navigation so first-time visitors find key info in 1–2 clicks', impact: 'Standard UX information architecture' },
      { meaning: 'Guided onboarding or step-by-step wizard for non-technical users', impact: 'Adds +1–2 days for interactive flow states' },
      { meaning: 'Self-serve CMS dashboard so your team can edit content without code', impact: 'Requires CMS setup and editor training' },
    ];
  }
  if (category === 'quantity') {
    return [
      { meaning: 'Small starter set (3–8 items or pages) manageable manually', impact: 'Static layout; fast implementation' },
      { meaning: 'Medium catalog (15–50 items) needing categories and filtering', impact: 'Needs structured CMS collection and filter UI' },
      { meaning: 'Large dynamic inventory (100+ items) with search and pagination', impact: 'Requires database/API indexing and search logic' },
    ];
  }
  return [
    { meaning: `Lightweight interpretation of "${term}" using standard patterns`, impact: 'Minimal scope increase; fits base timeline' },
    { meaning: `Mid-tier custom interpretation of "${term}" tailored to your brand`, impact: 'Adds +1–2 days of design and QA effort' },
    { meaning: `Full bespoke interpretation of "${term}" with custom workflows`, impact: 'Increases scope significantly; requires separate sign-off' },
  ];
}
