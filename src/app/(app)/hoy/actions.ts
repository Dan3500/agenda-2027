"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dayInMadrid } from "@/domain/dates";
import { saveEntry } from "@/server/agenda/entries";
import { requireSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";

const entrySchema = z.object({
  habitId: z.int().positive(),
  day: z.iso.date(),
  value: z.int().nonnegative(),
});

/** Devuelve si se ha guardado. */
export async function recordEntry(input: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const entry = entrySchema.safeParse(input);
  if (!entry.success) return false;
  const saved = await saveEntry(getDb(), userId, entry.data, dayInMadrid(new Date()));
  if (saved) revalidatePath("/");
  return saved;
}
