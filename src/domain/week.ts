import { addDays, FIRST_DAY, monthName, weekOf, type Day } from "./dates";
import { total } from "./money";
import { areaRatio, type Area, type Habit, type HabitEntry } from "./progress";

type Records = { habits: readonly Habit[]; entries: readonly HabitEntry[] };

/** «Del 11 al 17 de enero» o «Del 28 de diciembre al 3 de enero». */
export function weekRange(week: Day): string {
  const sunday = addDays(week, 6);
  const [from, to] = [week, sunday].map((day) => Number(day.slice(8)));
  const month = monthName(week) === monthName(sunday) ? "" : ` de ${monthName(week)}`;
  return `Del ${from}${month} al ${to} de ${monthName(sunday)}`;
}

/** El último día que cuenta de esa semana: el domingo, u hoy si aún no ha acabado. */
export const lastDayOf = (week: Day, today: Day): Day => {
  const sunday = addDays(week, 6);
  return today < sunday ? today : sunday;
};

/** Una semana se revisa desde su domingo, y después siempre. */
export const canReview = (week: Day, today: Day): boolean =>
  week >= FIRST_DAY && weekOf(week) === week && today >= addDays(week, 6);

/**
 * Cuántos puntos cambia un área respecto a la semana anterior. Una semana a medias se
 * compara con la anterior hasta ese mismo día, para no salir perdiendo siempre.
 * Null si no hay con qué comparar.
 */
export function areaChange(
  area: Area,
  current: Records,
  previous: Records,
  week: Day,
  today: Day,
): number | null {
  const before = addDays(week, -7);
  if (before < FIRST_DAY) return null;
  const until = weekOf(today) === week ? addDays(today, -7) : addDays(before, 6);
  const comparable = previous.entries.filter((entry) => entry.day <= until);
  const now = areaRatio(area, current.habits, current.entries, week);
  const then = areaRatio(area, previous.habits, comparable, before);
  return now === null || then === null ? null : Math.round(now * 100) - Math.round(then * 100);
}

/** Los días de esa semana con algo apuntado en un hábito. */
export const daysDone = (habit: Habit, entries: readonly HabitEntry[], week: Day): Day[] =>
  entries
    .filter(({ habitId, day, value }) => habitId === habit.id && value > 0 && weekOf(day) === week)
    .map((entry) => entry.day)
    .sort();

export const spentInWeek = (expenses: readonly { day: Day; amount: number }[], week: Day): number =>
  total(expenses.filter(({ day }) => weekOf(day) === week).map(({ amount }) => amount));
