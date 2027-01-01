"use client";

import { useState } from "react";
import { copyText } from "@/lib/storage";

type Props = { text: string; label: string; primary?: boolean; onCopied?: () => void };

export function CopyButton({ text, label, primary, onCopied }: Props) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");

  async function copy() {
    const ok = await copyText(text);
    setState(ok ? "done" : "failed");
    if (ok) onCopied?.();
    setTimeout(() => setState("idle"), 2500);
  }

  return (
    <button
      onClick={copy}
      aria-live="polite"
      className={`rounded-lg px-4 py-2 font-bold ${
        primary ? "bg-teal text-white hover:bg-deep" : "border border-line text-teal hover:bg-mint"
      }`}
    >
      {state === "done" ? "Copied" : state === "failed" ? "Copy failed, select the text" : label}
    </button>
  );
}
