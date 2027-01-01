"use client";

import { useState } from "react";
import { editItem, markUnclear, removeItem } from "@/lib/edits";
import { FIELDS } from "@/lib/fields";
import type { Item, Review } from "@/lib/types";

export const BADGE = {
  confirmed: { text: "Confirmed", style: "bg-mint text-teal" },
  unclear: { text: "Unclear", style: "bg-sand text-rust" },
  missing: { text: "Missing", style: "border border-rust text-rust" },
  added: { text: "Added by you", style: "bg-lilac text-plum" },
};

const ACTION = "rounded px-2 py-1 text-sm font-semibold text-teal hover:bg-mint";

type Props = {
  item: Item;
  review: Review;
  active?: boolean;
  onPick?: () => void;
  onChange: (r: Review) => void;
};

export function ItemRow({ item, review, active, onPick, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const label = FIELDS[item.field].label;
  const badge = BADGE[item.status];
  const source = review.sources.findIndex((s) => s.id === item.quote?.source);

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (value.trim()) onChange(editItem(review, item.id, value));
    setEditing(false);
  }

  return (
    <li
      id={`item-${item.id}`}
      className={`border-b border-line py-3.5 last:border-0 ${active ? "-mx-3 rounded-lg bg-mint px-3" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-sm font-semibold text-soft">{label}</span>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.style}`}>{badge.text}</span>
      </div>

      {editing ? (
        <form onSubmit={save} className="mt-2 flex flex-wrap gap-2">
          <input
            autoFocus
            aria-label={`New text for ${label}`}
            value={value}
            maxLength={1000}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
            className="min-w-0 flex-1 basis-60 rounded-lg border-2 border-line px-3 py-2 focus:border-teal focus:outline-none"
          />
          <button className="rounded-lg bg-teal px-4 py-2 font-semibold text-white">Save</button>
          <button type="button" onClick={() => setEditing(false)} className={ACTION}>
            Cancel
          </button>
        </form>
      ) : (
        <p className="mt-1 text-lg leading-snug font-semibold break-words">
          {item.status === "missing" ? "To be confirmed" : item.value}
        </p>
      )}

      {item.quote && (
        <p className="mt-1 text-sm break-words text-soft">
          {item.status === "added" ? "You changed this. " : ""}
          Client wrote{source > 0 ? ` in reply ${source}` : ""}:{" "}
          {onPick ? (
            <button
              onClick={onPick}
              className="text-left text-ink underline decoration-line underline-offset-3"
            >
              &ldquo;{item.quote.text}&rdquo;
            </button>
          ) : (
            <span className="text-ink">&ldquo;{item.quote.text}&rdquo;</span>
          )}
        </p>
      )}

      {item.status === "unclear" && item.reason && <p className="mt-1 text-sm text-rust">{item.reason}</p>}
      {item.status === "unclear" && item.readings && (
        <ul className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          {item.readings.map((r, i) => (
            <li key={r} className="rounded-lg bg-sand px-3 py-2">
              <b>{i ? "B" : "A"}</b> {r}
            </li>
          ))}
        </ul>
      )}

      {!editing && (
        <div className="mt-1.5 -ml-2 flex flex-wrap gap-1">
          <button
            aria-label={`${item.status === "missing" ? "Fill in" : "Edit"} ${label}`}
            onClick={() => {
              setValue(item.value);
              setEditing(true);
            }}
            className={ACTION}
          >
            {item.status === "missing" ? "Fill in" : "Edit"}
          </button>
          {item.status === "confirmed" && (
            <button
              aria-label={`Mark ${label} as unclear`}
              onClick={() => onChange(markUnclear(review, item.id))}
              className={ACTION}
            >
              Mark as unclear
            </button>
          )}
          <button
            aria-label={`Remove ${label}`}
            onClick={() => onChange(removeItem(review, item.id))}
            className={ACTION}
          >
            {item.status === "missing" ? "Not needed" : "Remove"}
          </button>
        </div>
      )}
    </li>
  );
}
