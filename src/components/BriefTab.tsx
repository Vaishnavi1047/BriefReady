"use client";

import { useState } from "react";
import { briefAsText, checklist, itemText } from "@/lib/brief";
import { addItem } from "@/lib/edits";
import { FIELDS } from "@/lib/fields";
import { isOpen } from "@/lib/review";
import { FIELD_IDS, type FieldId, type Review } from "@/lib/types";
import { CopyButton } from "./CopyButton";
import { ItemRow } from "./ItemRow";

const INPUT = "rounded-lg border-2 border-line px-3 py-2 focus:border-teal focus:outline-none";

export function BriefTab({ review, onChange }: { review: Review; onChange: (r: Review) => void }) {
  const [field, setField] = useState<FieldId>("features");
  const [value, setValue] = useState("");
  const [problem, setProblem] = useState("");
  const [title, setTitle] = useState(review.title);
  const [notes, setNotes] = useState(review.notes);

  const open = review.items.filter(isOpen).length;
  const current = { ...review, title: title.trim() || "Project brief", notes };
  const markdown = briefAsText(current, "markdown");

  function download() {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "project-brief.md";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return setProblem("Write the detail you want to add.");
    onChange(addItem(current, field, value));
    setValue("");
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <CopyButton primary text={briefAsText(current, "text")} label="Copy brief" />
        <CopyButton text={markdown} label="Copy as Markdown" />
        <button
          onClick={download}
          className="rounded-lg border border-line px-4 py-2 font-bold text-teal hover:bg-mint"
        >
          Download
        </button>
      </div>

      <p className="mt-4 text-sm font-semibold text-rust">
        {open ? `Draft. ${open} ${open === 1 ? "point is" : "points are"} still to be confirmed.` : ""}
      </p>

      <label className="mt-4 block text-sm font-semibold text-soft" htmlFor="title">
        Title
      </label>
      <input
        id="title"
        value={title}
        maxLength={200}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={() => current.title !== review.title && onChange(current)}
        className={`mt-1 w-full text-xl font-bold ${INPUT}`}
      />

      <h2 className="mt-8 text-xl font-bold">Details</h2>
      {review.items.length ? (
        <ul>
          {review.items.map((i) => (
            <ItemRow key={i.id} item={i} review={current} onChange={onChange} />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-soft">You removed every line. Add one below, or use Undo at the top.</p>
      )}

      <form onSubmit={add} noValidate className="mt-4 rounded-xl bg-mint p-4">
        <p className="font-semibold">Add a detail yourself</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <select
            aria-label="Type of detail"
            value={field}
            onChange={(e) => setField(e.target.value as FieldId)}
            className={`bg-white ${INPUT}`}
          >
            {FIELD_IDS.map((f) => (
              <option key={f} value={f}>
                {FIELDS[f].label}
              </option>
            ))}
          </select>
          <input
            aria-label="Detail to add"
            value={value}
            maxLength={1000}
            onChange={(e) => {
              setValue(e.target.value);
              setProblem("");
            }}
            className={`min-w-0 flex-1 basis-52 bg-white ${INPUT}`}
          />
          <button className="rounded-lg bg-teal px-4 py-2 font-bold text-white">Add</button>
        </div>
        <p role="alert" className="mt-1 text-sm font-medium text-rust">
          {problem}
        </p>
      </form>

      <h2 className="mt-8 text-xl font-bold">Deliverables checklist</h2>
      <ul className="mt-2 space-y-2">
        {checklist(review.items).map((i) => (
          <li key={i.id} className="flex gap-3">
            <span
              aria-hidden
              className={`mt-1 size-4 shrink-0 rounded border-2 ${isOpen(i) ? "border-dashed border-rust" : "border-teal"}`}
            />
            <span className={`min-w-0 break-words ${isOpen(i) ? "text-rust" : ""}`}>
              <b>{FIELDS[i.field].label}:</b> {itemText(i)}
            </span>
          </li>
        ))}
      </ul>

      <label className="mt-8 block text-xl font-bold" htmlFor="notes">
        Notes for your team
      </label>
      <textarea
        id="notes"
        rows={4}
        value={notes}
        maxLength={5000}
        onChange={(e) => setNotes(e.target.value)}
        onBlur={() => notes !== review.notes && onChange(current)}
        className={`mt-2 w-full ${INPUT}`}
      />
    </div>
  );
}
