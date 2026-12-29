/** Día del calendario, «2027-01-31». Sin hora, así que el cambio de hora no le afecta. */
export type Day = string;
/** Mes del calendario, «2027-01». */
export type Month = string;

/** Primer día que se puede registrar. */
export const FIRST_DAY: Day = "2027-01-01";

const DAY_MS = 86_400_000;
const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });

/** Qué día es en Madrid en ese instante. */
export const dayInMadrid = (instant: Date): Day => madrid.format(instant);

export const addDays = (day: Day, days: number): Day =>
  new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);

export const daysBetween = (from: Day, to: Day): number =>
  (Date.parse(to) - Date.parse(from)) / DAY_MS;

/** De 0 (lunes) a 6 (domingo). */
const weekday = (day: Day): number => (new Date(day).getUTCDay() + 6) % 7;

/** El lunes de su semana, que es lo que identifica a la semana. */
export const weekOf = (day: Day): Day => addDays(day, -weekday(day));

export const monthOf = (day: Day): Month => day.slice(0, 7);

/** Se puede registrar desde el 1 de enero de 2027 hasta hoy, nunca en el futuro. */
export const canLogOn = (day: Day, today: Day): boolean => day >= FIRST_DAY && day <= today;

/** El sábado de su fin de semana, o null si es entre semana. Hay un peso por fin de semana. */
export function weekendOf(day: Day): Day | null {
  const position = weekday(day);
  return position < 5 ? null : addDays(day, 5 - position);
}

/**
 * Último mes cuyo ahorro se puede cerrar: el actual si hoy es su último día y, si no,
 * el anterior. Null mientras no haya terminado enero de 2027.
 */
export function lastClosableMonth(today: Day): Month | null {
  const tomorrow = addDays(today, 1);
  const month = monthOf(addDays(`${monthOf(tomorrow)}-01`, -1));
  return month >= monthOf(FIRST_DAY) ? month : null;
}
