import { readFileSync } from "node:fs";
import { buildReview } from "../src/lib/review";

type Label = { field: string; status: string; phrase: string };
type Sample = { id: number; kind: string; text: string; stated: Label[] };

const verbose = process.argv.includes("--verbose");

function run(file: string) {
  const samples: Sample[] = JSON.parse(readFileSync(new URL(`../data/${file}`, import.meta.url), "utf8"));

  let total = 0;
  let found = 0;
  let confirmed = 0;
  let unproven = 0;
  let extra = 0;

  for (const s of samples) {
    const review = buildReview(s.text);
    const items = review.items.filter((i) => i.quote);
    const hit = (l: Label) =>
      items.find((i) => {
        const at = s.text.indexOf(l.phrase);
        const sameField = i.field === l.field || (l.field === "pages" && i.field === "page_names");
        return (
          sameField && i.status === l.status && i.quote!.start < at + l.phrase.length && i.quote!.end > at
        );
      });

    for (const l of s.stated) {
      total++;
      if (hit(l)) found++;
      else if (verbose) console.log(`#${s.id} missed  ${l.status} ${l.field}: ${l.phrase}`);
    }
    for (const i of items.filter((x) => x.status === "confirmed")) {
      confirmed++;
      if (s.text.slice(i.quote!.start, i.quote!.end) !== i.quote!.text) unproven++;
      const labelled = s.stated.some((l) => {
        const at = s.text.indexOf(l.phrase);
        return l.status === "confirmed" && i.quote!.start < at + l.phrase.length && i.quote!.end > at;
      });
      if (!labelled) {
        extra++;
        if (verbose) console.log(`#${s.id} extra   ${i.field}: ${i.quote!.text}`);
      }
    }
  }

  console.log(`\n${file}`);
  console.log(`Messages                           ${samples.length}`);
  console.log(
    `Stated details found               ${found}/${total} (${((found / total) * 100).toFixed(1)}%)`,
  );
  console.log(`Confirmed items                    ${confirmed}`);
  console.log(`Confirmed without a real quote     ${unproven}`);
  console.log(`Confirmed but not in our labels    ${extra}`);
}

run("samples.json");
run("second-set.json");
run("blind.json");
