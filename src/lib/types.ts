import { z } from "zod";

export const FIELD_IDS = [
  "project",
  "pages",
  "page_names",
  "features",
  "payment",
  "style",
  "content",
  "tech",
  "hosting",
  "audience",
  "deadline",
  "budget",
  "approval",
  "done",
  "exclusions",
] as const;

export const fieldSchema = z.enum(FIELD_IDS);
export type FieldId = z.infer<typeof fieldSchema>;

export const statusSchema = z.enum(["confirmed", "unclear", "missing", "added"]);
export type Status = z.infer<typeof statusSchema>;

export const quoteSchema = z.object({
  source: z.string(),
  text: z.string(),
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
});
export type Quote = z.infer<typeof quoteSchema>;

export const itemSchema = z.object({
  id: z.string(),
  field: fieldSchema,
  value: z.string().max(1000),
  status: statusSchema,
  quote: quoteSchema.nullable(),
  reason: z.string().optional(),
  ask: z.string().optional(),
  readings: z.tuple([z.string(), z.string()]).optional(),
});
export type Item = z.infer<typeof itemSchema>;

export const sourceSchema = z.object({
  id: z.string(),
  text: z.string().max(6000),
});

export const noticeSchema = z.object({
  id: z.string(),
  text: z.string(),
  item: itemSchema.optional(),
});
export type Notice = z.infer<typeof noticeSchema>;

export const askedSchema = z.object({
  field: fieldSchema,
  phrase: z.string().nullable(),
});
export type Asked = z.infer<typeof askedSchema>;

export const reviewSchema = z.object({
  sources: z.array(sourceSchema).min(1).max(21),
  items: z.array(itemSchema).max(300),
  unused: z.array(z.string()).max(300),
  notices: z.array(noticeSchema).max(100),
  asked: z.array(askedSchema).max(300),
  dropped: z.number().int().nonnegative(),
  mode: z.enum(["ai", "rules"]),
  warning: z.string().optional(),
  title: z.string().max(200),
  notes: z.string().max(5000),
});
export type Review = z.infer<typeof reviewSchema>;

export const candidateSchema = z.object({
  field: fieldSchema,
  value: z.string().min(1).max(400),
  quote: z.string().min(1).max(400),
});
export type Candidate = z.infer<typeof candidateSchema> & { at?: number };

export type Question = {
  id: string;
  n: number;
  field: FieldId;
  phrase: string | null;
  text: string;
  readings?: [string, string];
  score: number;
};

export const MAX_TEXT = 6000;
export const MAX_QUESTIONS = 7;
