"use client";

import { useState } from "react";
import { questionsAsText, rememberAsked } from "@/lib/questions";
import { acceptNotice } from "@/lib/reply";
import { FIELDS } from "@/lib/fields";
import { MAX_TEXT, type Question, type Review } from "@/lib/types";
import { CopyButton } from "./CopyButton";

type Props = {
  review: Review;
  questions: Question[];
  busy: boolean;
  error: string;
  clearError: () => void;
  onChange: (r: Review) => void;
  onReply: (text: string) => Promise<boolean>;
  goToBrief: () => void;
};

export function QuestionsTab(props: Props) {
  const { review, questions, busy, error, clearError, onChange, onReply, goToBrief } = props;
  const [reply, setReply] = useState("");
  const [problem, setProblem] = useState("");
  const message = questionsAsText(questions);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reply.trim()) return setProblem("Paste the client's reply first.");
    if (reply.length > MAX_TEXT) return setProblem(`Please keep the reply under ${MAX_TEXT} characters.`);
    if (await onReply(reply)) setReply("");
  }

  return (
    <div>
      {questions.length ? (
        <>
          <h2 className="text-xl font-bold">Ask the client</h2>
          <p className="text-sm text-soft">The answers that change the work most come first.</p>
          <ol className="mt-3">
            {questions.map((q) => (
              <li key={q.id} className="flex gap-3 border-b border-line py-3 last:border-0">
                <span className="w-5 shrink-0 font-bold text-teal">{q.n}</span>
                <span className="min-w-0 break-words">
                  <span className="block text-sm font-semibold text-soft">{FIELDS[q.field].label}</span>
                  {q.text}
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-4">
            <CopyButton
              primary
              text={message}
              label="Copy questions"
              onCopied={() => onChange({ ...review, asked: rememberAsked(review.asked, questions) })}
            />
          </div>
        </>
      ) : (
        <div className="rounded-xl bg-mint p-5">
          <h2 className="text-xl font-bold">No open questions</h2>
          <p className="mt-1">Every point has an answer.</p>
          <button onClick={goToBrief} className="mt-3 rounded-lg bg-teal px-4 py-2 font-bold text-white">
            See the brief
          </button>
        </div>
      )}

      <form onSubmit={submit} noValidate className="mt-9">
        <h2 className="text-xl font-bold">
          <label htmlFor="reply">Paste the client&apos;s reply</label>
        </h2>
        <p className="text-sm text-soft">
          Numbered answers like &ldquo;1. 20 October 2027&rdquo; go to the matching question. Settled points
          stay as they are.
        </p>
        <textarea
          id="reply"
          rows={5}
          value={reply}
          aria-invalid={Boolean(problem || error)}
          aria-describedby="reply-error"
          onChange={(e) => {
            setReply(e.target.value);
            setProblem("");
            clearError();
          }}
          placeholder={"1. 20 October 2027\n2. A"}
          className="mt-2 block w-full resize-y rounded-xl border-2 border-line p-3 leading-relaxed placeholder:text-soft/80 focus:border-teal focus:outline-none"
        />
        <p id="reply-error" role="alert" className="mt-1 text-sm font-medium text-rust">
          {problem || error}
        </p>
        <button
          disabled={busy}
          className="mt-2 rounded-lg bg-teal px-4 py-2 font-bold text-white hover:bg-deep disabled:opacity-60"
        >
          {busy ? "Checking the reply" : "Add this reply"}
        </button>
      </form>

      {review.notices.length > 0 && (
        <section role="status" className="mt-6 rounded-xl bg-mint p-4">
          <h3 className="font-bold">What changed</h3>
          <ul className="mt-1 space-y-2">
            {review.notices.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-2 break-words">
                {n.text}
                {n.item && (
                  <button
                    onClick={() => onChange(acceptNotice(review, n.id))}
                    className="rounded border border-teal bg-white px-2 py-0.5 text-sm font-semibold text-teal"
                  >
                    {FIELDS[n.item.field].many ? "Add it" : "Use the new answer"}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
