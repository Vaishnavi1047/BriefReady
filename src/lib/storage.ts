import { reviewSchema, type Review } from "./types";

const KEY = "briefready:review";

export function loadReview(): Review | null {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? reviewSchema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function saveReview(review: Review | null) {
  try {
    if (review) localStorage.setItem(KEY, JSON.stringify(review));
    else localStorage.removeItem(KEY);
  } catch {
    return;
  }
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  }
}
