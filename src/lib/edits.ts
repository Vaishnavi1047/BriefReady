import { FIELDS } from "./fields";
import { newId, quoteLock } from "./quoteLock";
import { sortItems } from "./review";
import { findQuote } from "./text";
import type { FieldId, Item, Review } from "./types";

const withItems = (review: Review, items: Item[]): Review => ({ ...review, items: sortItems(items) });

export function editItem(review: Review, id: string, value: string): Review {
  const text = value.trim().slice(0, 1000);
  if (!text) return review;
  return withItems(
    review,
    review.items.map((i) => {
      if (i.id !== id || i.value === text) return i;
      return { id: i.id, field: i.field, value: text, status: "added", quote: i.quote };
    }),
  );
}

export function markUnclear(review: Review, id: string): Review {
  return withItems(
    review,
    review.items.map((i) =>
      i.id === id ? { ...i, status: "unclear", reason: "You marked this to check with the client." } : i,
    ),
  );
}

export function removeItem(review: Review, id: string): Review {
  return withItems(
    review,
    review.items.filter((i) => i.id !== id),
  );
}

export function addItem(review: Review, field: FieldId, value: string): Review {
  const text = value.trim().slice(0, 1000);
  if (!text) return review;
  const rest = review.items.filter(
    (i) => i.field !== field || (FIELDS[field].many && i.status !== "missing"),
  );
  return withItems(review, [...rest, { id: newId(), field, value: text, status: "added", quote: null }]);
}

export function fileLine(review: Review, line: string, field: FieldId): Review {
  const source = review.sources.find((s) => findQuote(s.text, line));
  if (!source) return review;
  const result = quoteLock({ field, value: line, quote: line }, source);
  if ("dropped" in result) return review;
  const items = review.items.filter((i) => i.field !== result.item.field || i.status !== "missing");
  return {
    ...withItems(review, [...items, result.item]),
    unused: review.unused.filter((u) => u !== line),
  };
}
