import { addDays, weekOf, type Day } from "./dates";

/** «times» cuenta los días hechos; «quantity» suma lo apuntado (minutos, páginas…). */
export type TargetKind = "times" | "quantity";

/** Objetivo semanal que vale desde un lunes hasta que empiece otro. */
export type Target = { from: Day; amount: number };

/** Registro de un hábito. Hay uno por día como mucho. */
export type Entry = { day: Day; value: number };

export type WeekProgress = {
  done: number;
  /** Null si esa semana el hábito aún no tenía objetivo. */
  target: number | null;
  /** De 0 a 1, para la barra. Pasarse no da más de 1. */
  ratio: number;
  met: boolean;
};

/** El objetivo que valía esa semana. Cambiarlo hoy no altera las semanas pasadas. */
export function currentTarget<T extends Target>(targets: readonly T[], week: Day): T | null {
  return targets
    .filter((target) => target.from <= week)
    .reduce<T | null>((best, t) => (best && best.from > t.from ? best : t), null);
}

export const targetFor = (targets: readonly Target[], week: Day): number | null =>
  currentTarget(targets, week)?.amount ?? null;

/**
 * Cuánto se lleva del objetivo en la semana de ese día. Cada semana cuenta por separado:
 * fallar un día no resta nada.
 */
export function weekProgress(
  kind: TargetKind,
  targets: readonly Target[],
  entries: readonly Entry[],
  day: Day,
): WeekProgress {
  const week = weekOf(day);
  const sunday = addDays(week, 6);
  const done = entries
    .filter((entry) => entry.day >= week && entry.day <= sunday && entry.value > 0)
    .reduce((sum, entry) => sum + (kind === "times" ? 1 : entry.value), 0);
  const target = targetFor(targets, week);
  if (!target) return { done, target: null, ratio: 0, met: false };
  return { done, target, ratio: Math.min(done / target, 1), met: done >= target };
}
