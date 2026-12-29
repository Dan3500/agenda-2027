import type { Day } from "./dates";
import { weekOf } from "./dates";
import { ratingWeek } from "./ratings";
import { currentTarget, weekProgress, type Entry, type Target, type TargetKind } from "./targets";

export type Area = "aprendizaje" | "fisico" | "proyectos" | "ahorro";

export type Habit = {
  id: number;
  name: string;
  area: Area;
  kind: TargetKind | "rating";
  unit: string | null;
  /** Si se valora, `amount` son días perfectos y `goodDays`, los perfectos o moderados. */
  targets: (Target & { goodDays: number | null })[];
};

export type HabitEntry = Entry & { habitId: number };

/** Cómo va un hábito en la semana de ese día: la parte hecha, de 0 a 1, y en palabras. */
export function habitWeek(habit: Habit, entries: readonly HabitEntry[], day: Day) {
  const own = entries.filter((entry) => entry.habitId === habit.id);
  if (habit.kind === "rating") {
    const target = currentTarget(habit.targets, weekOf(day));
    const perfect = target?.amount ?? 0;
    const good = Math.max(target?.goodDays ?? perfect, 1);
    const { counts, ratio } = ratingWeek({ perfect, good }, own, day);
    const text = `${counts[1]}${target ? ` de ${perfect}` : ""} días perfectos`;
    return { ratio: target ? ratio : 0, text };
  }
  const { done, target, ratio } = weekProgress(habit.kind, habit.targets, own, day);
  const amount = target === null ? `${done}` : `${done} de ${target}`;
  return { ratio, text: habit.unit ? `${amount} ${habit.unit}` : amount };
}

/** La media de los hábitos de un área. Null si no tiene ninguno. */
export function areaRatio(
  area: Area,
  habits: readonly Habit[],
  entries: readonly HabitEntry[],
  day: Day,
): number | null {
  const own = habits.filter((habit) => habit.area === area);
  if (own.length === 0) return null;
  return own.reduce((sum, habit) => sum + habitWeek(habit, entries, day).ratio, 0) / own.length;
}
