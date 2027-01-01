import { NextResponse } from "next/server";
import type { z } from "zod";
import { AiError, aiConfig, askAi } from "./ai";

const WINDOW = 10 * 60 * 1000;
const LIMIT = 20;
const calls = new Map<string, number[]>();

function allowed(ip: string) {
  const now = Date.now();
  if (calls.size > 5000) calls.clear();
  const recent = (calls.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= LIMIT) return false;
  calls.set(ip, [...recent, now]);
  return true;
}

export async function readBody<T extends z.ZodType>(req: Request, schema: T) {
  const data = await req.json().catch(() => null);
  const parsed = schema.safeParse(data);
  return parsed.success
    ? { data: parsed.data as z.infer<T> }
    : {
        error: NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Bad request" },
          { status: 400 },
        ),
      };
}

export async function tryAi(req: Request, wanted: boolean, text: string, questions: string[] = []) {
  if (!wanted || !aiConfig()) return { ai: null, warning: undefined };
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (!allowed(ip)) {
    return {
      ai: null,
      warning: "Too many AI reviews in a short time. This one used our built-in rules only.",
    };
  }
  try {
    return { ai: await askAi(text, questions), warning: undefined };
  } catch (e) {
    const why = e instanceof AiError ? e.message : "The AI service failed.";
    return { ai: null, warning: `${why} This review used our built-in rules only.` };
  }
}
