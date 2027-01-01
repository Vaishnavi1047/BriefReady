import { EXACT_DATE, RELATIVE_DATE } from "./dates";
import { featurePhrases } from "./phrases";
import { clauseAt, sentenceAt } from "./text";
import type { Candidate, FieldId } from "./types";
import { VAGUE_TERMS } from "./vague";

const NOUN =
  /\b(?:landing page|online store|web ?site|web ?app(?:lication)?|web ?page|micro ?site|(?:mobile|android|ios) app|(?:gift|online|e-?commerce) shop|portfolio|portal|dashboard|blog|app|store|site|tool|software|system)\b/gi;

const NOT_A_NAME = new Set(
  (
    "a an the this that my our your his her their its me us i we you need needs want wants wanted make build create design redesign " +
    "develop update replace get have new old one ek sa si se small big good great best full some any quote for or and with just kindly please " +
    "fast quick mobile responsive fancy whole entire another existing current to of in on is are bhai mujhe hi hello hey"
  ).split(" "),
);

const STOP_AFTER =
  /^(?:with|and|that|which|who|where|to|by|on|before|please|using|having|needs?|should|must|will|so|is|are|asap|from|or|like|within|in)$/i;

const FEATURES = new RegExp(
  "\\b(?:" +
    [
      "(?:(?:photo|image|video|picture)\\s+)?gallery",
      "(?:(?:contact|enquiry|inquiry|complaint|booking|waitlist|feedback|registration|admission|order|quote|lead|signup|application|rsvp)\\s+)?form",
      "(?:online\\s+)?(?:table|appointment|room|ticket|class|slot)\\s+bookings?",
      "book(?:ing)?\\s+(?:\\w+\\s+)?(?:appointments?|tables?|rooms?|tickets?|slots?|classes)",
      "online\\s+(?:appointments?|bookings?|enquiry|admission)",
      "online\\s+(?:\\w+\\s+)?order(?:s|ing)?",
      "order\\s+tracking",
      "(?:(?:student|admin|user|customer|member|teacher|parent|staff|google)\\s+)?log-?in",
      "(?:(?:email|newsletter|user)\\s+)?sign-?up",
      "newsletter",
      "donations?(?:\\s+button)?",
      "events?\\s+calendar",
      "calendar",
      "(?:shopping\\s+)?cart",
      "checkout",
      "wishlist",
      "admin\\s+panel",
      "search(?:\\s+(?:by\\s+\\w+|bar|box))?",
      "filters?",
      "reviews",
      "testimonials?(?:\\s+section)?",
      "(?:food\\s+|digital\\s+)?menu",
      "blog",
      "comments",
      "categories",
      "instagram\\s+feed",
      "social\\s+media\\s+links?",
      "google\\s+(?:maps?|analytics)",
      "whats\\s?app\\s+(?:button|chat|link|integration)",
      "(?:live\\s+)?chat(?:bot)?",
      "notice\\s+board",
      "notices",
      "results?\\s+page",
      "students\\s+take\\s+tests",
      "teachers\\s+add\\s+questions",
      "audio\\s+player",
      "video\\s+player",
      "tour\\s+dates",
      "(?:merch\\s+)?(?:store|shop)",
      "schedule",
      "speakers",
      "ticket\\s+sales",
      "(?:property|product|job)\\s+listings?",
      "product\\s+catalog(?:ue)?",
      "charts",
      "(?:excel|pdf|csv)\\s+(?:export|download)",
      "resume\\s+download",
      "profiles",
      "membership\\s+plans?",
      "countdown(?:\\s+timer)?",
      "faqs?",
      "push\\s+notifications?",
      "email\\s+(?:alerts?|notifications?)",
      "discount\\s+codes?",
      "coupons?",
      "invoices?",
      "quiz(?:zes)?",
      "dashboard",
    ].join("|") +
    ")\\b",
  "gi",
);

const PAYMENT =
  /\b(?:pay(?:ing)?\s+(?:(?:a|the)\s+)?(?:deposit|advance|fees?|online)|fees?\s+online|pay(?:ing)?\s+(?:by|via|with|through|using)\s+(?:upi|cards?|gpay|google pay|phonepe|paytm|cash|paypal)|payment gateway|razorpay|stripe|paypal|cash on delivery|(?:online|maintenance|upi|card|fee|monthly)\s+payments?)\b/gi;

const PAGE_COUNT =
  /\b(?:\d{1,3}(?:\s*(?:-|to|\u2013)\s*\d{1,3})?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|single)[\s-]*pages?\b/gi;
const PAGE_LIST_AFTER = /\bpages?\s*(?:are|:|will be|should be|like|including|-)\s*([^.\n!?;]+)/gi;
const PAGE_LIST_BEFORE =
  /\b([A-Z]\w*(?:\s[A-Z]\w*)?(?:,\s*[A-Z]\w*(?:\s[A-Z]\w*)?)*\s*(?:,|and|&|,\s*and)\s*[A-Z]\w*(?:\s[A-Z]\w*)?\s+pages)\b/g;

const MONEY =
  /(?:(?:₹|\brs\.?|\binr|\$|\busd|€|£)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|thousand|hazaa?r)?\b(?:\s*(?:-|to|and|\u2013)\s*(?:₹|rs\.?|\$)?\s?\d[\d,]*\s?(?:k|lakhs?|lacs?|thousand|hazaa?r)?\b)?)|(?:\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|thousand|hazaa?r)?(?:\s*(?:-|to|and|\u2013)\s*\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lacs?|thousand|hazaa?r)?)?(?:\s?(?:inr|rupees|rs|usd|dollars|\/-))?(?![\w%]))/gi;
const MONEY_SIGN =
  /₹|\brs\b|\binr\b|\$|€|£|\busd\b|rupees|dollars|\/-|\d\s?(?:k|lakhs?|lacs?|thousand|hazaa?r)\b/i;
const MONEY_CONTEXT = /\b(?:budget|spend|afford|quote|total|charges?|upto|up to|under|maximum|max)\b/i;
const NOT_MONEY =
  /^\s*(?:users?|people|visitors|followers|products?|items|pages?|photos|students|customers|days?|weeks?|months?)\b/i;

const MATERIAL =
  "(?:photos?|images?|pictures?|text|content|copy|logos?|materials?|videos?|pdfs?|design files?|brochure|posts?|write-?up)";

const CONTENT = [
  new RegExp(
    `\\b(?:i|we|you|he|she|they|(?:my|our)\\s+\\w+)(?:'ll|'ve)?\\s+(?:\\w+\\s+){0,3}?(?:send|share|provide|give|write|type|supply|have|get|upload|arrange|email)\\s+(?:[\\w']+\\s+){0,5}?${MATERIAL}\\b(?:\\s+(?:and|&|or)\\s+(?:the\\s+)?${MATERIAL})?(?:\\s+(?:myself|ourselves|too))?`,
    "gi",
  ),
  new RegExp(
    `\\b(?:all\\s+|the\\s+)?${MATERIAL}(?:\\s*(?:,|and|&)\\s*${MATERIAL})*\\s+(?:will\\s+(?:be\\s+(?:sent|provided|shared|given)|come)|(?:is|are)\\s+(?:ready|attached)|attached|ready)\\b[^.!?\\n,;]*`,
    "gi",
  ),
  new RegExp(`\\b${MATERIAL}\\s+(?:main|hum|mai|mein)\\s+[^.!?\\n,;]+`, "gi"),
];

const SUPPLIES =
  /\b(?:i|we|(?:my|our) \w+)(?:'ll| will| can) (?:send|share|provide|give|write|type|supply|upload|arrange|email) (?!you\b(?! the)|final|approval)[^.!?\n,;]+/gi;

const COLOUR =
  "(?:blue|red|green|white|black|yellow|orange|pink|purple|gold|grey|gray|brown|teal|navy|maroon)";
const LANGUAGE =
  "(?:english|hindi|marathi|tamil|telugu|bengali|gujarati|kannada|punjabi|urdu|malayalam|french|spanish|arabic)";

const SIMPLE: [FieldId, RegExp][] = [
  [
    "tech",
    /\b(?:wordpress|shopify|wix|webflow|android|ios|react|next\.js|laravel|php|django|node\.js)(?!\w)/gi,
  ],
  [
    "tech",
    /\b(?:work(?:s|ing)? (?:well )?on (?:mobiles?|phones?)|mobile[- ]friendly|responsive|accessible|bilingual|multilingual)\b/gi,
  ],
  ["tech", new RegExp(`\\b${LANGUAGE}(?:\\s*(?:,|and|&|or)\\s*${LANGUAGE})+\\b|\\bin ${LANGUAGE}\\b`, "gi")],
  ["style", new RegExp(`\\b${COLOUR}(?:\\s*(?:,|and|&)\\s*${COLOUR})*\\s+(?:colou?rs?|theme)\\b`, "gi")],
  [
    "style",
    /\b(?:dark|light) (?:background|theme)\b|\bmatch(?:es)? (?:our|my|the) (?:brochure|brand|logo|existing \w+)\b/gi,
  ],
  [
    "hosting",
    /\b(?:already )?(?:have|own|bought|got|need|don['\u2019]t have|do not have|no)\b(?:\s+(?!but\b)\w+){0,4}?\s+(?:domain(?: name)?|hosting)(?:\s+(?:and|or)\s+(?:domain|hosting))?\b/gi,
  ],
  ["hosting", /\b(?:free hosting|(?:hosting|domain)(?: name)? is [^.!?\n,;]+)/gi],
  ["budget", /\bbudget (?:is )?(?:to be (?:discussed|decided)|not (?:fixed|decided)|negotiable|tbd)\b/gi],
  [
    "audience",
    /\b(?:customers|users|visitors|audience) (?:are|is|will be) (?:mostly |mainly )?[^.!?\n,;]+/gi,
  ],
  ["approval", /\b[\w' ]*\b(?:approv(?:al|e|es|ed)|signs?[- ]?off|final say|final decision)\b[^.!?\n,;]*/gi],
  ["done", /\b[\w' ]*\b(?:complete|done|finished) when [^.!?\n;]+/gi],
  ["done", /\bhand ?over [^.!?\n,;]+/gi],
];

function projectCandidate(text: string): Candidate | null {
  const nouns = [...text.matchAll(NOUN)].filter((m) => {
    const c = clauseAt(text, m.index, m.index + m[0].length);
    return !/\b(?:no|without)\s+$/i.test(text.slice(c.from, m.index));
  });
  const weak = /^(?:blog|store|dashboard|portal|tool|software|system)$/i;
  const noun = nouns.find((m) => !weak.test(m[0])) ?? nouns[0];
  if (!noun) return null;

  let start = noun.index;
  for (let i = 0; i < 2; i++) {
    const prev = text.slice(0, start).match(/([\w-]+)[ ]+$/);
    if (!prev) break;
    const word = prev[1];
    if (NOT_A_NAME.has(word.toLowerCase()) || /^\d/.test(word) || /-?pages?$/i.test(word)) break;
    if (VAGUE_TERMS.some((t) => t.re.test(word))) break;
    start = prev.index!;
  }

  let end = noun.index + noun[0].length;
  const tail = text.slice(end).match(/^ for ((?:[\w'&-]+(?: |(?=[^\w'&-]|$))){1,7})/i);
  if (tail) {
    const words: string[] = [];
    for (const w of tail[1].trim().split(" ")) {
      if (STOP_AFTER.test(w) || VAGUE_TERMS.some((t) => t.re.test(w))) break;
      words.push(w);
    }
    if (words.length && !/^(?:my|our|the|a|an)$/i.test(words.join(" "))) {
      end += " for ".length + words.join(" ").length;
    }
  }
  const quote = text.slice(start, end);
  return { field: "project", value: quote, quote, at: start };
}

function moneyCandidates(text: string): Candidate[] {
  const out: Candidate[] = [];
  for (const m of text.matchAll(MONEY)) {
    const quote = m[0].trim();
    const at = m.index + m[0].indexOf(quote);
    const s = sentenceAt(text, at, at + quote.length);
    const sentence = text.slice(s.from, s.to);
    if (!/\d/.test(quote) || NOT_MONEY.test(text.slice(at + quote.length))) continue;
    const named = /\bbudget\b/i.test(sentence);
    const signed = MONEY_SIGN.test(quote);
    const alone = sentence.trim().length <= quote.length + 3;
    if (signed ? !(alone || MONEY_CONTEXT.test(sentence)) : !(named && /\d{3}/.test(quote))) continue;
    if (/^20\d{2}$/.test(quote) || inDate(text, at)) continue;
    out.push({ field: "budget", value: quote, quote, at });
  }
  return out;
}

function inDate(text: string, at: number) {
  return [...text.matchAll(EXACT_DATE)].some((d) => at >= d.index && at < d.index + d[0].length);
}

function overlaps(a: Candidate, b: Candidate) {
  const s1 = a.at ?? -1;
  const s2 = b.at ?? -1;
  return s1 < s2 + b.quote.length && s2 < s1 + a.quote.length;
}

export function extract(text: string, withProject = true): Candidate[] {
  const out: Candidate[] = [];
  const add = (field: FieldId, quote: string, at: number) => {
    const clean = quote.trim();
    if (clean) out.push({ field, value: clean, quote: clean, at: at + quote.indexOf(clean) });
  };

  const project = withProject ? projectCandidate(text) : null;
  if (project) out.push(project);

  for (const m of text.matchAll(EXACT_DATE)) {
    if (/\bmay\b/.test(m[0]) && !/20\d{2}/.test(m[0])) continue;
    add("deadline", m[0], m.index);
  }
  for (const m of text.matchAll(RELATIVE_DATE)) {
    if (!inDate(text, m.index + m[0].length - 1)) add("deadline", m[0], m.index);
  }

  out.push(...moneyCandidates(text));

  for (const m of text.matchAll(PAGE_COUNT)) add("pages", m[0], m.index);
  for (const m of text.matchAll(PAGE_LIST_AFTER)) {
    if (/,|\band\b/.test(m[1])) add("page_names", m[1], m.index + m[0].length - m[1].length);
  }
  for (const m of text.matchAll(PAGE_LIST_BEFORE)) add("page_names", m[1], m.index);

  for (const re of [...CONTENT, SUPPLIES]) for (const m of text.matchAll(re)) add("content", m[0], m.index);
  for (const [field, re] of SIMPLE) for (const m of text.matchAll(re)) add(field, m[0], m.index);
  for (const m of text.matchAll(PAYMENT)) add("payment", m[0], m.index);

  const taken = out.filter((c) => ["project", "page_names", "content", "payment"].includes(c.field));
  for (const m of text.matchAll(FEATURES)) {
    const c: Candidate = { field: "features", value: m[0], quote: m[0], at: m.index };
    if (!taken.some((t) => overlaps(t, c))) out.push(c);
  }

  for (const term of VAGUE_TERMS) {
    for (const m of text.matchAll(new RegExp(term.re.source, "gi"))) add(term.field, m[0], m.index);
  }

  const settled = out.filter((c) => c.field !== "features");
  for (const c of featurePhrases(text)) {
    if (!settled.some((t) => overlaps(t, c))) out.push(c);
  }

  return dropRepeats(out);
}

export function dropRepeats(list: Candidate[]) {
  const sorted = [...list].sort((a, b) => b.quote.length - a.quote.length);
  const kept: Candidate[] = [];
  for (const c of sorted) {
    const repeat = kept.some(
      (k) => k.field === c.field && (overlaps(k, c) || k.quote.toLowerCase() === c.quote.toLowerCase()),
    );
    if (!repeat) kept.push(c);
  }
  return kept.sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
}
