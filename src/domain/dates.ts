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

const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MONTHS = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

/** De 0 (lunes) a 6 (domingo). */
const weekday = (day: Day): number => (new Date(day).getUTCDay() + 6) % 7;

/** El lunes de su semana, que es lo que identifica a la semana. */
export const weekOf = (day: Day): Day => addDays(day, -weekday(day));

/** Los siete días de la semana que empieza ese lunes. */
export const daysOfWeek = (monday: Day): Day[] =>
  Array.from({ length: 7 }, (_, index) => addDays(monday, index));

export const weekdayName = (day: Day): string => WEEKDAYS[weekday(day)]!;

/** «viernes, 1 de enero» */
export const longDay = (day: Day): string =>
  `${weekdayName(day)}, ${Number(day.slice(8))} de ${monthName(day)}`;

/** «enero» */
export const monthName = (month: Month): string => MONTHS[Number(month.slice(5, 7)) - 1]!;

/**
 * La semana que hay que enseñar. Lo pedido puede venir de la dirección de la web: si no es
 * una fecha, o cae fuera de lo que se puede registrar, se ajusta.
 */
export function weekToShow(requested: string | undefined, today: Day): Day {
  const first = weekOf(FIRST_DAY);
  const last = today < FIRST_DAY ? first : weekOf(today);
  const valid = requested && /^\d{4}-\d{2}-\d{2}$/.test(requested) && !isNaN(Date.parse(requested));
  if (!valid) return last;
  const week = weekOf(requested);
  return week < first ? first : week > last ? last : week;
}

export const monthOf = (day: Day): Month => day.slice(0, 7);

/** Se puede registrar desde el 1 de enero de 2027 hasta hoy, nunca en el futuro. */
export const canLogOn = (day: Day, today: Day): boolean => day >= FIRST_DAY && day <= today;

/** El sábado de su fin de semana, o null si es entre semana. Hay un peso por fin de semana. */
export function weekendOf(day: Day): Day | null {
  const position = weekday(day);
  return position < 5 ? null : addDays(day, 5 - position);
}

/** El dinero de un mes se puede apuntar desde que empieza: así vale el día que cobras. */
export const canLogMonth = (month: Month, today: Day): boolean =>
  month >= monthOf(FIRST_DAY) && month <= monthOf(today);
