import { describe, expect, it } from "vitest";
import { getQuestions } from "@/lib/questions";
import { acceptNotice, mergeReply } from "@/lib/reply";
import { buildReview } from "@/lib/review";
import type { FieldId, Review } from "@/lib/types";

const start = () =>
  buildReview("Need a modern website for my bakery. 4 pages and a photo gallery. Live before Diwali.");
const get = (r: Review, f: FieldId) => r.items.filter((i) => i.field === f);
const number = (r: Review, f: FieldId) => getQuestions(r.items, r.asked).find((q) => q.field === f)!.n;

describe("reply merge", () => {
  it("fills only the answered field", () => {
    const before = start();
    const after = mergeReply(before, `${number(before, "deadline")}. 20 October 2027`);
    expect(get(after, "deadline")).toHaveLength(1);
    expect(get(after, "deadline")[0]).toMatchObject({ status: "confirmed", value: "20 October 2027" });
    const others = (r: Review) => r.items.filter((i) => i.field !== "deadline");
    expect(others(after)).toEqual(others(before));
  });

  it("uses the client's pick for a vague word", () => {
    const before = start();
    const after = mergeReply(before, `${number(before, "style")}) b`);
    expect(get(after, "style")[0].status).toBe("confirmed");
    expect(get(after, "style")[0].value).toContain("newer technology");
  });

  it("keeps a field open when the answer is not an answer", () => {
    const before = start();
    for (const a of ["not sure", "you decide", "next month"]) {
      const after = mergeReply(before, `${number(before, "deadline")}. ${a}`);
      expect(get(after, "deadline")[0].status).toBe("unclear");
    }
  });

  it("reads answers written as normal sentences", () => {
    const after = mergeReply(
      start(),
      "Budget is 40k and we need it by 20 October 2027. My brother will send the photos.",
    );
    for (const f of ["budget", "deadline", "content"] as const)
      expect(get(after, f)[0].status).toBe("confirmed");
  });

  it("does not overwrite a settled field, but offers the change", () => {
    const after = mergeReply(start(), "Please make it 6 pages");
    expect(get(after, "pages")[0].value).toBe("4 pages");
    const notice = after.notices.find((n) => n.item)!;
    expect(get(acceptNotice(after, notice.id), "pages")[0].value).toBe("6 pages");
  });

  it("offers a new feature from the reply", () => {
    const after = mergeReply(start(), "Also we need a blog");
    const notice = after.notices.find((n) => n.item?.field === "features")!;
    expect(get(acceptNotice(after, notice.id), "features")).toHaveLength(2);
  });

  it("changes nothing when the same reply is added twice", () => {
    const before = start();
    const once = mergeReply(before, `${number(before, "deadline")}. 20 October 2027`);
    const twice = mergeReply(once, `${number(before, "deadline")}. 20 October 2027`);
    expect(twice.items).toEqual(once.items);
    expect(twice.sources).toHaveLength(2);
  });

  it("keeps question numbers stable between replies", () => {
    const before = start();
    const budget = number(before, "budget");
    const once = mergeReply(before, `${number(before, "deadline")}. 20 October 2027`);
    expect(number(once, "budget")).toBe(budget);
    const twice = mergeReply(once, `${budget}. Rs 45,000`);
    expect(get(twice, "budget")[0]).toMatchObject({ status: "confirmed", value: "Rs 45,000" });
  });

  it("says so when a number matches no question", () => {
    expect(mergeReply(start(), "42. blue").notices.some((n) => n.text.includes("Answer 42"))).toBe(true);
  });

  it("splits a list of features", () => {
    const before = buildReview("Build a modern website quickly");
    const after = mergeReply(
      before,
      `${number(before, "features")}. booking, photo gallery and a contact form`,
    );
    expect(get(after, "features").map((i) => i.value)).toEqual([
      "Booking",
      "Photo gallery",
      "A contact form",
    ]);
  });
});
