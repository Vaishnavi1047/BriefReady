import { NextResponse } from "next/server";
import { z } from "zod";
import { buildReview } from "@/lib/review";
import { readBody, tryAi } from "@/lib/server";
import { MAX_TEXT } from "@/lib/types";

const schema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Paste the client's message first.")
    .max(MAX_TEXT, `Please keep the message under ${MAX_TEXT} characters.`),
  useAi: z.boolean().default(false),
});

export async function POST(req: Request) {
  const body = await readBody(req, schema);
  if (body.error) return body.error;
  const { text, useAi } = body.data;
  const { ai, warning } = await tryAi(req, useAi, text);
  return NextResponse.json(buildReview(text, ai, warning));
}
