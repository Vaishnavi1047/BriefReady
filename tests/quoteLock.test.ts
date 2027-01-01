import { describe, expect, it } from "vitest";
import { quoteLock } from "@/lib/quoteLock";
import type { FieldId } from "@/lib/types";

const check = (text: string, field: FieldId, quote: string, value = quote) => {
  const r = quoteLock({ field, value, quote }, { id: "request", text });
  return "item" in r ? r.item : null;
};

describe("quote lock", () => {
  it("drops a quote that is not in the message", () => {
    expect(check("I need a website", "features", "live chat")).toBeNull();
  });

  it("does not match part of a word", () => {
    expect(check("Add items to the cart", "features", "art")).toBeNull();
  });

  it("accepts different quote marks, case and spacing but keeps the client's text", () => {
    const item = check("Don\u2019t forget   the Contact\nForm", "features", "contact form");
    expect(item?.status).toBe("confirmed");
    expect(item?.quote?.text).toBe("Contact\nForm");
  });

  it("replaces a changed number with the client's words", () => {
    expect(check("We need 4 pages", "pages", "4 pages", "6 pages")?.value).toBe("4 pages");
  });

  it("replaces invented details with the client's words", () => {
    expect(check("Take online orders", "features", "online orders", "Online orders with Stripe")?.value).toBe(
      "Online orders",
    );
  });

  it("treats words and digits as the same number", () => {
    expect(check("We need five pages", "pages", "five pages", "5 pages")?.status).toBe("confirmed");
  });

  it.each([
    ["Make it modern", "style", "modern"],
    ["Need it ASAP", "deadline", "ASAP"],
    ["Maybe a blog", "features", "blog"],
    ["A blog if possible", "features", "blog"],
    ["Budget around 30k", "budget", "30k"],
    ["Launch next month", "deadline", "next month"],
    ["Launch on 31 February 2027", "deadline", "31 February 2027"],
    ["Launch on 03/04/2027", "deadline", "03/04/2027"],
    ["We want 3-5 pages", "pages", "3-5 pages"],
  ] as [string, FieldId, string][])("marks %s as unclear", (text, field, quote) => {
    expect(check(text, field, quote)?.status).toBe("unclear");
  });

  it("does not let a hedge in one clause affect another", () => {
    expect(check("4 pages, maybe a blog", "pages", "4 pages")?.status).toBe("confirmed");
  });

  it.each(["No online payment", "We don't need online payment", "Online payment is not needed"])(
    "moves refused features to exclusions: %s",
    (text) => {
      const quote = text.match(/online payment/i)![0];
      expect(check(text, "payment", quote)?.field).toBe("exclusions");
    },
  );
});
