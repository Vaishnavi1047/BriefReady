import { dropRepeats, extract } from "./extract";
import { FIELDS } from "./fields";
import { newId, quoteLock } from "./quoteLock";
import { findQuote, normalise, sentences } from "./text";
import { FIELD_IDS, type Candidate, type FieldId, type Item, type Review } from "./types";

const SELLS = /\b(?:cart|checkout|order(?:s|ing)?|store|shop|tickets?|donations?|membership|sales)\b/i;
const ONE_PAGE = /\b(?:landing page|one[- ]page|single[- ]page|web ?page)\b/i;
const GREETING =
  /^(?:hi|hello|hey|dear|thanks|thank you|regards|good (?:morning|evening)|please reply|kindly)\b[^.!?]{0,25}$/i;

export const isOpen = (i: Item) => i.status === "unclear" || i.status === "missing";

export function lockAll(candidates: Candidate[], source: { id: string; text: string }) {
  const items: Item[] = [];
  let dropped = 0;
  for (const c of candidates) {
    const result = quoteLock(c, source);
    if ("dropped" in result) {
      dropped++;
      continue;
    }
    const same = items.some(
      (i) =>
        i.field === result.item.field &&
        normalise(i.quote!.text).out === normalise(result.item.quote!.text).out,
    );
    if (!same) items.push(result.item);
  }
  return { items, dropped };
}

export function combine(rules: Candidate[], ai: Candidate[], text: string) {
  const placed = ai.flatMap((c) => {
    const hit = findQuote(text, c.quote);
    return hit ? [{ ...c, at: hit.start }] : [];
  });
  const fresh = placed.filter((c) => FIELDS[c.field].many || !rules.some((r) => r.field === c.field));
  return { candidates: dropRepeats([...rules, ...fresh]), dropped: ai.length - placed.length };
}

export function markConflicts(items: Item[]): Item[] {
  const clash = new Set<FieldId>();
  for (const field of ["pages", "deadline", "budget"] as const) {
    const values = items.filter((i) => i.field === field && i.status === "confirmed");
    if (new Set(values.map((v) => v.value.toLowerCase())).size > 1) clash.add(field);
  }
  return items.map((i) =>
    clash.has(i.field) && i.status === "confirmed"
      ? { ...i, status: "unclear", reason: "The client gave more than one answer for this." }
      : i,
  );
}

export function fillGaps(items: Item[]): Item[] {
  const has = (f: FieldId) => items.some((i) => i.field === f);
  const text = items.map((i) => i.value).join(" \n ");
  const onePage = ONE_PAGE.test(text);

  const missing = FIELD_IDS.filter((f) => {
    if (has(f)) return false;
    if (f === "pages") return !has("page_names") && !onePage;
    if (f === "page_names") return has("pages") && !onePage;
    if (f === "payment") {
      const refused = items.some((i) => i.field === "exclusions" && /pay/i.test(i.value));
      return !refused && SELLS.test(text);
    }
    return FIELDS[f].required;
  });

  return [
    ...items,
    ...missing.map((field): Item => ({ id: newId(), field, value: "", status: "missing", quote: null })),
  ];
}

export const sortItems = (items: Item[]) =>
  [...items].sort((a, b) => FIELD_IDS.indexOf(a.field) - FIELD_IDS.indexOf(b.field));

export function unusedLines(text: string, items: Item[], sourceId: string) {
  const quotes = items.flatMap((i) => (i.quote?.source === sourceId ? [i.quote] : []));
  return sentences(text)
    .filter((s) => s.text.split(/\s+/).length > 2 && !GREETING.test(s.text))
    .filter((s) => !quotes.some((q) => q.start < s.end && q.end > s.start))
    .map((s) => s.text);
}

export function buildReview(text: string, ai: Candidate[] | null = null, warning?: string): Review {
  const source = { id: "request", text };
  const merged = combine(extract(text), ai ?? [], text);
  const locked = lockAll(merged.candidates, source);
  const found = markConflicts(locked.items);

  return {
    sources: [source],
    items: sortItems(fillGaps(found)),
    unused: unusedLines(text, found, source.id),
    notices: [],
    asked: [],
    dropped: merged.dropped + locked.dropped,
    mode: ai ? "ai" : "rules",
    warning,
    title: "Project brief",
    notes: "",
  };
}

export const foundNothing = (r: Review) => r.items.every((i) => i.status === "missing");
