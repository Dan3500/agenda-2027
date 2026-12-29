"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dayInMadrid } from "@/domain/dates";
import { saveEntry } from "@/server/agenda/entries";
import { addExpense, deleteExpense, saveMetric, saveStartBalance } from "@/server/agenda/money";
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

/** Hasta dos decimales, como se guarda. */
const amount = z.number().nonnegative().multipleOf(0.01);
const expenseSchema = z.object({
  day: z.iso.date(),
  amount,
  note: z.string().trim().max(120).transform((note) => note || null),
});
const metricSchema = z.object({
  kind: z.enum(["weight", "savings", "invested"]),
  day: z.iso.date(),
  value: amount,
});

export async function recordExpense(input: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const expense = expenseSchema.safeParse(input);
  if (!expense.success) return false;
  const saved = await addExpense(getDb(), userId, expense.data, dayInMadrid(new Date()));
  if (saved) revalidatePath("/");
  return saved;
}

export async function removeExpense(id: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const expense = z.int().positive().safeParse(id);
  if (!expense.success) return false;
  const deleted = await deleteExpense(getDb(), userId, expense.data);
  revalidatePath("/");
  return deleted;
}

/** Peso del fin de semana, ahorro del mes o aportación del mes. */
export async function recordMetric(input: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const metric = metricSchema.safeParse(input);
  if (!metric.success) return false;
  const saved = await saveMetric(getDb(), userId, metric.data, dayInMadrid(new Date()));
  if (saved) revalidatePath("/");
  return saved;
}

export async function recordStartBalance(input: unknown): Promise<boolean> {
  const { userId } = await requireSession();
  const balance = amount.safeParse(input);
  if (!balance.success) return false;
  const saved = await saveStartBalance(getDb(), userId, balance.data);
  if (saved) revalidatePath("/");
  return saved;
}
