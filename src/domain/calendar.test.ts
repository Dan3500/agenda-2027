import { describe, expect, it } from "vitest";
import {
  addMonths,
  areasByDay,
  blanksBefore,
  daysOfMonth,
  describeDay,
  monthsOf,
  monthToShow,
  neighbours,
} from "./calendar";
import type { Habit } from "./progress";

it.each([
  ["2027-01", -1, "2026-12"],
  ["2026-12", 1, "2027-01"],
  ["2027-11", 1, "2027-12"],
  ["2027-03", 0, "2027-03"],
])("%s más %i meses → %s", (month, months, expected) => {
  expect(addMonths(month, months)).toBe(expected);
});

it.each([
  ["2027-02", 28, 0], // Empieza en lunes.
  ["2027-01", 31, 4], // En viernes.
  ["2027-08", 31, 6], // En domingo.
  ["2027-03", 31, 0], // Con cambio de hora.
  ["2028-02", 29, 1],
])("%s tiene %i días y empieza tras %i huecos", (month, length, blanks) => {
  const days = daysOfMonth(month);
  expect(days).toHaveLength(length);
  expect(days.at(-1)).toBe(`${month}-${length}`);
  expect(blanksBefore(month)).toBe(blanks);
});

it("el año tiene sus doce meses", () => {
  expect(monthsOf(2027)).toHaveLength(12);
  expect(monthsOf(2027).at(-1)).toBe("2027-12");
});

it.each([
  [undefined, "2027-03-10", "2027-03"],
  ["2027-05", "2027-03-10", "2027-05"], // Se puede mirar un mes futuro.
  ["2026-12", "2027-03-10", "2026-12"],
  ["2026-11", "2027-03-10", "2027-03"],
  ["2028-01", "2027-03-10", "2027-03"],
  ["2027-13", "2027-03-10", "2027-03"],
  ["<script>", "2027-03-10", "2027-03"],
  [undefined, "2028-02-01", "2027-12"],
  [undefined, "2026-11-01", "2026-12"],
])("si piden %s el %s, enseña %s", (requested, today, month) => {
  expect(monthToShow(requested, today)).toBe(month);
});

it("no se sale del primer mes ni del último", () => {
  expect(neighbours("2026-12")).toEqual({ previous: null, next: "2027-01" });
  expect(neighbours("2027-06")).toEqual({ previous: "2027-05", next: "2027-07" });
  expect(neighbours("2027-12")).toEqual({ previous: "2027-11", next: null });
});

describe("lo apuntado", () => {
  const habit = (id: number, name: string, area: Habit["area"], kind: Habit["kind"]): Habit => ({
    id,
    name,
    area,
    kind,
    unit: kind === "quantity" ? "min" : null,
    targets: [],
  });
  const habits = [
    habit(1, "Musculación", "fisico", "times"),
    habit(2, "Nutrición", "fisico", "rating"),
    habit(3, "Inglés", "aprendizaje", "quantity"),
  ];
  const day = "2027-01-05";
  const entries = [
    { habitId: 1, day, value: 1 },
    { habitId: 2, day, value: 4 },
    { habitId: 3, day, value: 45 },
    { habitId: 3, day: "2027-01-06", value: 0 },
    { habitId: 99, day: "2027-01-07", value: 1 },
  ];

  it("cuenta cada área una vez al día, y solo si hay algo", () => {
    expect(areasByDay(habits, entries)).toEqual({ [day]: ["fisico", "aprendizaje"] });
  });

  it("se describe con palabras", () => {
    expect(describeDay("fisico", habits, entries, day)).toBe("Musculación, nutrición pésima");
    expect(describeDay("aprendizaje", habits, entries, day)).toBe("Inglés 45 min");
    expect(describeDay("aprendizaje", habits, entries, "2027-01-06")).toBe("");
    expect(describeDay("proyectos", habits, entries, day)).toBe("");
  });
});
