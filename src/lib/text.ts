const SINGLE: Record<string, string> = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201c": '"',
  "\u201d": '"',
  "\u2013": "-",
  "\u2014": "-",
};

export function normalise(text: string) {
  let out = "";
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const raw = text[i];
    if (/\s/.test(raw)) {
      if (out.endsWith(" ") || out === "") continue;
      out += " ";
    } else {
      const lower = (SINGLE[raw] ?? raw).toLowerCase();
      out += lower.length === 1 ? lower : raw;
    }
    map.push(i);
  }
  return { out, map };
}

const WORD = /[\p{L}\p{N}]/u;

export function findQuote(source: string, quote: string, from = 0) {
  const hay = normalise(source);
  const needle = normalise(quote).out.trim();
  if (!needle || !WORD.test(needle)) return null;

  let at = hay.out.indexOf(needle);
  let first: { start: number; end: number } | null = null;
  while (at !== -1) {
    const before = hay.out[at - 1] ?? " ";
    const after = hay.out[at + needle.length] ?? " ";
    const cutsStart = WORD.test(before) && WORD.test(needle[0]);
    const cutsEnd = WORD.test(after) && WORD.test(needle[needle.length - 1]);
    if (!cutsStart && !cutsEnd) {
      const hit = { start: hay.map[at], end: hay.map[at + needle.length - 1] + 1 };
      if (hit.start >= from) return hit;
      first ??= hit;
    }
    at = hay.out.indexOf(needle, at + 1);
  }
  return first;
}

const CLAUSE_BREAK = /[!?;\n]|\.(?![\w])|,(?!\d)|\bbut\b/gi;
const SENTENCE_BREAK = /[!?\n]|\.(?![\w])/g;

function spanAround(source: string, start: number, end: number, breaks: RegExp) {
  let from = 0;
  let to = source.length;
  for (const m of source.matchAll(breaks)) {
    const i = m.index;
    if (i + m[0].length <= start) from = i + m[0].length;
    if (i >= end) {
      to = i;
      break;
    }
  }
  return { from, to };
}

export const clauseAt = (source: string, start: number, end: number) =>
  spanAround(source, start, end, CLAUSE_BREAK);

export const sentenceAt = (source: string, start: number, end: number) =>
  spanAround(source, start, end, SENTENCE_BREAK);

export function sentences(source: string) {
  const out: { start: number; end: number; text: string }[] = [];
  let from = 0;
  const push = (to: number) => {
    const raw = source.slice(from, to);
    const text = raw.trim();
    if (text) {
      const start = from + raw.indexOf(text);
      out.push({ start, end: start + text.length, text });
    }
  };
  for (const m of source.matchAll(SENTENCE_BREAK)) {
    push(m.index + (m[0] === "\n" ? 0 : 1));
    from = m.index + 1;
  }
  push(source.length);
  return out;
}

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
];

export function numbersIn(text: string) {
  const found = new Set<string>();
  const plain = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  for (const m of plain.matchAll(/\d+(?:\.\d+)?/g)) found.add(String(Number(m[0])));
  for (const m of plain.matchAll(/[a-z]+/g)) {
    const n = NUMBER_WORDS.indexOf(m[0]);
    if (n > 1) found.add(String(n));
  }
  return found;
}

export function capitalise(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
