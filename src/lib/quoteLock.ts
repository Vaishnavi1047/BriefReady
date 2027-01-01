import { dateProblem, hasExactDate } from "./dates";
import { capitalise, clauseAt, findQuote, normalise, numbersIn } from "./text";
import type { Candidate, FieldId, Item, Quote } from "./types";
import { APPROX, HEDGE, vagueIn } from "./vague";

const NEGATED_BEFORE =
  /\b(?:no|nothing to|without|not need|don['\u2019]?t need|do not need|don['\u2019]?t want|do not want|not want|skip|avoid)\b[^,]*$/i;
const NEGATED_AFTER = /^\s*(?:is |are )?(?:not (?:needed|required|necessary)|nahi chahiye|mat)\b/i;
const SMALL_WORDS = new Set(
  "a an the of for to in on by with and or is are be will it its their our my your client clients customer customers".split(
    " ",
  ),
);

let counter = 0;
export const newId = () => `i${Date.now().toString(36)}${(counter++).toString(36)}`;

function addsNewWords(value: string, quote: string) {
  const words = (s: string) => normalise(s).out.match(/[\p{L}\p{N}]+/gu) ?? [];
  const known = new Set(words(quote));
  return words(value).some((w) => !known.has(w) && !SMALL_WORDS.has(w));
}

function shapeProblem(field: FieldId, quote: string): string | null {
  if (field === "deadline") {
    return hasExactDate(quote) ? dateProblem(quote) : "This is not an exact date.";
  }
  if (field === "budget" && !/\d/.test(quote)) return "No amount is given.";
  if (field === "pages") {
    if (!numbersIn(quote).size && !/\b(?:one|single)\b/i.test(quote)) return "No number of pages is given.";
    if (/\d\s*(?:-|to|\u2013)\s*\d/.test(quote)) return "This is a range, not a number.";
  }
  return null;
}

export type LockResult = { item: Item } | { dropped: true };

export function quoteLock(candidate: Candidate, source: { id: string; text: string }): LockResult {
  const hit = findQuote(source.text, candidate.quote, candidate.at);
  if (!hit) return { dropped: true };

  const quote: Quote = { source: source.id, text: source.text.slice(hit.start, hit.end), ...hit };
  const clause = clauseAt(source.text, hit.start, hit.end);
  const before = source.text.slice(clause.from, hit.start);
  const after = source.text.slice(hit.end, clause.to);

  const proven = numbersIn(quote.text);
  const wrongNumber = [...numbersIn(candidate.value)].some((n) => !proven.has(n));
  const value =
    wrongNumber || addsNewWords(candidate.value, quote.text) ? quote.text : candidate.value.trim();

  const item: Item = {
    id: newId(),
    field: candidate.field,
    value: capitalise(value),
    status: "confirmed",
    quote,
  };
  const unclear = (reason: string): LockResult => ({ item: { ...item, status: "unclear", reason } });

  const canBeExcluded = ["features", "payment", "pages"].includes(candidate.field);
  if (canBeExcluded && (NEGATED_BEFORE.test(before) || NEGATED_AFTER.test(after))) {
    const text = source.text.slice(clause.from, clause.to).trim();
    const at = source.text.indexOf(text, clause.from);
    return {
      item: {
        ...item,
        field: "exclusions",
        value: capitalise(text),
        quote: { source: source.id, text, start: at, end: at + text.length },
      },
    };
  }

  const vague = vagueIn(quote.text, candidate.field);
  if (vague) {
    return {
      item: {
        ...item,
        status: "unclear",
        reason: `\u201c${quote.text}\u201d can be read in more than one way.`,
        readings: vague.readings,
      },
    };
  }

  const problem = shapeProblem(candidate.field, quote.text);
  if (problem) return unclear(problem);

  const hedge = (before + quote.text + after).match(HEDGE);
  if (hedge) return unclear(`The client wrote \u201c${hedge[0]}\u201d, so this is not decided.`);
  if (["budget", "pages", "deadline"].includes(candidate.field) && APPROX.test(before)) {
    return unclear("The client gave this as a rough figure.");
  }

  return { item };
}
