"use client";

import { useRef, useState } from "react";
import { getQuestions } from "@/lib/questions";
import { isOpen } from "@/lib/review";
import type { Review } from "@/lib/types";
import { BriefTab } from "./BriefTab";
import { MessagePanel } from "./MessagePanel";
import { QuestionsTab } from "./QuestionsTab";
import { ReviewTab } from "./ReviewTab";

const TABS = ["review", "questions", "brief"] as const;
type Tab = (typeof TABS)[number];

type Props = {
  review: Review;
  busy: boolean;
  error: string;
  clearError: () => void;
  onChange: (r: Review) => void;
  onReply: (text: string) => Promise<boolean>;
};

export function Workspace({ review, busy, error, clearError, onChange, onReply }: Props) {
  const [tab, setTab] = useState<Tab>("review");
  const [active, setActive] = useState<string | null>(null);
  const tabRefs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const questions = getQuestions(review.items, review.asked);
  const open = review.items.filter(isOpen).length;
  const names: Record<Tab, string> = {
    review: `Review (${open} open)`,
    questions: `Questions (${questions.length})`,
    brief: "Brief",
  };

  function pick(id: string, from: "message" | "list") {
    setActive(id);
    if (from === "message") setTab("review");
    const target = from === "message" ? `item-${id}` : `mark-${id}`;
    requestAnimationFrame(() =>
      document.getElementById(target)?.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  }

  function onKey(e: React.KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = TABS[(TABS.indexOf(tab) + step + TABS.length) % TABS.length];
    setTab(next);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="grid gap-8 pt-8 lg:grid-cols-[5fr_7fr]">
      <MessagePanel review={review} active={active} onPick={(id) => pick(id, "message")} />

      <section className="min-w-0">
        {review.warning && (
          <p role="status" className="mb-4 rounded-lg bg-sand px-4 py-3 text-sm font-medium text-rust">
            {review.warning}
          </p>
        )}

        <div
          role="tablist"
          aria-label="Brief steps"
          onKeyDown={onKey}
          className="flex gap-1 border-b border-line"
        >
          {TABS.map((t) => (
            <button
              key={t}
              ref={(el) => {
                tabRefs.current[t] = el;
              }}
              role="tab"
              id={`tab-${t}`}
              aria-selected={tab === t}
              aria-controls="panel"
              tabIndex={tab === t ? 0 : -1}
              onClick={() => setTab(t)}
              className={`-mb-px rounded-t-lg border-b-3 px-3 py-2.5 text-sm font-bold sm:px-4 sm:text-base ${
                tab === t ? "border-teal text-deep" : "border-transparent text-soft hover:text-deep"
              }`}
            >
              {names[t]}
            </button>
          ))}
        </div>

        <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`} className="pt-5">
          {tab === "review" && (
            <ReviewTab
              review={review}
              active={active}
              onPick={(id) => pick(id, "list")}
              onChange={onChange}
              goTo={setTab}
            />
          )}
          {tab === "questions" && (
            <QuestionsTab
              review={review}
              questions={questions}
              busy={busy}
              error={error}
              clearError={clearError}
              onChange={onChange}
              onReply={onReply}
              goToBrief={() => setTab("brief")}
            />
          )}
          {tab === "brief" && (
            <BriefTab key={`${review.title}|${review.notes}`} review={review} onChange={onChange} />
          )}
        </div>
      </section>
    </div>
  );
}
