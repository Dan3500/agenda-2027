import { and, asc, between, eq, gt, isNull, or } from "drizzle-orm";
import { addDays, canLogOn, type Day } from "@/domain/dates";
import type { Habit, HabitEntry } from "@/domain/progress";
import { RATINGS } from "@/domain/ratings";
import type { Db } from "../db/client";
import { entries, goals, habits, habitTargets } from "../db/schema";

/** Un día no tiene más minutos. También sirve de tope para otras unidades. */
export const MAX_QUANTITY = 1440;

/** Un hábito archivado se sigue viendo en los periodos en que estaba activo. */
const activeOn = (day: Day) => or(isNull(habits.archivedOn), gt(habits.archivedOn, day));

/** Los hábitos que había al empezar ese periodo y lo registrado en él, incluidos los dos días. */
export async function loadPeriod(
  db: Db,
  userId: number,
  from: Day,
  to: Day,
): Promise<{ habits: Habit[]; entries: HabitEntry[] }> {
  const mine = and(eq(goals.userId, userId), activeOn(from));
  const [habitRows, targetRows, entryRows] = await Promise.all([
    db
      .select({
        id: habits.id,
        name: habits.name,
        area: goals.area,
        kind: habits.kind,
        unit: habits.unit,
      })
      .from(habits)
      .innerJoin(goals, eq(goals.id, habits.goalId))
      .where(mine)
      .orderBy(asc(habits.id)),
    db
      .select({
        habitId: habitTargets.habitId,
        from: habitTargets.fromDay,
        amount: habitTargets.amount,
        goodDays: habitTargets.goodDays,
      })
      .from(habitTargets)
      .innerJoin(habits, eq(habits.id, habitTargets.habitId))
      .innerJoin(goals, eq(goals.id, habits.goalId))
      .where(mine),
    db
      .select({ habitId: entries.habitId, day: entries.day, value: entries.value })
      .from(entries)
      .innerJoin(habits, eq(habits.id, entries.habitId))
      .innerJoin(goals, eq(goals.id, habits.goalId))
      .where(and(mine, between(entries.day, from, to))),
  ]);
  return {
    habits: habitRows.map((habit) => ({
      ...habit,
      targets: targetRows
        .filter((target) => target.habitId === habit.id)
        .map(({ from, amount, goodDays }) => ({ from, amount, goodDays })),
    })),
    entries: entryRows,
  };
}

export const loadWeek = (db: Db, userId: number, week: Day) =>
  loadPeriod(db, userId, week, addDays(week, 6));

const maxValue = { times: 1, rating: Object.keys(RATINGS).length, quantity: MAX_QUANTITY };

/** Guarda lo hecho un día, o lo borra si es 0. Devuelve false si no se puede registrar. */
export async function saveEntry(
  db: Db,
  userId: number,
  { habitId, day, value }: HabitEntry,
  today: Day,
): Promise<boolean> {
  if (!canLogOn(day, today)) return false;
  const [habit] = await db
    .select({ kind: habits.kind })
    .from(habits)
    .innerJoin(goals, eq(goals.id, habits.goalId))
    .where(and(eq(habits.id, habitId), eq(goals.userId, userId), activeOn(day)));
  if (!habit || value < 0 || value > maxValue[habit.kind]) return false;

  if (value === 0) {
    await db.delete(entries).where(and(eq(entries.habitId, habitId), eq(entries.day, day)));
  } else {
    await db
      .insert(entries)
      .values({ habitId, day, value })
      .onDuplicateKeyUpdate({ set: { value } });
  }
  return true;
}
