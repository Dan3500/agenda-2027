"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dayInMadrid } from "@/domain/dates";
import { saveReview } from "@/server/agenda/reviews";
import { requireSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { MAX_PROJECT, MAX_TEXT } from "./limits";

const text = (max: number) => z.string().trim().max(max).transform((value) => value || null);
const reviewSchema = z.object({
  week: z.iso.date(),
  wentWell: text(MAX_TEXT),
  toAdjust: text(MAX_TEXT),
  mainProject: text(MAX_PROJECT),
});

/** Devuelve si se ha guardado. */
export async function recordReview(input: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return false;
  const { week, ...review } = parsed.data;
  const saved = await saveReview(getDb(), userId, week, review, dayInMadrid(new Date()));
  if (saved) revalidatePath("/semana");
  return saved;
}
