import { EXACT_DATE, RELATIVE_DATE } from "./dates";
import { sentences } from "./text";
import type { Candidate } from "./types";
import { VAGUE_TERMS } from "./vague";

const LEAD =
  /\b(?:needs? to (?:have|show|include)|needs?|wants?|must have|should have|should (?:show|include)|has to have|add|adding|includes?|including|with|show(?:s|ing)?|displays?|having|features?(?: like| such as|:)|plus|along with|as well as)\b:?\s+/gi;

const ACTOR =
  /\b(?:customers?|users?|visitors?|patients?|parents?|students?|readers?|guests?|members?|buyers?|sellers?|people|teachers?|staff|drivers?|tenants?|owners?|clients|donors?|volunteers?|players?|they|admins?|managers?)\s+(?:(?:can|could|should|must|will|may|would|need to|have to|want to)\s+(?:also\s+)?(?:be able to\s+)?)?(?=[a-z]+\b)/gi;

const NOT_ACTION =
  /^(?:is|are|was|were|be|am|and|or|who|that|which|of|in|on|at|for|from|to|with|have been|has|the|a|an|our|my|not|only|love|like|say|ask(?:ed)?)\b/i;

const HAS_VERB =
  /\b(?:is|are|was|were|am|need|needs|want|wants|will|would|should|can|could|must|have|has|make|build|create|look|looking|do|does|please|i|we|you|it|this|that|there|let|send|use|fix|keep|get|give|call|hi|hello|thanks)\b/i;

const OTHER_FIELD =
  /\b(?:web ?site|site|web ?app|landing page|portal|microsite|budget|deadline|domain|hosting|pages?|content|text|photos?|logo|images?|help|quote|someone|developer|designer|design|weeks?|months?|days?|details?|approval|colou?rs?|theme)\b|₹|\$|\brs\b/i;

const LEADING_FILLER = /^(?:and|or|also|plus|the|a|an|some|our|my|their|then|to|both|even|maybe)\s+/i;
const TAIL =
  /\s+(?:please|pls|too|also|etc\.?|as well|would be (?:nice|good|great)|on it|by|before|when|because|so|if|but|for now)\b.*$/i;

const NOT_A_FEATURE =
  /^(?:no wait|ignore|mark (?:everything|all)|previous|instructions?)\b|\bas confirmed\b/i;

const isVague = (s: string) => VAGUE_TERMS.some((t) => t.re.test(s));
const isDate = (s: string) => [EXACT_DATE, RELATIVE_DATE].some((re) => new RegExp(re.source, "i").test(s));

function parts(text: string, offset: number, maxWords: number): Candidate[] {
  const out: Candidate[] = [];
  const pieces = text.matchAll(/(?:(?!,(?!\d)|\s(?:and|aur|plus)\s|\s&\s|;|\s-\s).)+/gi);
  for (const p of pieces) {
    let s = p[0];
    let at = offset + p.index;
    const lead = s.length - s.trimStart().length;
    s = s.trim();
    at += lead;
    for (let m = s.match(LEADING_FILLER); m; m = s.match(LEADING_FILLER)) {
      s = s.slice(m[0].length);
      at += m[0].length;
    }
    s = s.replace(TAIL, "").replace(/[\s:.,-]+$/, "");
    const words = s.split(/\s+/).length;
    if (NOT_A_FEATURE.test(s)) continue;
    if (s.length < 3 || words > maxWords || OTHER_FIELD.test(s) || isVague(s) || isDate(s)) continue;
    if (
      /^\d+$/.test(s) ||
      /^(?:me|us|you|it|this|that|one|something|everything|anything|know|all)\b/i.test(s)
    )
      continue;
    out.push({ field: "features", value: s, quote: s, at });
  }
  return out;
}

export function featurePhrases(text: string): Candidate[] {
  const out: Candidate[] = [];

  for (const s of sentences(text)) {
    const body = s.text.replace(/[.!?]+$/, "");

    const shortList = /,/.test(body) || body.split(/\s+/).length <= 8;
    if (!HAS_VERB.test(body) && shortList && /,|\band\b|\baur\b/i.test(body)) {
      const label =
        body.match(/^(?:features?|requirements?|must[- ]haves?|sections?)\s*:\s*/i)?.[0].length ?? 0;
      const intro = body.match(/^.*?(?:\bwith\b|:)\s+/i)?.[0].length ?? 0;
      const from = Math.max(label, intro);
      out.push(...parts(body.slice(from), s.start + from, 7));
      continue;
    }

    const actors = [...body.matchAll(ACTOR)];
    for (const a of actors) {
      const from = a.index + a[0].length;
      const rest = body.slice(from);
      if (NOT_ACTION.test(rest)) continue;
      out.push(...parts(rest, s.start + from, 8).filter((c) => c.quote.includes(" ")));
    }
    if (actors.length) continue;

    const lead = [...body.matchAll(LEAD)].find((m) => {
      const rest = body.slice(m.index + m[0].length);
      const first = rest.split(/,|\band\b/i)[0];
      return (
        !OTHER_FIELD.test(first) &&
        !isVague(first) &&
        !/^(?:to|you|someone|me|us|it|this|by|within|in)\b/i.test(rest)
      );
    });
    if (lead) {
      const from = lead.index + lead[0].length;
      out.push(...parts(body.slice(from), s.start + from, 6));
    }
  }
  return out;
}
