import { expect, it } from "vitest";
import { formatLastSeen } from "./last-seen";

it.each([
  // En Madrid ya es día 2, aunque en UTC siga siendo día 1.
  ["2027-01-01T23:30:00Z", "2027-01-02T10:00:00Z", "hoy"],
  ["2027-01-01T22:30:00Z", "2027-01-01T23:30:00Z", "ayer"],
  ["2026-12-31T12:00:00Z", "2027-01-02T12:00:00Z", "el 31 de diciembre de 2026"],
  // El cambio de hora de marzo hace un día de 23 horas.
  ["2027-03-27T12:00:00Z", "2027-03-28T12:00:00Z", "ayer"],
])("usado %s, visto %s → %s", (date, now, expected) => {
  expect(formatLastSeen(new Date(date), new Date(now))).toBe(expected);
});
