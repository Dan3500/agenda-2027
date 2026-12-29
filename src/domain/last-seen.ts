const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" });
const long = new Intl.DateTimeFormat("es-ES", {
  timeZone: "Europe/Madrid",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** «hoy», «ayer» o la fecha, según el calendario de Madrid. */
export function formatLastSeen(date: Date, now: Date): string {
  const daysAgo = (Date.parse(day.format(now)) - Date.parse(day.format(date))) / 86_400_000;
  if (daysAgo <= 0) return "hoy";
  if (daysAgo === 1) return "ayer";
  return `el ${long.format(date)}`;
}
