import { addDays, weekOf, type Day } from "./dates";
import type { Entry } from "./targets";

/** Cómo ha ido el día. Se guarda el número. */
export const RATINGS = { 1: "Perfecta", 2: "Moderada", 3: "Descuidada", 4: "Pésima" } as const;
export type Rating = keyof typeof RATINGS;

/** Por ejemplo, 6 días perfectos y 7 entre perfectos y moderados. */
export type RatingTarget = { perfect: number; good: number };

/** Cuántos días hay de cada nivel. */
export function countRatings(entries: readonly Entry[]): Record<Rating, number> {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  for (const { value } of entries) if (value in RATINGS) counts[value as Rating]++;
  return counts;
}

/** Semana de ese día. Un día malo no resta: simplemente no suma. */
export function ratingWeek(target: RatingTarget, entries: readonly Entry[], day: Day) {
  const week = weekOf(day);
  const sunday = addDays(week, 6);
  const counts = countRatings(entries.filter((e) => e.day >= week && e.day <= sunday));
  const perfect = Math.min(counts[1], target.perfect);
  // Un día perfecto de más también vale como moderado.
  const others = Math.min(counts[1] + counts[2] - perfect, target.good - target.perfect);
  const ratio = (perfect + others) / target.good;
  return { counts, ratio, met: ratio === 1 };
}
