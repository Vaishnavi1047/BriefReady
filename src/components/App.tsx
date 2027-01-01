"use client";

import { useEffect, useRef, useState } from "react";
import { mergeReply } from "@/lib/reply";
import { buildReview, foundNothing } from "@/lib/review";
import { loadReview, saveReview } from "@/lib/storage";
import { reviewSchema, type Review } from "@/lib/types";
import { RequestForm } from "./RequestForm";
import { Workspace } from "./Workspace";

const OFFLINE =
  "We could not reach the server, so this was checked in your browser with built-in rules only.";

class BadRequest extends Error {}

async function post(url: string, body: unknown): Promise<Review> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(40000),
  });
  const data = await res.json().catch(() => null);
  if (res.status === 400) throw new BadRequest(data?.error ?? "Please check the text and try again.");
  return reviewSchema.parse(data);
}

export function App({ aiHost }: { aiHost: string | null }) {
  const [review, setReview] = useState<Review | null>(null);
  const [past, setPast] = useState<Review[]>([]);
  const [last, setLast] = useState<Review | null>(null);
  const [draft, setDraft] = useState("");
  const [useAi, setUseAi] = useState(Boolean(aiHost));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const running = useRef(false);

  useEffect(() => {
    setReview(loadReview());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) saveReview(review);
  }, [review, ready]);

  function update(next: Review) {
    if (review) setPast((p) => [...p.slice(-29), review]);
    setReview(next);
  }

  function undo() {
    const previous = past.at(-1);
    if (!previous) return;
    setPast((p) => p.slice(0, -1));
    setReview(previous);
  }

  async function run(online: () => Promise<Review>, local: () => Review) {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      return await online();
    } catch (e) {
      if (e instanceof BadRequest) {
        setError(e.message);
        return null;
      }
      return local();
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  async function submitRequest(text: string) {
    const next = await run(
      () => post("/api/review", { text, useAi }),
      () => buildReview(text, null, OFFLINE),
    );
    if (!next) return;
    if (foundNothing(next)) {
      setError(
        "We could not find any project details in this message. Paste the part where the client says what they want, for example \u201cI need a website for my shop\u201d.",
      );
      return;
    }
    setPast([]);
    setReview(next);
    window.scrollTo({ top: 0 });
  }

  async function submitReply(reply: string) {
    if (!review) return false;
    const next = await run(
      () => post("/api/reply", { review, reply, useAi }),
      () => mergeReply(review, reply, null, OFFLINE),
    );
    if (!next) return false;
    update(next);
    return true;
  }

  function startOver() {
    setLast(review);
    setDraft(review?.sources[0].text ?? "");
    setReview(null);
    setPast([]);
    setError("");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <p className="text-xl font-extrabold tracking-tight text-deep">BriefReady</p>
          {review && (
            <div className="flex gap-2">
              <button
                onClick={undo}
                disabled={!past.length}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-teal hover:bg-mint disabled:opacity-40"
              >
                Undo
              </button>
              <button
                onClick={startOver}
                className="rounded-lg border border-line px-3 py-2 text-sm font-semibold hover:bg-mint"
              >
                New message
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16">
        {!ready ? (
          <p className="py-20 text-soft">Loading</p>
        ) : review ? (
          <Workspace
            review={review}
            busy={busy}
            error={error}
            clearError={() => setError("")}
            onChange={update}
            onReply={submitReply}
          />
        ) : (
          <RequestForm
            text={draft}
            setText={(t) => {
              setDraft(t);
              setError("");
            }}
            aiHost={aiHost}
            useAi={useAi}
            setUseAi={setUseAi}
            busy={busy}
            error={error}
            onSubmit={submitRequest}
            onRestore={last ? () => setReview(last) : undefined}
            onError={setError}
          />
        )}
      </main>
    </div>
  );
}
