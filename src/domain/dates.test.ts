import { describe, expect, it } from "vitest";
import {
  addDays,
  canLogMonth,
  canLogOn,
  dayInMadrid,
  daysBetween,
  longDay,
  weekendOf,
  weekOf,
  weekToShow,
} from "./dates";

describe("día en Madrid", () => {
  it.each([
    // En invierno Madrid va una hora por delante de UTC; en verano, dos.
    ["2027-01-01T22:59:59Z", "2027-01-01"],
    ["2027-01-01T23:00:00Z", "2027-01-02"],
    ["2027-07-01T21:59:59Z", "2027-07-01"],
    ["2027-07-01T22:00:00Z", "2027-07-02"],
    ["2026-12-31T23:00:00Z", "2027-01-01"],
  ])("%s → %s", (instant, day) => {
    expect(dayInMadrid(new Date(instant))).toBe(day);
  });
});

it.each([
  ["2027-02-28", 1, "2027-03-01"],
  ["2028-02-28", 1, "2028-02-29"],
  ["2027-01-01", -1, "2026-12-31"],
  // Los días en que cambia la hora duran 23 y 25 horas.
  ["2027-03-28", 1, "2027-03-29"],
  ["2027-10-31", 1, "2027-11-01"],
])("%s más %i días → %s", (day, days, expected) => {
  expect(addDays(day, days)).toBe(expected);
  expect(daysBetween(day, expected)).toBe(days);
});

it.each([
  ["2027-01-01", "2026-12-28"], // Viernes: su semana empieza en 2026.
  ["2027-01-03", "2026-12-28"], // Domingo.
  ["2027-01-04", "2027-01-04"], // Lunes.
  ["2027-03-28", "2027-03-22"], // Domingo con cambio de hora.
  ["2027-12-31", "2027-12-27"],
])("la semana de %s empieza el %s", (day, monday) => {
  expect(weekOf(day)).toBe(monday);
});

it.each([
  ["2026-12-31", false],
  ["2027-01-01", true],
  ["2027-02-10", true],
  ["2027-02-11", false],
])("el 10 de febrero, registrar en %s: %s", (day, allowed) => {
  expect(canLogOn(day, "2027-02-10")).toBe(allowed);
});

it.each([
  ["2027-01-01", null], // Viernes.
  ["2027-01-02", "2027-01-02"],
  ["2027-01-03", "2027-01-02"],
  ["2027-01-04", null], // Lunes.
  ["2027-02-28", "2027-02-27"],
  ["2027-08-01", "2027-07-31"], // El fin de semana cruza de mes.
])("el fin de semana de %s es %s", (day, saturday) => {
  expect(weekendOf(day)).toBe(saturday);
});

it.each([
  ["2026-12", false],
  ["2027-01", true],
  ["2027-02", true], // El mes en curso, para apuntarlo al cobrar.
  ["2027-03", false],
])("el 10 de febrero, apuntar el dinero de %s: %s", (month, allowed) => {
  expect(canLogMonth(month, "2027-02-10")).toBe(allowed);
});

it("escribe el día con palabras", () => {
  expect(longDay("2027-01-01")).toBe("viernes, 1 de enero");
  expect(longDay("2027-12-26")).toBe("domingo, 26 de diciembre");
});

it.each([
  [undefined, "2027-02-10", "2027-02-08"],
  ["2027-01-20", "2027-02-10", "2027-01-18"],
  ["2027-03-01", "2027-02-10", "2027-02-08"], // El futuro no se enseña.
  ["2020-01-01", "2027-02-10", "2026-12-28"],
  ["2027-13-45", "2027-02-10", "2027-02-08"],
  ["<script>", "2027-02-10", "2027-02-08"],
  [undefined, "2026-12-29", "2026-12-28"],
  [undefined, "2026-12-20", "2026-12-28"], // Antes de empezar, la primera semana.
])("si piden %s el %s, enseña la semana del %s", (requested, today, week) => {
  expect(weekToShow(requested, today)).toBe(week);
});
