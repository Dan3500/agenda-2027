import { addDays, daysBetween, FIRST_DAY, monthOf, weekOf, type Day, type Month } from "./dates";
import type { Area, Habit, HabitEntry } from "./progress";
import { RATINGS } from "./ratings";

/** El calendario llega hasta diciembre, aunque aún no haya llegado. */
const LAST_MONTH: Month = "2027-12";

export const addMonths = (month: Month, months: number): Month => {
  const count = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 1 + months;
  return `${Math.floor(count / 12)}-${String((count % 12) + 1).padStart(2, "0")}`;
};

export const daysOfMonth = (month: Month): Day[] => {
  const first = `${month}-01`;
  const length = daysBetween(first, `${addMonths(month, 1)}-01`);
  return Array.from({ length }, (_, index) => addDays(first, index));
};

/** Huecos antes del día 1, para que caiga bajo su día de la semana. */
export const blanksBefore = (month: Month): number =>
  daysBetween(weekOf(`${month}-01`), `${month}-01`);

export const monthsOf = (year: number): Month[] =>
  Array.from({ length: 12 }, (_, index) => addMonths(`${year}-01`, index));

/** Los meses a los que se puede ir desde este. Null si no hay más. */
export const neighbours = (month: Month) => ({
  previous: month > monthOf(FIRST_DAY) ? addMonths(month, -1) : null,
  next: month < LAST_MONTH ? addMonths(month, 1) : null,
});

/** El mes que hay que enseñar. Lo pedido viene de la dirección de la web: puede no valer. */
export function monthToShow(requested: string | undefined, today: Day): Month {
  const first = monthOf(FIRST_DAY);
  const current = monthOf(today);
  const fallback = current < first ? first : current > LAST_MONTH ? LAST_MONTH : current;
  if (!requested || !/^\d{4}-(0[1-9]|1[0-2])$/.test(requested)) return fallback;
  return requested < first || requested > LAST_MONTH ? fallback : requested;
}

/** Qué áreas tienen algo apuntado cada día. Los días sin nada no aparecen. */
export function areasByDay(
  habits: readonly Pick<Habit, "id" | "area">[],
  entries: readonly HabitEntry[],
): Record<Day, Area[]> {
  const areaOf = new Map(habits.map((habit) => [habit.id, habit.area]));
  const result: Record<Day, Area[]> = {};
  for (const { habitId, day, value } of entries) {
    const area = areaOf.get(habitId);
    if (!area || value <= 0) continue;
    const areas = (result[day] ??= []);
    if (!areas.includes(area)) areas.push(area);
  }
  return result;
}

/** Lo hecho un día en un área, en palabras: «Musculación, nutrición perfecta». Vacío si nada. */
export function describeDay(
  area: Area,
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  day: Day,
): string {
  const parts = habits
    .filter((habit) => habit.area === area)
    .flatMap((habit) => {
      const value = entries.find((entry) => entry.habitId === habit.id && entry.day === day)?.value;
      if (!value) return [];
      if (habit.kind === "times") return [habit.name];
      if (habit.kind === "quantity") return [`${habit.name} ${value} ${habit.unit ?? ""}`.trim()];
      return [`${habit.name} ${RATINGS[value as keyof typeof RATINGS].toLowerCase()}`];
    });
  return parts.map((part, index) => (index ? part[0]!.toLowerCase() + part.slice(1) : part)).join(", ");
}
