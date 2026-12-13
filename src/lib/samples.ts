import { detectVagueTerms, getDefaultClarifyingQuestion, getDefaultXrayReadings } from './lexicon';
import type { AIExtractionPayload } from './types';

export interface SampleMessage {
  id: string;
  label: string;
  categoryTag: string;
  featured?: boolean;
  description: string;
  message: string;
  suggestedReply?: string;
}

export const SAMPLE_MESSAGES: SampleMessage[] = [
  {
    id: 'clothing',
    label: 'Clothing store',
    categoryTag: 'Vague brief',
    featured: true,
    description: 'Classic ambiguous client request with hidden e-commerce scope.',
    message:
      'I want a modern website for my clothing business. It should show my products and look attractive. I will send you the logo. I need it done ASAP as my budget is not very high.',
    suggestedReply:
      'Thanks for the clear questions! We need 4 pages: Home, Shop, About, and Contact. No online payments yet—just a product catalog with inquiry buttons for 25 items. I will provide all product photos and text. Target launch is May 15 and our budget is $1,200. By modern I mean a clean minimalist layout like Everlane.',
  },
  {
    id: 'ngo',
    label: 'NGO website',
    categoryTag: 'Non-profit',
    featured: true,
    description: 'Community organization needing donations, stories, and quick launch.',
    message:
      'Hi! We run an education NGO and need a clean, trustworthy website soon. It should tell our story, show some impact photos, and let people donate or volunteer easily. We do not have much money so please keep it affordable.',
    suggestedReply:
      'We want 5 pages (Home, Programs, Impact, Donate, Volunteer). Donations should use Stripe recurring + one-time. We have 12 photos and copy ready. Launch target is June 10 with a $1,800 budget.',
  },
  {
    id: 'make_website',
    label: '"Make me a website"',
    categoryTag: 'Very short',
    featured: true,
    description: 'Minimal 17-character message with almost zero actionable scope.',
    message: 'Make me a website',
    suggestedReply:
      'Sorry for the short message! It is for my dental clinic in Austin. We need 4 pages (Home, Services, Team, Book Appointment), clean light-blue design, launch in 4 weeks, budget $2,000.',
  },
  {
    id: 'clear',
    label: 'Clear SaaS brief',
    categoryTag: 'Clear',
    description: 'Well-specified client brief with concrete deliverables, dates, and budget.',
    message:
      'We need a 5-page B2B marketing website (Home, Product, Pricing, Case Studies, Contact) for our payroll platform PayLedger. Design should follow our attached Figma brand kit using navy #0F172A and teal #14B8A6. All copy and illustrations are ready from our team. Launch deadline is June 20, approved budget is $4,500, hosting on Vercel, with two rounds of revisions included.',
  },
  {
    id: 'contradictory',
    label: 'Contradictory',
    categoryTag: 'Conflicting scope',
    description: 'Asks for a simple 1-page site and a full multi-vendor marketplace on a tiny budget.',
    message:
      'I just need a simple one-page website for my local bakery, nothing complicated. Also customers should be able to create accounts, track live delivery drivers on a map, subscribe to weekly boxes, and vendors can log into their own admin dashboard. Need it cheap under $400 by next week.',
  },
  {
    id: 'long_multitopic',
    label: 'Long multi-topic',
    categoryTag: 'Multi-topic',
    description: 'Dense message mixing branding, web app, CRM sync, and marketing automation.',
    message:
      'Hey team, we are rebranding our B2B logistics firm Crestline Freight this quarter and want a complete digital refresh. First, we need a fast, professional company website with service pages for Air, Sea, and Ground shipping plus a quote request form connected to HubSpot. Second, our clients keep asking for a shipment status portal where they can log in and download invoices. We have some old PDFs and our current logo, though the branding feels outdated. Our leadership wants something sleek and user-friendly soon, ideally before our trade expo, and we want to keep costs reasonable.',
  },
  {
    id: 'ecommerce',
    label: 'Skincare e-commerce',
    categoryTag: 'E-commerce',
    description: 'Direct-to-consumer store request missing SKU count, shipping, and tax rules.',
    message:
      'Looking to launch an online store for my organic skincare brand GlowRoot. It needs to look beautiful and smooth on mobile, allow customers to buy bundles, and feel easy to browse. I have various product photos on Google Drive. Let me know how quickly you can build this on a tight budget.',
  },
  {
    id: 'restaurant',
    label: 'Bistro restaurant',
    categoryTag: 'Restaurant',
    description: 'Local hospitality site with menu and reservation gaps.',
    message:
      'We are opening a neighborhood Italian bistro called Osteria Verde and want a nice, catchy website that attracts dinner bookings. People should see our menu, hours, and location, and maybe book a table online. Opening is coming up soon and we want it affordable.',
  },
  {
    id: 'dashboard',
    label: 'Create a user dashboard',
    categoryTag: 'Web app',
    description: 'Vague SaaS product prompt missing auth, data sources, and roles.',
    message:
      'We need you to create a user dashboard for our fitness coaching platform. It should look modern, clean, and intuitive with some charts and quick performance metrics so coaches can manage clients easily. Need an MVP ASAP.',
  },
];

function extractSentenceContaining(message: string, regex: RegExp): string | null {
  const match = regex.exec(message);
  if (!match) return null;
  const idx = match.index;
  // Find sentence boundaries or clause boundaries
  const before = message.slice(0, idx);
  const after = message.slice(idx);
  const startBoundary = Math.max(
    before.lastIndexOf('.'),
    before.lastIndexOf('!'),
    before.lastIndexOf('?'),
    before.lastIndexOf('\n')
  );
  const endPeriod = after.search(/[.!?\n]/);
  const start = startBoundary === -1 ? 0 : startBoundary + 1;
  const end = endPeriod === -1 ? message.length : idx + endPeriod;
  return message.slice(start, end).trim();
}

function detectInputAnomaly(message: string): 'gibberish' | 'non_english' | null {
  const trimmed = message.trim();
  if (!trimmed) return 'gibberish';

  // Non-Latin scripts (Arabic, Cyrillic, CJK, Kana, Hangul, Devanagari, etc.)
  if (/[\u0400-\u04FF\u0600-\u06FF\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF\u0900-\u097F]/.test(trimmed)) {
    return 'non_english';
  }

  const strictEnglishCue =
    /\b(i|we|my|our|you|your|the|for|to|and|or|with|is|are|should|want|need|build|make|create|looking|website|budget|please|help|project|business|company)\b/gi;
  const englishCueMatches = trimmed.match(strictEnglishCue) ?? [];

  const nonEnglishCue =
    /\b(hola|quiero|necesito|para|tienda|página|pagina|presupuesto|pronto|moderna|ropa|bonjour|besoin|avec|pour|prix|ich|brauche|möchte|nicht|für|olá|preciso|quero|ciao|vorrei|progetto|preventivo|per)\b/gi;
  const nonEnglishMatches = trimmed.match(nonEnglishCue) ?? [];

  if (nonEnglishMatches.length >= 1 && englishCueMatches.length < 2) {
    return 'non_english';
  }

  const lettersOnly = trimmed.replace(/[^a-zA-Z]/g, '');
  if (lettersOnly.length < 4) {
    return 'gibberish';
  }

  const anyEnglishCue =
    /\b(i|we|my|our|you|your|a|an|the|for|to|and|or|in|on|of|with|is|are|should|want|need|build|make|create|looking|website|site|web|app|page|pages|store|shop|blog|portfolio|dashboard|design|logo|budget|timeline|asap|soon|please|hi|hello|hey|help|project|business|company|client)\b/i;

  if (!anyEnglishCue.test(trimmed)) {
    const hasKeyboardMash = /(asdf|qwer|zxcv|hjkl|uiop|vbnm|fghj|dfgh)/i.test(trimmed);
    const hasLongConsonantCluster = /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(trimmed);
    const hasLongRepeat = /(.)\1{4,}/i.test(trimmed);
    const vowelCount = (lettersOnly.match(/[aeiouy]/gi) ?? []).length;
    const vowelRatio = vowelCount / lettersOnly.length;

    if (hasKeyboardMash || hasLongConsonantCluster || hasLongRepeat || vowelRatio < 0.16) {
      return 'gibberish';
    }

    // Accented Latin characters with zero English cue words
    if (/[\u00C0-\u024F]/.test(trimmed)) {
      return 'non_english';
    }
  }

  return null;
}

function buildCombinedReplyAwareExtraction(message: string): AIExtractionPayload {
  const lower = message.toLowerCase();
  const hasReplySection = message.includes('Client Reply:') || message.includes('--- Client Reply ---');
  const anomaly = !hasReplySection ? detectInputAnomaly(message) : null;

  if (anomaly === 'gibberish') {
    const snippet = message.trim().slice(0, 80);
    return {
      project_summary:
        'Unreadable or placeholder input detected. No requirements can be confirmed without recognizable project details.',
      confirmed: [],
      unclear: [
        {
          id: 'U-1',
          requirement: 'Message text is unreadable or lacks project context',
          evidence: snippet,
          reason: 'The pasted input appears to contain random characters or symbols rather than a clear project request.',
          clarifying_question: 'Could you please resend a plain-language description of what you need built?',
        },
      ],
      missing: [
        {
          id: 'M-1',
          item: 'Core project goal and target deliverables',
          category: 'Scope',
          priority: 'high',
          question: 'What type of website or application do you want to build, and who is it for?',
        },
        {
          id: 'M-2',
          item: 'Numeric budget range',
          category: 'Budget',
          priority: 'high',
          question: 'What is your approximate budget range for this project?',
        },
        {
          id: 'M-3',
          item: 'Target launch timeline',
          category: 'Deadline',
          priority: 'high',
          question: 'What target launch date or timeline are you aiming for?',
        },
      ],
      deliverables: [],
      xray: [],
    };
  }

  if (anomaly === 'non_english') {
    const snippet = message.trim().slice(0, 100);
    return {
      project_summary:
        'Non-English client message detected in offline fallback mode. No requirements were marked Confirmed without verified translation.',
      confirmed: [],
      unclear: [
        {
          id: 'U-1',
          requirement: 'Non-English project message requires confirmation',
          evidence: snippet,
          reason: 'Offline demo mode does not auto-translate non-English briefs into Confirmed items to avoid misinterpreting scope.',
          clarifying_question: 'Could you confirm the core deliverables, pages, timeline, and budget in English (or analyze with a live Gemini API key)?',
        },
      ],
      missing: [
        {
          id: 'M-1',
          item: 'Verified project scope and page list',
          category: 'Pages & Scope',
          priority: 'high',
          question: 'Which specific pages and features are included in this project?',
        },
        {
          id: 'M-2',
          item: 'Budget range and currency',
          category: 'Budget',
          priority: 'high',
          question: 'What is your approved budget range and currency?',
        },
        {
          id: 'M-3',
          item: 'Target launch deadline',
          category: 'Deadline',
          priority: 'high',
          question: 'What exact calendar date are you targeting for launch?',
        },
      ],
      deliverables: [],
      xray: [],
    };
  }

  const confirmed: AIExtractionPayload['confirmed'] = [];
  const unclear: AIExtractionPayload['unclear'] = [];
  const missing: AIExtractionPayload['missing'] = [];

  // Core clothing baseline if original clothing text is present
  if (lower.includes('website for my clothing business')) {
    confirmed.push({
      id: 'C-1',
      requirement: 'Website for a clothing business',
      evidence: 'website for my clothing business',
      category: 'Business Context',
    });
  }
  if (lower.includes('show my products')) {
    confirmed.push({
      id: 'C-2',
      requirement: 'Display clothing products on the site',
      evidence: 'show my products',
      category: 'Scope',
    });
  }
  if (lower.includes('i will send you the logo')) {
    confirmed.push({
      id: 'C-3',
      requirement: 'Client will provide the logo',
      evidence: 'I will send you the logo',
      category: 'Content Responsibility',
    });
  }

  // Extract explicit facts from reply or rich messages
  const pageMatch = message.match(/(\d+\s+pages[^.!?\n]*)/i);
  if (pageMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Page structure defined (${pageMatch[1].trim()})`,
      evidence: pageMatch[1].trim(),
      category: 'Pages & Scope',
    });
  } else if (!lower.includes('page')) {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Exact page list and navigation structure',
      category: 'Pages & Scope',
      priority: 'high',
      question: 'Which specific pages do you need (for example: Home, Shop/Catalog, About, Contact)?',
    });
  }

  const paymentNoMatch = message.match(/(no online payments[^.!?\n]*|product catalog[^.!?\n]*)/i);
  const paymentYesMatch = message.match(/(stripe[^.!?\n]*|paypal[^.!?\n]*|online payments[^.!?\n]*|checkout[^.!?\n]*)/i);
  if (paymentNoMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: 'No online payments required (catalog / inquiry mode)',
      evidence: paymentNoMatch[1].trim(),
      category: 'Functionality',
    });
  } else if (paymentYesMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Payment integration specified (${paymentYesMatch[1].trim()})`,
      evidence: paymentYesMatch[1].trim(),
      category: 'Functionality',
    });
  } else {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Online purchase, cart, and payment processing',
      category: 'Functionality',
      priority: 'high',
      question: 'Should visitors be able to buy and pay directly online, or only browse products and send inquiries?',
    });
  }

  const countMatch = message.match(/(\d+\s+(?:items|products|photos|skus)[^.!?\n]*)/i);
  if (countMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Product & asset volume confirmed (${countMatch[1].trim()})`,
      evidence: countMatch[1].trim(),
      category: 'Scope',
    });
  }

  const contentMatch = message.match(/(i will provide[^.!?\n]*|copy and[^.!?\n]*ready[^.!?\n]*|we have \d+ photos[^.!?\n]*)/i);
  if (contentMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: 'Client will supply product photos and copy',
      evidence: contentMatch[1].trim(),
      category: 'Content Responsibility',
    });
  } else if (!lower.includes('photo') && !lower.includes('copy') && !lower.includes('text')) {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Responsibility for product photography and written copy',
      category: 'Content Responsibility',
      priority: 'medium',
      question: 'Who is providing the product photos, descriptions, and page text?',
    });
  }

  const dateMatch = message.match(/((?:launch|deadline|target launch)[^.!?\n]*(?:may|june|july|aug|sept|oct|nov|dec|jan|feb|mar|apr|\d+\s+weeks|\d{1,2}\/\d{1,2})[^.!?\n]*)/i);
  if (dateMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Target launch date confirmed (${dateMatch[1].trim()})`,
      evidence: dateMatch[1].trim(),
      category: 'Deadline',
    });
  } else {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Exact target launch date',
      category: 'Deadline',
      priority: 'high',
      question: 'What exact calendar date are you targeting to launch the website?',
    });
  }

  const budgetMatch = message.match(/(\$[\d,]+[^.!?\n]*|budget is \$[\d,]+[^.!?\n]*)/i);
  if (budgetMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Budget confirmed (${budgetMatch[1].trim()})`,
      evidence: budgetMatch[1].trim(),
      category: 'Budget',
    });
  } else {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Numeric budget range',
      category: 'Budget',
      priority: 'high',
      question: 'What is your approximate budget range for this project?',
    });
  }

  const styleRefMatch = message.match(/(like [A-Z][a-zA-Z0-9]+|figma[^.!?\n]*|navy #[0-9a-fA-F]+[^.!?\n]*|light-blue[^.!?\n]*)/i);
  if (styleRefMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Visual style direction provided (${styleRefMatch[1].trim()})`,
      evidence: styleRefMatch[1].trim(),
      category: 'Design',
    });
  }

  const hostingMatch = message.match(/(hosting on [^.!\n]+|vercel|netlify|domain)/i);
  if (hostingMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Hosting & domain details (${hostingMatch[1].trim()})`,
      evidence: hostingMatch[1].trim(),
      category: 'Hosting & Domain',
    });
  } else {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Domain name and hosting setup',
      category: 'Hosting & Domain',
      priority: 'medium',
      question: 'Do you already own a domain name and web hosting, or should we include setup in the scope?',
    });
  }

  const revisionMatch = message.match(/(two rounds of revisions|revisions included|approval)/i);
  if (revisionMatch) {
    confirmed.push({
      id: `C-${confirmed.length + 1}`,
      requirement: `Revision terms specified (${revisionMatch[1].trim()})`,
      evidence: revisionMatch[1].trim(),
      category: 'Approval & Revisions',
    });
  } else {
    missing.push({
      id: `M-${missing.length + 1}`,
      item: 'Approval process and revision rounds',
      category: 'Approval & Revisions',
      priority: 'low',
      question: 'Who signs off on designs, and how many revision rounds would you like included?',
    });
  }

  // If this was a non-clothing generic message with reply or custom text, capture general confirmed sentences
  if (confirmed.length === 0) {
    const firstSentence = message.split(/[.!?\n]/)[0]?.trim();
    if (firstSentence && firstSentence.length >= 6) {
      confirmed.push({
        id: 'C-1',
        requirement: 'Initial client project request stated',
        evidence: firstSentence,
        category: 'Business Context',
      });
    }
  }

  // Handle vague flags cleanly (if reply clarified them, don't duplicate already answered topics)
  const flags = detectVagueTerms(message);
  for (const flag of flags) {
    if (hasReplySection && flag.category === 'time' && dateMatch) continue;
    if (hasReplySection && flag.category === 'budget' && budgetMatch) continue;
    if (hasReplySection && flag.category === 'design' && styleRefMatch) continue;
    unclear.push({
      id: `U-${unclear.length + 1}`,
      requirement: `Ambiguous ${flag.category} term ("${flag.term}")`,
      evidence: flag.term,
      reason: `The term "${flag.term}" can be interpreted in multiple ways affecting scope and effort.`,
      clarifying_question: getDefaultClarifyingQuestion(flag.term, flag.category),
    });
  }

  const xray = flags.slice(0, 6).map((f) => ({
    term: f.term,
    readings: getDefaultXrayReadings(f.term, f.category).slice(0, 3),
  }));

  return {
    project_summary: hasReplySection
      ? 'Updated client brief combining the original message and client clarification reply.'
      : 'Client inquiry analyzed from explicit statements and ambiguity checks.',
    confirmed,
    unclear,
    missing,
    deliverables: [
      ...confirmed.map((c) => ({ item: c.requirement, status: 'confirmed' as const })),
      ...missing.map((m) => ({ item: m.item, status: 'to_be_confirmed' as const })),
    ],
    xray,
  };
}

/**
 * Deterministic mock AI extractor used when MOCK_MODE=true or no AI key is configured.
 * Note: Its output STILL passes through the real `validateAnalysisOutput` pipeline,
 * including real Hallucination Shield rejections where ungrounded claims are caught.
 */
export function buildMockAIExtraction(message: string): AIExtractionPayload {
  const trimmed = message.trim();
  const normalized = trimmed.toLowerCase();

  // Exact Clothing Store demo message -> designed to test real validator behavior:
  // 3 Confirmed + 1 Hallucinated Confirmed (which validator REJECTS into Missing #8) + 5 Unclear + 7 Missing = 3 Confirmed, 5 Unclear, 8 Missing (19% readiness)
  if (
    normalized ===
    'i want a modern website for my clothing business. it should show my products and look attractive. i will send you the logo. i need it done asap as my budget is not very high.'
  ) {
    return {
      project_summary:
        'A website for a clothing business to display products, with the client providing the logo under an urgent timeline and constrained budget.',
      confirmed: [
        {
          id: 'C-1',
          requirement: 'Website for a clothing business',
          evidence: 'website for my clothing business',
          category: 'Business Context',
        },
        {
          id: 'C-2',
          requirement: 'Display clothing products on the website',
          evidence: 'show my products',
          category: 'Scope',
        },
        {
          id: 'C-3',
          requirement: 'Client will supply the business logo',
          evidence: 'I will send you the logo',
          category: 'Content Responsibility',
        },
        // Intentional ungrounded claim caught by our real Evidence Validator -> logged in Hallucination Shield & moved to Missing #8!
        {
          id: 'C-HALLUCINATED',
          requirement: 'Online payments and shopping cart checkout',
          evidence: 'customers can pay online',
          category: 'Functionality',
        },
      ],
      unclear: [
        {
          id: 'U-1',
          requirement: 'Modern visual aesthetic',
          evidence: 'modern',
          reason: '"Modern" can mean minimalist, bold/animated, or editorial photography.',
          clarifying_question:
            'What does "modern" look like to you? Please share 2–3 reference websites you like.',
        },
        {
          id: 'U-2',
          requirement: 'Attractive design standard',
          evidence: 'look attractive',
          reason: '"Attractive" is subjective and gives no color, typography, or layout criteria.',
          clarifying_question:
            'Do you have brand colors, fonts, or visual styles in mind for an "attractive" look?',
        },
        {
          id: 'U-3',
          requirement: 'Urgent delivery deadline',
          evidence: 'ASAP',
          reason: '"ASAP" has no calendar date and could mean 3 days or 3 weeks.',
          clarifying_question:
            'What exact calendar date do you need the website launched by?',
        },
        {
          id: 'U-4',
          requirement: 'Limited budget constraint',
          evidence: 'not very high',
          reason: '"Not very high" gives no numeric range for scoping features.',
          clarifying_question:
            'What approximate budget range (e.g. $500–$1,000 or $1,000–$2,500) are you working with?',
        },
        {
          id: 'U-5',
          requirement: 'Website scope and format',
          evidence: 'I want a modern website',
          reason: 'Does not clarify whether this is a simple brochure site, lookbook catalog, or full e-commerce store.',
          clarifying_question:
            'Is this website a product showcase/catalog only, or do visitors need accounts and online purchasing?',
        },
      ],
      missing: [
        {
          id: 'M-1',
          item: 'Pages and site map structure',
          category: 'Pages & Scope',
          priority: 'high',
          question: 'Which specific pages do you need (e.g., Home, Products/Shop, About, Contact)?',
        },
        {
          id: 'M-2',
          item: 'Product count, categories, and variant options',
          category: 'Pages & Scope',
          priority: 'high',
          question: 'Roughly how many clothing products, categories, and size/color variants need to be listed?',
        },
        {
          id: 'M-3',
          item: 'Login, user accounts, and admin inventory panel',
          category: 'Functionality',
          priority: 'high',
          question: 'Do you need a dashboard to add or edit products yourself, or customer account logins?',
        },
        {
          id: 'M-4',
          item: 'Product photography and written copy responsibility',
          category: 'Content Responsibility',
          priority: 'high',
          question: 'Who is responsible for providing product photos, descriptions, and page text?',
        },
        {
          id: 'M-5',
          item: 'Brand colors, fonts, and reference links',
          category: 'Design',
          priority: 'medium',
          question: 'Beyond the logo, do you have brand colors, fonts, or 2–3 sample sites you want to emulate?',
        },
        {
          id: 'M-6',
          item: 'Domain name and web hosting ownership',
          category: 'Hosting & Domain',
          priority: 'medium',
          question: 'Do you already own a domain name and hosting plan, or do you need help setting those up?',
        },
        {
          id: 'M-7',
          item: 'Approval process and number of revision rounds',
          category: 'Approval & Revisions',
          priority: 'low',
          question: 'Who will approve the designs, and how many revision rounds should we include?',
        },
      ],
      deliverables: [
        { item: 'Clothing business website', status: 'confirmed' },
        { item: 'Product showcase section', status: 'confirmed' },
        { item: 'Logo integration (client-supplied)', status: 'confirmed' },
        { item: 'Online payments & cart', status: 'to_be_confirmed' },
        { item: 'Exact page list & copywriting', status: 'to_be_confirmed' },
      ],
      xray: [
        {
          term: 'modern',
          readings: [
            { meaning: 'Minimalist layout with clean typography and whitespace', impact: 'Design effort: low (1–2 days)' },
            { meaning: 'Bold dark-mode lookbook with animated transitions', impact: 'Adds +2 days of motion work' },
            { meaning: 'Editorial layout with full-bleed fashion photography', impact: 'Requires studio photography upfront' },
          ],
        },
        {
          term: 'attractive',
          readings: [
            { meaning: 'Consistent brand palette and clean product grid', impact: 'Standard UI styling effort' },
            { meaning: 'Custom graphics, hover lookbook previews, and micro-interactions', impact: 'Adds +2–3 days of front-end polish' },
            { meaning: 'Conversion-focused storefront with trust badges and reviews', impact: 'Depends on existing customer reviews' },
          ],
        },
        {
          term: 'ASAP',
          readings: [
            { meaning: 'Launch within 5 business days (MVP landing page)', impact: 'Requires same-day content and feedback' },
            { meaning: 'Launch within 2–3 weeks (multi-page brochure site)', impact: 'Standard focused sprint' },
            { meaning: 'Start work this week with launch date flexible', impact: 'Normal milestone cadence' },
          ],
        },
        {
          term: 'not very high',
          readings: [
            { meaning: 'Starter single-page catalog ($400–$800)', impact: 'No checkout, CMS, or custom integrations' },
            { meaning: 'Small multi-page brochure site ($800–$1,800)', impact: 'Client supplies all photos and copy' },
            { meaning: 'Phased e-commerce build ($1,800+)', impact: 'Core store first; advanced features in phase 2' },
          ],
        },
      ],
    };
  }

  // Clear SaaS brief sample
  if (normalized.includes('payledger') && normalized.includes('vercel')) {
    return {
      project_summary:
        'A 5-page B2B marketing website for payroll platform PayLedger with attached Figma brand kit, ready content, June 20 launch, $4,500 budget, Vercel hosting, and 2 revision rounds.',
      confirmed: [
        {
          id: 'C-1',
          requirement: '5-page B2B marketing website (Home, Product, Pricing, Case Studies, Contact)',
          evidence: '5-page B2B marketing website (Home, Product, Pricing, Case Studies, Contact)',
          category: 'Pages & Scope',
        },
        {
          id: 'C-2',
          requirement: 'Target business: payroll platform PayLedger',
          evidence: 'payroll platform PayLedger',
          category: 'Business Context',
        },
        {
          id: 'C-3',
          requirement: 'Design follows attached Figma brand kit (#0F172A navy, #14B8A6 teal)',
          evidence: 'attached Figma brand kit using navy #0F172A and teal #14B8A6',
          category: 'Design',
        },
        {
          id: 'C-4',
          requirement: 'Client team provides all copy and illustrations',
          evidence: 'All copy and illustrations are ready from our team',
          category: 'Content Responsibility',
        },
        {
          id: 'C-5',
          requirement: 'Launch deadline: June 20',
          evidence: 'Launch deadline is June 20',
          category: 'Deadline',
        },
        {
          id: 'C-6',
          requirement: 'Approved budget: $4,500',
          evidence: 'approved budget is $4,500',
          category: 'Budget',
        },
        {
          id: 'C-7',
          requirement: 'Hosting on Vercel',
          evidence: 'hosting on Vercel',
          category: 'Hosting & Domain',
        },
        {
          id: 'C-8',
          requirement: 'Includes two rounds of revisions',
          evidence: 'two rounds of revisions included',
          category: 'Approval & Revisions',
        },
      ],
      unclear: [],
      missing: [
        {
          id: 'M-1',
          item: 'Contact form destination / CRM integration',
          category: 'Functionality',
          priority: 'medium',
          question: 'Where should submissions from the Contact page be routed (email inbox, HubSpot, or Webhook)?',
        },
        {
          id: 'M-2',
          item: 'Domain DNS access and primary stakeholder sign-off',
          category: 'Approval & Revisions',
          priority: 'low',
          question: 'Who holds DNS access for the domain and gives final sign-off before June 20?',
        },
      ],
      deliverables: [
        { item: '5-page PayLedger marketing site', status: 'confirmed' },
        { item: 'Figma brand kit implementation', status: 'confirmed' },
        { item: 'Vercel deployment', status: 'confirmed' },
        { item: 'Contact form routing target', status: 'to_be_confirmed' },
      ],
      xray: [],
    };
  }

  // Very short sample ("Make me a website")
  if (normalized === 'make me a website' && !message.includes('Client Reply:')) {
    return {
      project_summary: 'An extremely brief request asking to build a website with no business, scope, design, budget, or deadline details.',
      confirmed: [
        {
          id: 'C-1',
          requirement: 'Client wants a website built',
          evidence: 'Make me a website',
          category: 'Scope',
        },
      ],
      unclear: [],
      missing: [
        {
          id: 'M-1',
          item: 'Business type, audience, and website goal',
          category: 'Business Context',
          priority: 'high',
          question: 'What business or project is this website for, and what should visitors do on it?',
        },
        {
          id: 'M-2',
          item: 'Required pages and site structure',
          category: 'Pages & Scope',
          priority: 'high',
          question: 'Which pages do you need (e.g., Home, About, Services, Contact)?',
        },
        {
          id: 'M-3',
          item: 'Core functionality (store, payments, forms, login)',
          category: 'Functionality',
          priority: 'high',
          question: 'What features do you need—such as contact forms, booking, online payments, or user accounts?',
        },
        {
          id: 'M-4',
          item: 'Design direction, colors, and reference sites',
          category: 'Design',
          priority: 'high',
          question: 'Can you share 2–3 websites whose style you like and any brand logo or colors?',
        },
        {
          id: 'M-5',
          item: 'Target launch deadline',
          category: 'Deadline',
          priority: 'high',
          question: 'When do you need this website to launch?',
        },
        {
          id: 'M-6',
          item: 'Budget range',
          category: 'Budget',
          priority: 'high',
          question: 'What budget range have you allocated for this project?',
        },
        {
          id: 'M-7',
          item: 'Content responsibility (text, photos, logo)',
          category: 'Content Responsibility',
          priority: 'medium',
          question: 'Will you supply the logo, photos, and text, or do you need help creating them?',
        },
        {
          id: 'M-8',
          item: 'Domain name and hosting setup',
          category: 'Hosting & Domain',
          priority: 'medium',
          question: 'Do you already have a domain name and hosting provider?',
        },
      ],
      deliverables: [
        { item: 'Website build (type & scope TBD)', status: 'to_be_confirmed' },
      ],
      xray: [],
    };
  }

  // NGO sample
  if (normalized.includes('education ngo') && !message.includes('Client Reply:')) {
    return {
      project_summary: 'Website for an education NGO featuring organizational story, impact photography, and donation/volunteer pathways on a limited budget.',
      confirmed: [
        {
          id: 'C-1',
          requirement: 'Website for an education NGO',
          evidence: 'education NGO',
          category: 'Business Context',
        },
        {
          id: 'C-2',
          requirement: 'Share the organization story',
          evidence: 'tell our story',
          category: 'Scope',
        },
        {
          id: 'C-3',
          requirement: 'Donation and volunteer participation options',
          evidence: 'let people donate or volunteer',
          category: 'Functionality',
        },
        // Ungrounded claim caught by shield
        {
          id: 'C-HALLUCINATED',
          requirement: 'Recurring Stripe donor portal with tax receipts',
          evidence: 'automated annual tax receipts for recurring donors',
          category: 'Functionality',
        },
      ],
      unclear: [
        {
          id: 'U-1',
          requirement: 'Clean and trustworthy design aesthetic',
          evidence: 'clean, trustworthy',
          reason: 'Subjective visual adjectives without brand colors or reference examples.',
          clarifying_question: 'Do you have brand colors, a logo, or 2–3 NGO websites whose design feels right to you?',
        },
        {
          id: 'U-2',
          requirement: 'Urgent delivery window',
          evidence: 'soon',
          reason: '"Soon" does not define a launch date or fundraising campaign milestone.',
          clarifying_question: 'What exact target launch date are you aiming for?',
        },
        {
          id: 'U-3',
          requirement: 'Undefined number of impact photos',
          evidence: 'some impact photos',
          reason: '"Some" does not specify gallery count or whether photos are already edited.',
          clarifying_question: 'How many impact photos do you have ready to share, and do they need captions?',
        },
        {
          id: 'U-4',
          requirement: 'Easy donation and volunteer flow',
          evidence: 'easily',
          reason: 'Could mean a simple PayPal/Stripe link, embedded form, or full volunteer CRM.',
          clarifying_question: 'For donations and volunteering, is an embedded form/payment link enough or do you use a CRM?',
        },
        {
          id: 'U-5',
          requirement: 'Constrained non-profit budget',
          evidence: 'do not have much money',
          reason: 'No numeric budget ceiling provided.',
          clarifying_question: 'What budget range has the board approved for this website?',
        },
      ],
      missing: [
        {
          id: 'M-1',
          item: 'Complete page list and navigation',
          category: 'Pages & Scope',
          priority: 'high',
          question: 'Which specific pages do you need (e.g. Home, About, Programs, Impact, Donate, Volunteer)?',
        },
        {
          id: 'M-2',
          item: 'Donation payment processor and legal receipts',
          category: 'Functionality',
          priority: 'high',
          question: 'Which payment processor (Stripe, PayPal, Razorpay, Donorbox) should handle donations?',
        },
        {
          id: 'M-3',
          item: 'Copywriting and logo readiness',
          category: 'Content Responsibility',
          priority: 'medium',
          question: 'Is your written copy and logo ready, or do you need copywriting support?',
        },
        {
          id: 'M-4',
          item: 'Domain, hosting, and non-profit discounts',
          category: 'Hosting & Domain',
          priority: 'medium',
          question: 'Do you already own a domain and hosting account?',
        },
        {
          id: 'M-5',
          item: 'Approval stakeholders and revision count',
          category: 'Approval & Revisions',
          priority: 'low',
          question: 'Who on your team approves changes, and how many revision rounds do you expect?',
        },
      ],
      deliverables: [
        { item: 'Education NGO website', status: 'confirmed' },
        { item: 'Story & impact photo section', status: 'confirmed' },
        { item: 'Donation & volunteer workflow', status: 'to_be_confirmed' },
      ],
      xray: [
        {
          term: 'trustworthy',
          readings: [
            { meaning: 'Clear mission statement, leadership bios, and annual report PDFs', impact: 'Requires real team bios and impact data' },
            { meaning: 'Minimalist institutional layout with calm neutral palette', impact: 'Standard design system effort' },
            { meaning: 'Interactive impact counters and beneficiary testimonials', impact: 'Adds +1–2 days for animated stats and CMS' },
          ],
        },
        {
          term: 'soon',
          readings: [
            { meaning: 'Within 1–2 weeks for a fundraising campaign deadline', impact: 'Tight sprint; single-page site recommended' },
            { meaning: 'Within 4–6 weeks for a full multi-page launch', impact: 'Standard timeline with review milestones' },
            { meaning: 'No fixed deadline; just hoping to start promptly', impact: 'Flexible scheduling' },
          ],
        },
      ],
    };
  }

  // Fallback general analyzer for any other sample or custom message
  return buildCombinedReplyAwareExtraction(message);
}
