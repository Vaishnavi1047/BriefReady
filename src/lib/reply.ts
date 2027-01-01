import { dropRepeats, extract } from "./extract";
import { FIELDS } from "./fields";
import { getQuestions, rememberAsked } from "./questions";
import { newId, quoteLock } from "./quoteLock";
import { fillGaps, isOpen, lockAll, markConflicts, sortItems } from "./review";
import { normalise } from "./text";
import type { Asked, Candidate, FieldId, Item, Notice, Review } from "./types";

const NUMBERED = /^[ \t]*(?:q(?:uestion)?\s*)?(\d{1,2})\s*[.):-][ \t]*(.*\S)[ \t]*$/gim;
const NO_ANSWER =
  /^(?:not sure|don['\u2019]?t know|no idea|not decided|will (?:tell|let you know|confirm)|later|tbd|you decide|up to you|anything|idk|pata nahi)\b/i;
const YES_NO = /^(?:yes|yeah|yep|sure|ok|okay|haan|ha|no|nope|nahi)\b/i;
const IS_NO = /^(?:no|nope|nahi)\b/i;

function pickReading(answer: string, readings?: [string, string]) {
  const m = answer.match(/^(?:option\s*)?\(?([ab])\)?(?:[\s.,)-]|$)/i);
  if (!m || !readings) return null;
  return { value: readings[m[1].toLowerCase() === "a" ? 0 : 1], letter: m[0].trim() };
}

const matches = (item: Item, asked: Asked) =>
  item.field === asked.field && (item.quote?.text ?? null) === asked.phrase;

function splitList(text: string) {
  return text
    .split(/,(?!\d)|\band\b|&|\+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

export function mergeReply(
  review: Review,
  raw: string,
  ai: Candidate[] | null = null,
  warning?: string,
): Review {
  const text = raw.trim();
  const key = normalise(text).out;
  if (review.sources.slice(1).some((s) => normalise(s.text).out === key)) {
    return {
      ...review,
      notices: [{ id: newId(), text: "This reply was already added, so nothing changed." }],
    };
  }

  const source = { id: `reply-${review.sources.length}`, text };
  const asked = rememberAsked(review.asked, getQuestions(review.items, review.asked));
  const notices: Notice[] = [];
  const touched = new Set<FieldId>();
  let items = [...review.items];
  let rest = text;
  let dropped = 0;

  const settle = (old: Item | undefined, fresh: Item[]) => {
    const at = old ? items.indexOf(old) : -1;
    if (at >= 0) items.splice(at, 1, ...fresh);
    else items.push(...fresh);
  };

  for (const m of text.matchAll(NUMBERED)) {
    const target = asked[Number(m[1]) - 1];
    const answer = m[2];
    rest = rest.replace(m[0], m[0].replace(/[^\n]/g, " "));
    if (!target) {
      notices.push({ id: newId(), text: `Answer ${m[1]} does not match any question, so it was not used.` });
      continue;
    }
    const open = items.find((i) => isOpen(i) && matches(i, target));
    const label = FIELDS[target.field].label;
    if (!open) {
      notices.push({ id: newId(), text: `${label} is already settled, so answer ${m[1]} was not used.` });
      continue;
    }
    if (NO_ANSWER.test(answer)) {
      notices.push({ id: newId(), text: `${label} is still open. The client wrote \u201c${answer}\u201d.` });
      touched.add(target.field);
      continue;
    }

    const at = m.index + m[0].lastIndexOf(answer);
    const quote = { source: source.id, text: answer, start: at, end: at + answer.length };
    touched.add(target.field);

    const picked = pickReading(answer, open.readings);
    if (picked) {
      const said = open.quote ? `${open.quote.text}: ` : "";
      settle(open, [
        { id: newId(), field: open.field, value: `${said}${picked.value}`, status: "confirmed", quote },
      ]);
      continue;
    }

    if (open.field === "features" && open.status === "unclear" && YES_NO.test(answer)) {
      const no = IS_NO.test(answer);
      settle(open, [
        {
          id: newId(),
          field: no ? "exclusions" : "features",
          value: no ? `No ${open.value.toLowerCase()}` : open.value,
          status: "confirmed",
          quote,
        },
      ]);
      continue;
    }

    const parts = open.field === "features" ? splitList(answer) : [answer];
    const results = (parts.length ? parts : [answer]).flatMap((p) => {
      const r = quoteLock({ field: open.field, value: p, quote: p, at }, source);
      return "item" in r ? [r.item] : [];
    });
    if (results.length) settle(open, results);

    if (
      open.field === "pages" &&
      /,/.test(answer) &&
      !items.some((i) => i.field === "page_names" && !isOpen(i))
    ) {
      items = items.filter((i) => i.field !== "page_names");
      items.push({ id: newId(), field: "page_names", value: answer, status: "confirmed", quote });
    }
  }

  const needsProject = items.some((i) => i.field === "project" && isOpen(i));
  const inRest = (c: Candidate) =>
    c.at === undefined || rest.slice(c.at, c.at + c.quote.length).trim() !== "";
  const found = lockAll(dropRepeats([...extract(rest, needsProject), ...(ai ?? [])]).filter(inRest), source);
  dropped += found.dropped;

  for (const fresh of found.items) {
    if (touched.has(fresh.field) && !FIELDS[fresh.field].many) continue;
    if (fresh.field === "project" && items.some((i) => i.field === "project" && !isOpen(i))) continue;
    const same = items.some(
      (i) => i.field === fresh.field && !isOpen(i) && i.value.toLowerCase() === fresh.value.toLowerCase(),
    );
    if (same) continue;

    const open = items.find((i) => i.field === fresh.field && isOpen(i));
    if (open && fresh.status === "confirmed") {
      settle(open, [fresh]);
      touched.add(fresh.field);
    } else if (open) {
      if (open.status === "missing") settle(open, [fresh]);
    } else if (fresh.status === "confirmed") {
      const current = items.find((i) => i.field === fresh.field);
      const label = FIELDS[fresh.field].label;
      notices.push({
        id: newId(),
        text:
          current && !FIELDS[fresh.field].many
            ? `${label}: the reply says \u201c${fresh.quote!.text}\u201d, but the brief has \u201c${current.value}\u201d.`
            : `${label}: the reply also mentions \u201c${fresh.quote!.text}\u201d.`,
        item: fresh,
      });
    }
  }

  const before = new Set(review.items.filter((i) => i.status === "confirmed").map((i) => i.id));
  items = sortItems(fillGaps(markConflicts(items)));
  const added = items.filter((i) => i.status === "confirmed" && !before.has(i.id)).length;
  notices.unshift({
    id: newId(),
    text: added
      ? `${added} ${added === 1 ? "field was" : "fields were"} confirmed from this reply.`
      : "Nothing new could be confirmed from this reply.",
  });

  return {
    ...review,
    sources: [...review.sources, source],
    items,
    notices,
    asked,
    dropped: review.dropped + dropped,
    warning,
  };
}

export function acceptNotice(review: Review, id: string): Review {
  const notice = review.notices.find((n) => n.id === id);
  if (!notice?.item) return review;
  const fresh = notice.item;
  const kept = FIELDS[fresh.field].many ? review.items : review.items.filter((i) => i.field !== fresh.field);
  return {
    ...review,
    items: sortItems([...kept, fresh]),
    notices: review.notices.filter((n) => n.id !== id),
  };
}
