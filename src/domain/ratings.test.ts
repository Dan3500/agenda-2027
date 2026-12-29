import { expect, it } from "vitest";
import { addDays } from "./dates";
import { countRatings, ratingWeek } from "./ratings";

const MONDAY = "2027-01-11";
const target = { perfect: 6, good: 7 };
/** Un valor por día desde el lunes. */
const days = (values: number[]) => values.map((value, i) => ({ day: addDays(MONDAY, i), value }));

it.each([
  ["6 perfectos y 1 moderado", [1, 1, 1, 1, 1, 1, 2], 7, true],
  ["7 perfectos", [1, 1, 1, 1, 1, 1, 1], 7, true],
  ["5 perfectos y 2 moderados", [1, 1, 1, 1, 1, 2, 2], 6, false],
  ["6 perfectos y 1 descuidado", [1, 1, 1, 1, 1, 1, 3], 6, false],
  ["a mitad de semana", [1, 2, 4], 2, false],
  ["nada apuntado", [], 0, false],
])("%s", (_, values, points, met) => {
  const week = ratingWeek(target, days(values), addDays(MONDAY, 3));
  expect(week.ratio).toBeCloseTo(points / 7);
  expect(week.met).toBe(met);
});

it("no cuenta los días de otras semanas", () => {
  const entries = [
    { day: "2027-01-10", value: 1 },
    { day: "2027-01-17", value: 1 },
    { day: "2027-01-18", value: 1 },
  ];
  expect(ratingWeek(target, entries, MONDAY).counts).toEqual({ 1: 1, 2: 0, 3: 0, 4: 0 });
});

it("cuenta los días de cada nivel", () => {
  expect(countRatings(days([1, 1, 2, 3, 4, 4]))).toEqual({ 1: 2, 2: 1, 3: 1, 4: 2 });
});

it("con un objetivo más bajo, pasarse también lo cumple", () => {
  const week = ratingWeek({ perfect: 3, good: 5 }, days([1, 1, 1, 1, 2, 2]), MONDAY);
  expect(week).toMatchObject({ ratio: 1, met: true });
});
