import { describe, expect, it } from "vitest";
import type { Habit, HabitEntry } from "./progress";
import { areaChange, canReview, daysDone, lastDayOf, spentInWeek, weekRange } from "./week";

const cardio: Habit = {
  id: 1,
  name: "Cardio",
  area: "fisico",
  kind: "times",
  unit: null,
  targets: [{ from: "2026-12-28", amount: 4, goodDays: null }],
};
const on = (...days: string[]): HabitEntry[] => days.map((day) => ({ habitId: 1, day, value: 1 }));
const WEEK = "2027-01-11";

it("escribe la semana, también si cambia el mes", () => {
  expect(weekRange(WEEK)).toBe("Del 11 al 17 de enero");
  expect(weekRange("2026-12-28")).toBe("Del 28 de diciembre al 3 de enero");
});

it("una semana acaba el domingo, u hoy si está a medias", () => {
  expect(lastDayOf(WEEK, "2027-01-15")).toBe("2027-01-15");
  expect(lastDayOf(WEEK, "2027-02-01")).toBe("2027-01-17");
});

it("se revisa desde el domingo, y las semanas pasadas siempre", () => {
  expect(canReview(WEEK, "2027-01-16")).toBe(false);
  expect(canReview(WEEK, "2027-01-17")).toBe(true);
  expect(canReview(WEEK, "2027-03-01")).toBe(true);
  expect(canReview("2026-12-21", "2027-03-01")).toBe(false);
  expect(canReview("2027-01-12", "2027-03-01")).toBe(false); // No es lunes.
});

describe("cambio respecto a la semana anterior", () => {
  const change = (now: HabitEntry[], before: HabitEntry[], today: string, week = WEEK) =>
    areaChange("fisico", { habits: [cardio], entries: now }, { habits: [cardio], entries: before }, week, today);
  const before = on("2027-01-04", "2027-01-08", "2027-01-09");

  it("a mitad de semana solo mira la anterior hasta ese mismo día", () => {
    expect(change(on("2027-01-11"), before, "2027-01-14")).toBe(0);
    expect(change(on("2027-01-11"), before, "2027-01-15")).toBe(-25);
  });

  it("una semana acabada se compara con la anterior entera", () => {
    expect(change(on("2027-01-11"), before, "2027-01-17")).toBe(-50);
    expect(change(on("2027-01-11"), before, "2027-01-20")).toBe(-50);
  });

  it("la primera semana no tiene con qué compararse", () => {
    expect(change(on("2026-12-28"), [], "2027-01-15", "2026-12-28")).toBeNull();
  });

  it("tampoco un área sin hábitos la semana anterior", () => {
    const now = { habits: [cardio], entries: [] };
    expect(areaChange("fisico", now, { habits: [], entries: [] }, WEEK, "2027-01-15")).toBeNull();
  });
});

it("solo cuenta los días de esa semana y de ese hábito", () => {
  const entries = [
    ...on("2027-01-13", "2027-01-11", "2027-01-10", "2027-01-18"),
    { habitId: 2, day: "2027-01-12", value: 1 },
    { habitId: 1, day: "2027-01-14", value: 0 },
  ];
  expect(daysDone(cardio, entries, WEEK)).toEqual(["2027-01-11", "2027-01-13"]);
});

it("suma sin errores de decimales los gastos de esa semana", () => {
  const expenses = [
    { day: "2027-01-10", amount: 50 },
    { day: "2027-01-11", amount: 0.1 },
    { day: "2027-01-17", amount: 0.2 },
  ];
  expect(spentInWeek(expenses, WEEK)).toBe(0.3);
});
