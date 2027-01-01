import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as reply } from "@/app/api/reply/route";
import { POST as review } from "@/app/api/review/route";
import { buildReview } from "@/lib/review";

const send = (body: unknown, ip = "1.1.1.1") =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "x-forwarded-for": ip },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const answer = (content: string, status = 200) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status });

beforeEach(() => {
  vi.stubEnv("LLM_API_KEY", "test");
  vi.stubEnv("LLM_BASE_URL", "https://ai.test/v1/");
  vi.stubEnv("LLM_MODEL", "test-model");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("API", () => {
  it.each(["not json", {}, { text: "   " }, { text: 5 }, { text: "a".repeat(6001) }])(
    "answers 400 to bad input %#",
    async (body) => {
      const res = await review(send(body));
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBeTruthy();
    },
  );

  it("does not call the AI when the user turned it off", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const r = await (await review(send({ text: "Need a website", useAi: false }))).json();
    expect(fetch).not.toHaveBeenCalled();
    expect(r.mode).toBe("rules");
  });

  it("uses proven AI items and drops the rest", async () => {
    const items = [
      { field: "audience", value: "Retired teachers", quote: "retired teachers" },
      { field: "budget", value: "90k", quote: "budget is 90k" },
      { field: "nonsense", value: "x", quote: "x" },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(answer("```json\n" + JSON.stringify({ items }) + "\n```")),
    );
    const r = await (await review(send({ text: "A website for retired teachers", useAi: true }))).json();
    expect(r.mode).toBe("ai");
    expect(r.dropped).toBe(1);
    expect(r.items.find((i: { field: string }) => i.field === "audience").status).toBe("confirmed");
    expect(r.items.find((i: { field: string }) => i.field === "budget").status).toBe("missing");
  });

  it.each([
    ["an error", () => Promise.resolve(answer("", 500))],
    ["a timeout", () => Promise.reject(new Error("timeout"))],
    ["broken JSON", () => Promise.resolve(answer("{items: oops"))],
  ])("falls back to rules on %s", async (_name, impl) => {
    vi.stubGlobal("fetch", vi.fn(impl));
    const res = await review(send({ text: "Need a website with 4 pages", useAi: true }));
    const r = await res.json();
    expect(res.status).toBe(200);
    expect(r.mode).toBe("rules");
    expect(r.warning).toMatch(/rules only/);
  });

  it("limits AI calls from one address", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => answer('{"items":[]}')),
    );
    let last;
    for (let i = 0; i < 21; i++) {
      last = await (await review(send({ text: "Need a website", useAi: true }, "9.9.9.9"))).json();
    }
    expect(last.warning).toMatch(/Too many/);
  });

  it("merges a reply and rejects a broken review", async () => {
    const base = buildReview("Need a website");
    const ok = await reply(send({ review: base, reply: "Budget is 40k" }));
    expect((await ok.json()).items.find((i: { field: string }) => i.field === "budget").status).toBe(
      "confirmed",
    );
    expect((await reply(send({ review: { items: [] }, reply: "x" }))).status).toBe(400);
  });
});
