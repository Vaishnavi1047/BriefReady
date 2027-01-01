import { FIELDS } from "./fields";
import { getQuestions } from "./questions";
import { isOpen } from "./review";
import { FIELD_IDS, type FieldId, type Item, type Review } from "./types";

export const TBC = "To be confirmed";

export function checklist(items: Item[]) {
  const wanted: FieldId[] = [
    "pages",
    "page_names",
    "features",
    "payment",
    "content",
    "tech",
    "hosting",
    "done",
  ];
  return items.filter((i) => wanted.includes(i.field));
}

export function itemText(item: Item) {
  if (item.status === "missing") return TBC;
  if (item.status === "unclear") return `${TBC} (client wrote \u201c${item.quote?.text ?? item.value}\u201d)`;
  if (item.status === "added") return `${item.value} (added by us, not confirmed by the client)`;
  return item.value;
}

export function briefAsText(review: Review, format: "text" | "markdown") {
  const md = format === "markdown";
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  const head = (s: string) => (md ? `## ${s}` : s.toUpperCase());
  const lines: string[] = [md ? `# ${clean(review.title)} (Draft)` : `${clean(review.title)} (DRAFT)`, ""];

  lines.push(head("Details"));
  for (const field of FIELD_IDS) {
    const group = review.items.filter((i) => i.field === field);
    if (!group.length) continue;
    const label = FIELDS[field].label;
    for (const item of group) {
      const proof =
        item.status === "confirmed" && item.quote ? ` [client: \u201c${clean(item.quote.text)}\u201d]` : "";
      lines.push(`- ${md ? `**${label}:**` : `${label}:`} ${clean(itemText(item))}${proof}`);
    }
  }

  lines.push("", head("Deliverables checklist"));
  for (const item of checklist(review.items)) {
    lines.push(`- [ ] ${FIELDS[item.field].label}: ${clean(itemText(item))}`);
  }

  const questions = getQuestions(review.items, review.asked);
  if (questions.length) {
    lines.push("", head("Open questions for the client"));
    questions.forEach((q) => lines.push(`${q.n}. ${q.text}`));
  }
  if (review.notes.trim()) lines.push("", head("Our notes"), review.notes.trim());

  const open = review.items.filter(isOpen).length;
  lines.push(
    "",
    open ? `Draft. ${open} points still need the client's answer.` : "Draft until the client agrees.",
  );
  return lines.join("\n");
}
