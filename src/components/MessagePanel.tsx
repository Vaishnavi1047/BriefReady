import { Fragment } from "react";
import type { Item, Review } from "@/lib/types";

const MARK = {
  confirmed: "bg-[#c9ebe9] hover:bg-[#aaddda]",
  unclear: "bg-[#fbd9b5] hover:bg-[#f7c48d]",
  added: "bg-[#ddd6f3] hover:bg-[#cbc0ec]",
  missing: "",
};

type Mark = { start: number; end: number; item: Item };

function marksFor(items: Item[], source: string) {
  const all: Mark[] = items
    .filter((i) => i.quote?.source === source)
    .map((i) => ({ start: i.quote!.start, end: i.quote!.end, item: i }))
    .sort((a, b) => a.start - b.start || b.end - a.end);
  const out: Mark[] = [];
  for (const m of all) {
    const prev = out.at(-1);
    if (!prev || m.start >= prev.end) out.push(m);
  }
  return out;
}

type Props = { review: Review; active: string | null; onPick: (id: string) => void };

export function MessagePanel({ review, active, onPick }: Props) {
  return (
    <aside className="lg:sticky lg:top-5 lg:max-h-[calc(100vh-2.5rem)] lg:self-start lg:overflow-y-auto">
      {review.sources.map((s, n) => {
        const marks = marksFor(review.items, s.id);
        let at = 0;
        return (
          <div key={s.id} className={n ? "mt-6" : ""}>
            <h2 className="font-bold">{n ? `Client's reply ${n}` : "Client's message"}</h2>
            <p className="mt-2 rounded-xl border border-line p-4 leading-8 break-words whitespace-pre-wrap">
              {marks.map((m) => {
                const plain = s.text.slice(at, m.start);
                at = m.end;
                return (
                  <Fragment key={m.item.id}>
                    {plain}
                    <button
                      id={`mark-${m.item.id}`}
                      onClick={() => onPick(m.item.id)}
                      title={m.item.status}
                      className={`inline rounded px-1 py-0.5 text-left ${MARK[m.item.status]} ${
                        active === m.item.id ? "ring-2 ring-deep" : ""
                      }`}
                    >
                      {s.text.slice(m.start, m.end)}
                    </button>
                  </Fragment>
                );
              })}
              {s.text.slice(at)}
            </p>
          </div>
        );
      })}
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">
        <span>
          <span className="mr-1.5 inline-block size-3 rounded-sm bg-[#c9ebe9] align-[-1px]" />
          Confirmed
        </span>
        <span>
          <span className="mr-1.5 inline-block size-3 rounded-sm bg-[#fbd9b5] align-[-1px]" />
          Unclear
        </span>
        <span>Click a phrase to see what it became.</span>
      </p>
    </aside>
  );
}
