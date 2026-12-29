import { dayInMadrid, daysBetween } from "./dates";

const long = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** «hoy», «ayer» o la fecha, según el calendario de Madrid. */
export function formatLastSeen(date: Date, now: Date): string {
  const daysAgo = daysBetween(dayInMadrid(date), dayInMadrid(now));
  if (daysAgo <= 0) return "hoy";
  if (daysAgo === 1) return "ayer";
  return `el ${long.format(date)}`;
}
