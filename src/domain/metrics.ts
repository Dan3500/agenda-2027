import { monthOf, weekendOf, type Day } from "./dates";
import { difference, formatAmount } from "./money";

/** «invested» es lo aportado ese mes; «savings», todo lo ahorrado hasta entonces. */
export type MetricKind = "weight" | "savings" | "invested";

/** Hay un valor por periodo: el sábado del fin de semana, o el día 1 del mes. */
export type Metric = { kind: MetricKind; period: Day; value: number };

/** El periodo al que pertenece ese día. Null si es un peso y no es fin de semana. */
export const periodOf = (kind: MetricKind, day: Day): Day | null =>
  kind === "weight" ? weekendOf(day) : `${monthOf(day)}-01`;

export function valueOn(metrics: readonly Metric[], kind: MetricKind, day: Day): number | null {
  const period = periodOf(kind, day);
  return metrics.find((metric) => metric.kind === kind && metric.period === period)?.value ?? null;
}

/** Cuánto cambia el peso de ese fin de semana respecto al anterior que haya. */
export function weightChange(metrics: readonly Metric[], day: Day): number | null {
  const weekend = periodOf("weight", day);
  const value = valueOn(metrics, "weight", day);
  if (weekend === null || value === null) return null;
  const previous = metrics
    .filter((metric) => metric.kind === "weight" && metric.period < weekend)
    .reduce<Metric | null>((last, metric) => (last && last.period > metric.period ? last : metric), null);
  return previous && difference(value, previous.value);
}

/** «0,5 kg menos que el anterior». Null es que no hay otro peso antes. */
export function describeWeightChange(change: number | null): string {
  if (change === null) return "Tu primer registro";
  if (change === 0) return "Igual que el anterior";
  return `${formatAmount(Math.abs(change))} kg ${change < 0 ? "menos" : "más"} que el anterior`;
}

/** Lo aportado en el año hasta ese mes, incluido. */
export function investedSoFar(metrics: readonly Metric[], day: Day): number {
  const month = periodOf("invested", day)!;
  return metrics
    .filter(({ kind, period }) => kind === "invested" && period <= month && period.slice(0, 4) === day.slice(0, 4))
    .reduce((sum, metric) => difference(sum, -metric.value), 0);
}
