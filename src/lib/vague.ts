import type { FieldId } from "./types";

type VagueTerm = {
  re: RegExp;
  field: FieldId;
  readings: [string, string];
};

export const VAGUE_TERMS: VagueTerm[] = [
  {
    re: /\bmodern\b/i,
    field: "style",
    readings: ["a fresh, up-to-date look", "built with newer technology"],
  },
  {
    re: /\b(?:simple|basic)\b/i,
    field: "style",
    readings: ["few pages and features", "a plain look, with full features"],
  },
  {
    re: /\b(?:clean|minimal|minimalist|minimalistic)\b(?! up)/i,
    field: "style",
    readings: ["lots of white space and few colours", "very little text on each page"],
  },
  {
    re: /\b(?:professional|classy|elegant)\b/i,
    field: "style",
    readings: ["a formal, corporate look", "custom design rather than a template"],
  },
  {
    re: /\b(?:premium|luxury|high[- ]end)\b/i,
    field: "style",
    readings: ["a rich look with large photos", "custom design and animation"],
  },
  {
    re: /\b(?:(?<!nothing )attractive|beautiful|nice|cool|stylish|eye[- ]catching|colou?rful|trustworthy|unique|creative|fancy|classic|impressive|engaging|sleek|futuristic|cute|vibrant|fresh[- ]looking|good[- ]looking|good design|achha|accha|acha|sundar)\b/i,
    field: "style",
    readings: ["match our existing brand", "a new look that you propose"],
  },
  {
    re: /\b(?:user[- ]friendly|easy to use)\b/i,
    field: "style",
    readings: ["works well for people new to websites", "takes very few steps to finish a task"],
  },
  {
    re: /\b(?:dynamic|interactive)\b/i,
    field: "style",
    readings: ["has animation and movement", "content we can update ourselves"],
  },
  {
    re: /\b(?:as soon as possible|asap|urgent(?:ly)?|quick(?:ly)?|immediately|(?:it|this|done|ready) fast|right away|jaldi|(?<!how )soon)\b/i,
    field: "deadline",
    readings: ["there is a fixed date we must meet", "no fixed date, just without delay"],
  },
  {
    re: /\b(?:load(?:s|ing)? (?:fast|quickly)|fast(?:[- ]loading)? (?:website|site))\b/i,
    field: "tech",
    readings: ["feels quick on a normal phone", "must meet a measured speed score"],
  },
  {
    re: /\b(?:scalable)\b/i,
    field: "tech",
    readings: ["handles more visitors later", "easy to add more features later"],
  },
  {
    re: /\b(?:secure)\b/i,
    field: "tech",
    readings: ["normal login and HTTPS protection", "a formal security check is needed"],
  },
  {
    re: /\b(?:cheap(?:ly)?|affordable|low[- ]budget|budget[- ]friendly|reasonable (?:price|budget|cost)|budget (?:is )?(?:kam|low|tight|small|limited)|kam budget|paise kam)\b/i,
    field: "budget",
    readings: ["there is a fixed upper limit", "send a quote and we will decide"],
  },
  {
    re: /\b(?:budget (?:is )?(?:flexible|open|unlimited|no issue)|good money)\b/i,
    field: "budget",
    readings: ["there is a usual range in mind", "send a quote and we will decide"],
  },
  {
    re: /\b(?:a few|few|some|several|multiple) pages\b/i,
    field: "pages",
    readings: ["3 to 4 pages", "5 to 8 pages"],
  },
  {
    re: /(?:\betc\b|\band so on\b|\busual (?:stuff|things|features)\b|\ball (?:the )?(?:basic|usual|standard) (?:stuff|things|features)\b)/i,
    field: "features",
    readings: ["only what is listed", "more features, which we will list"],
  },
  {
    re: /\b(?:something |site |website )?(?:like|similar to) (?:Amazon|Flipkart|Zomato|Swiggy|Uber|Ola|Airbnb|Netflix|Instagram|Facebook|YouTube|LinkedIn|Myntra|Meesho|Apple|Google|Shopify)\b/i,
    field: "features",
    readings: ["the same look and feel", "the same main features"],
  },
];

export const HEDGE =
  /\b(?:maybe|may be|perhaps|possibly|probably|might|if possible|if you can|not sure|i think|i guess|could be|ideally|shayad|ho sake to|nice to have|optional)\b/i;

export const APPROX = /(?:\b(?:around|about|approx(?:imately)?\.?|roughly|nearly|almost|lagbhag)|~)\s*$/i;

export function vagueIn(text: string, field?: FieldId) {
  return VAGUE_TERMS.find((t) => (!field || t.field === field) && t.re.test(text));
}
