const MONTH =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const YEAR = "(?:,?\\s*(?:20)\\d{2})?";

export const EXACT_DATE = new RegExp(
  [
    `\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MONTH}\\b${YEAR}`,
    `\\b${MONTH}\\s+\\d{1,2}(?:st|nd|rd|th)?\\b(?!\\s*(?:pages?|%))${YEAR}`,
    "\\b20\\d{2}-\\d{1,2}-\\d{1,2}\\b",
    "\\b\\d{1,2}[/.-]\\d{1,2}[/.-](?:20)?\\d{2}\\b",
  ].join("|"),
  "gi",
);

const EVENT =
  "diwali|holi|eid|christmas|xmas|new year|navratri|dussehra|rakhi|puja|pongal|onam|summer|winter|monsoon|the (?:season|event|launch|opening|wedding|festival|exams?)";
const DAY = "monday|tuesday|wednesday|thursday|friday|saturday|sunday|tomorrow|tonight|today";
const NUM = "\\d+(?:\\s*(?:-|to)\\s*\\d+)?|a|an|one|two|three|four|five|six|seven|eight|ten|couple of|few";

export const RELATIVE_DATE = new RegExp(
  [
    `\\b(?:within|in)\\s+(?:the next\\s+)?(?:a\\s+)?(?:${NUM})\\s+(?:days?|weeks?|months?)\\b`,
    `\\b(?:by|before|around|until|till)\\s+(?:the\\s+)?(?:end of\\s+)?(?:(?:next|this)\\s+)?(?:${DAY}|${EVENT}|weekend|week|month|year)\\b`,
    "\\b(?:end of\\s+)?(?:next|this)\\s+(?:week|month|weekend|year|quarter)\\b",
    `\\b(?:by|before|end of|early|mid|late|in)\\s+(?:${MONTH})\\b(?!\\s*\\d)`,
    `\\b(?:${NUM})\\s+(?:days?|weeks?|months?)\\b(?!\\s+(?:old|ago|of support|free|experience))`,
    `\\b(?:${DAY})\\b`,
  ].join("|"),
  "gi",
);

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function dateProblem(text: string): string | null {
  const iso = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  const slash = text.match(/\b(\d{1,2})[/.-](\d{1,2})[/.-](?:20)?(\d{2})\b/);
  let day: number;
  let month: number;
  let year = 2028;

  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (slash) {
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    year = 2000 + Number(slash[3]);
    if (a <= 12 && b <= 12 && a !== b) return "Day and month could be either way round.";
    day = a > 12 ? a : b;
    month = a > 12 ? b : a;
  } else {
    const name = text.toLowerCase().match(new RegExp(`\\b${MONTH}\\b`));
    const num = text.match(/\d{1,2}(?!\d)/);
    if (!name || !num) return null;
    month = MONTHS.indexOf(name[0].slice(0, 3)) + 1;
    day = Number(num[0]);
    const y = text.match(/\b20\d{2}\b/);
    if (y) year = Number(y[0]);
  }

  const valid = month >= 1 && month <= 12 && day >= 1 && day <= new Date(year, month, 0).getDate();
  return valid ? null : "This date does not exist in the calendar.";
}

export function hasExactDate(text: string) {
  return new RegExp(EXACT_DATE.source, "i").test(text);
}
