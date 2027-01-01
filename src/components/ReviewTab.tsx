"use client";

import { useState } from "react";
import { fileLine } from "@/lib/edits";
import { FIELDS } from "@/lib/fields";
import { isOpen } from "@/lib/review";
import { FIELD_IDS, type FieldId, type Item, type Review } from "@/lib/types";
import { ItemRow } from "./ItemRow";

type Props = {
  review: Review;
  active: string | null;
  onPick: (id: string) => void;
  onChange: (r: Review) => void;
  goTo: (tab: "questions" | "brief") => void;
};

function UnusedLine({ line, onFile }: { line: string; onFile: (f: FieldId) => void }) {
  const [field, setField] = useState<FieldId>("features");
  return (
    <li className="border-b border-line py-3 last:border-0">
      <p className="break-words">&ldquo;{line}&rdquo;</p>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <select
          aria-label="Add this line as"
          value={field}
          onChange={(e) => setField(e.target.value as FieldId)}
          className="rounded-lg border border-line bg-white px-2 py-1.5"
        >
          {FIELD_IDS.map((f) => (
            <option key={f} value={f}>
              {FIELDS[f].label}
            </option>
          ))}
        </select>
        <button
          onClick={() => onFile(field)}
          className="rounded px-2 py-1.5 font-semibold text-teal hover:bg-mint"
        >
          Add to brief
        </button>
      </div>
    </li>
  );
}

export function ReviewTab({ review, active, onPick, onChange, goTo }: Props) {
  const open = review.items.filter(isOpen);
  const confirmed = review.items.filter((i) => i.status === "confirmed");
  const added = review.items.filter((i) => i.status === "added");

  const group = (title: string, note: string, items: Item[]) =>
    items.length > 0 && (
      <section className="mb-8">
        <h2 className="text-xl font-bold">
          {title} <span className="font-semibold text-soft">({items.length})</span>
        </h2>
        <p className="text-sm text-soft">{note}</p>
        <ul className="mt-1">
          {items.map((i) => (
            <ItemRow
              key={i.id}
              item={i}
              review={review}
              active={active === i.id}
              onPick={() => onPick(i.id)}
              onChange={onChange}
            />
          ))}
        </ul>
      </section>
    );

  return (
    <div>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-mint px-4 py-3">
        <p className="font-semibold">
          {open.length
            ? `${open.length} ${open.length === 1 ? "point needs" : "points need"} the client's answer.`
            : "Nothing is open. The brief is ready to share."}
        </p>
        <button
          onClick={() => goTo(open.length ? "questions" : "brief")}
          className="rounded-lg bg-teal px-4 py-2 font-bold text-white hover:bg-deep"
        >
          {open.length ? "See the questions" : "See the brief"}
        </button>
      </div>

      {group("Confirmed", "Each one has the client's own words as proof.", confirmed)}
      {group("Unclear or missing", "Nothing here is treated as a fact in the brief.", open)}
      {group("Added by you", "Your details, kept apart from what the client said.", added)}

      {review.unused.length > 0 && (
        <section className="mb-8">
          <h2 className="text-xl font-bold">Lines we could not place</h2>
          <p className="text-sm text-soft">Read these yourself. They are not in the brief yet.</p>
          <ul className="mt-1">
            {review.unused.map((line) => (
              <UnusedLine key={line} line={line} onFile={(f) => onChange(fileLine(review, line, f))} />
            ))}
          </ul>
        </section>
      )}

      {review.dropped > 0 && (
        <p className="text-sm text-soft">
          {review.dropped} AI {review.dropped === 1 ? "suggestion was" : "suggestions were"} dropped because
          the words are not in the message.
        </p>
      )}
    </div>
  );
}
