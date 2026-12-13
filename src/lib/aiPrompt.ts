import { Type } from '@google/genai';

export const ANALYSIS_SYSTEM_INSTRUCTION = `You are BriefReady, a precision requirements-clarification assistant for freelancers and product teams.
You are NOT a decision-maker and must NEVER invent requirements, page counts, features, or technical choices.

Follow these strict rules:
1. Use ONLY information explicitly stated in the client message. Never infer or assume unstated features.
2. Every item in "confirmed" and "unclear" MUST include a verbatim "evidence" quote copied EXACTLY from the client message (matching exact wording).
3. If something is not explicitly stated, it belongs under "missing", NEVER under "confirmed".
4. Any requirement relying on vague or subjective words (such as modern, attractive, clean, simple, fast, ASAP, soon, cheap, affordable, not very high, some, few, user-friendly, intuitive) belongs under "unclear", NEVER under "confirmed".
5. Check systematically for what is absent across:
   - Pages and scope
   - Functionality (online purchase, payments, login, admin panel)
   - Design (style, colors, references)
   - Content responsibility (photos, text, logo)
   - Deadline
   - Budget
   - Hosting and domain
   - Approval process and revisions
6. Do NOT decide page counts, features, or payment methods for the client.
7. For "xray", provide entries for each key vague term found in the message, each with EXACTLY 3 plausible readings and a concise one-line impact on the work. Frame them strictly as possible readings, never client decisions.
8. Return ONLY valid JSON matching the schema.`;

export const GEMINI_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    project_summary: {
      type: Type.STRING,
      description: 'Neutral 1-2 sentence summary strictly reflecting only what the client stated.',
    },
    confirmed: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          requirement: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description: 'Exact verbatim quote copied from the client message.',
          },
          category: { type: Type.STRING },
        },
        required: ['id', 'requirement', 'evidence', 'category'],
      },
    },
    unclear: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          requirement: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description: 'Exact verbatim quote copied from the client message.',
          },
          reason: { type: Type.STRING },
          clarifying_question: { type: Type.STRING },
        },
        required: ['id', 'requirement', 'evidence', 'reason', 'clarifying_question'],
      },
    },
    missing: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          item: { type: Type.STRING },
          category: { type: Type.STRING },
          priority: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
          question: { type: Type.STRING },
        },
        required: ['id', 'item', 'category', 'priority', 'question'],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          status: { type: Type.STRING, enum: ['confirmed', 'to_be_confirmed'] },
        },
        required: ['item', 'status'],
      },
    },
    xray: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          readings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                meaning: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
              required: ['meaning', 'impact'],
            },
          },
        },
        required: ['term', 'readings'],
      },
    },
  },
  required: ['project_summary', 'confirmed', 'unclear', 'missing', 'deliverables', 'xray'],
};
