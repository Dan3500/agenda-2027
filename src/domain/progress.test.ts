import { expect, it } from "vitest";
import { areaRatio, habitWeek, type Habit } from "./progress";

const FROM = "2026-12-28";
const habit = (id: number, more: Partial<Habit>): Habit => ({
  id,
  name: `Hábito ${id}`,
  area: "fisico",
  kind: "times",
  unit: null,
  targets: [{ from: FROM, amount: 4, goodDays: null }],
  ...more,
});
const cardio = habit(1, {});
const food = habit(2, { kind: "rating", targets: [{ from: FROM, amount: 6, goodDays: 7 }] });
const english = habit(3, {
  area: "aprendizaje",
  kind: "quantity",
  unit: "min",
  targets: [{ from: FROM, amount: 150, goodDays: null }],
});
const entries = [
  { habitId: 1, day: "2027-01-11", value: 1 },
  { habitId: 1, day: "2027-01-12", value: 1 },
  { habitId: 2, day: "2027-01-11", value: 1 },
  { habitId: 2, day: "2027-01-12", value: 4 },
  { habitId: 3, day: "2027-01-11", value: 45 },
];

it("cuenta solo los registros de cada hábito", () => {
  expect(habitWeek(cardio, entries, "2027-01-15")).toEqual({ ratio: 0.5, text: "2 de 4" });
  expect(habitWeek(english, entries, "2027-01-15")).toEqual({ ratio: 0.3, text: "45 de 150 min" });
  const { ratio, text } = habitWeek(food, entries, "2027-01-15");
  expect(ratio).toBeCloseTo(1 / 7);
  expect(text).toBe("1 de 6 días perfectos");
});

it("sin objetivo, dice lo hecho y no llena el anillo", () => {
  expect(habitWeek({ ...english, targets: [] }, entries, "2027-01-15")).toEqual({ ratio: 0, text: "45 min" });
  expect(habitWeek({ ...food, targets: [] }, entries, "2027-01-15").ratio).toBe(0);
});

it("el área es la media de sus hábitos", () => {
  const habits = [cardio, food, english];
  expect(areaRatio("fisico", habits, entries, "2027-01-15")).toBeCloseTo((0.5 + 1 / 7) / 2);
  expect(areaRatio("aprendizaje", habits, entries, "2027-01-15")).toBe(0.3);
  expect(areaRatio("proyectos", habits, entries, "2027-01-15")).toBeNull();
});
