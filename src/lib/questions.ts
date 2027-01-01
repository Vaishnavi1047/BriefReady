import { FIELDS } from "./fields";
import { isOpen } from "./review";
import { MAX_QUESTIONS, type Asked, type Item, type Question } from "./types";

function wording(item: Item): string {
  const said = item.quote ? `You wrote \u201c${item.quote.text}\u201d. ` : "";
  if (item.status === "missing") return FIELDS[item.field].question;
  if (item.readings) {
    return `${said}Do you mean (A) ${item.readings[0]}, or (B) ${item.readings[1]}?`;
  }
  switch (item.field) {
    case "deadline":
      return `${said}What exact date is that?`;
    case "budget":
      return `${said}What is the most you want to spend?`;
    case "pages":
      return `${said}How many pages exactly?`;
    default:
      return `${said}Should we include this, yes or no?`;
  }
}

export function getQuestions(items: Item[], asked: Asked[] = []): Question[] {
  const settled = new Set(items.filter((i) => !isOpen(i)).map((i) => i.field));
  const perField = new Map<string, number>();

  const picked = items
    .filter(isOpen)
    .map((i) => ({
      id: i.id,
      field: i.field,
      phrase: i.quote?.text ?? null,
      text: wording(i),
      readings: i.readings,
      score:
        FIELDS[i.field].weight +
        (i.status === "unclear" ? 3 : 0) -
        (settled.has(i.field) && i.field !== "features" ? 40 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .filter((q) => {
      const n = (perField.get(q.field) ?? 0) + 1;
      perField.set(q.field, n);
      return n <= 2;
    })
    .slice(0, MAX_QUESTIONS);

  let next = asked.length;
  return picked
    .map((q) => {
      const at = asked.findIndex((a) => a.field === q.field && a.phrase === q.phrase);
      return { ...q, n: at >= 0 ? at + 1 : ++next };
    })
    .sort((a, b) => a.n - b.n);
}

export function rememberAsked(asked: Asked[], questions: Question[]): Asked[] {
  const fresh = questions.filter((q) => q.n > asked.length);
  return [...asked, ...fresh.map(({ field, phrase }) => ({ field, phrase }))];
}

export function questionsAsText(questions: Question[]) {
  if (!questions.length) return "";
  const lines = questions.map((q) => `${q.n}. ${q.text}`);
  return [
    "Hi, thanks for the details. Before we start, could you please answer these?",
    "",
    ...lines,
    "",
    "You can reply with just the number and your answer.",
  ].join("\n");
}
