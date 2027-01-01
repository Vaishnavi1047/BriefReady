import { NextResponse } from "next/server";
import { z } from "zod";
import { getQuestions } from "@/lib/questions";
import { mergeReply } from "@/lib/reply";
import { readBody, tryAi } from "@/lib/server";
import { MAX_TEXT, reviewSchema } from "@/lib/types";

const schema = z.object({
  review: reviewSchema,
  reply: z
    .string()
    .trim()
    .min(1, "Paste the client's reply first.")
    .max(MAX_TEXT, `Please keep the reply under ${MAX_TEXT} characters.`),
  useAi: z.boolean().default(false),
});

export async function POST(req: Request) {
  const body = await readBody(req, schema);
  if (body.error) return body.error;
  const { review, reply, useAi } = body.data;
  if (review.sources.length > 20) {
    return NextResponse.json(
      { error: "This brief already has 20 replies. Start a new one." },
      { status: 400 },
    );
  }
  const questions = getQuestions(review.items, review.asked).map((q) => `${q.n}. ${q.text}`);
  const { ai, warning } = await tryAi(req, useAi, reply, questions);
  return NextResponse.json(mergeReply(review, reply, ai, warning));
}
