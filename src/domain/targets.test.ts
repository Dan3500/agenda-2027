import { describe, expect, it } from "vitest";
import { targetFor, weekProgress } from "./targets";

const targets = [
  { from: "2027-02-01", amount: 5 },
  { from: "2026-12-28", amount: 3 },
];

describe("objetivo de cada semana", () => {
  it.each([
    ["2026-12-21", null],
    ["2026-12-28", 3],
    ["2027-01-25", 3], // Cambiarlo en febrero no altera enero.
    ["2027-02-01", 5],
    ["2027-06-07", 5],
  ])("semana del %s → %s", (week, amount) => {
    expect(targetFor(targets, week)).toBe(amount);
    expect(targetFor(targets.toReversed(), week)).toBe(amount);
  });
});

describe("progreso semanal", () => {
  const entries = [
    { day: "2027-01-10", value: 30 }, // Domingo anterior.
    { day: "2027-01-11", value: 30 }, // Lunes.
    { day: "2027-01-13", value: 45 },
    { day: "2027-01-14", value: 0 }, // Apuntado a cero: no cuenta.
    { day: "2027-01-17", value: 15 }, // Domingo.
    { day: "2027-01-18", value: 30 }, // Lunes siguiente.
  ];

  it("por veces, cuenta los días hechos de lunes a domingo", () => {
    const progress = weekProgress("times", [{ from: "2027-01-04", amount: 4 }], entries, "2027-01-15");
    expect(progress).toEqual({ done: 3, target: 4, ratio: 0.75, met: false });
  });

  it("por cantidad, suma lo apuntado y la barra no pasa del 100 %", () => {
    const progress = weekProgress("quantity", [{ from: "2027-01-04", amount: 60 }], entries, "2027-01-17");
    expect(progress).toEqual({ done: 90, target: 60, ratio: 1, met: true });
  });

  it("llegar justo al objetivo lo cumple", () => {
    const progress = weekProgress("times", [{ from: "2027-01-04", amount: 3 }], entries, "2027-01-11");
    expect(progress).toMatchObject({ ratio: 1, met: true });
  });

  it("sin objetivo esa semana, muestra lo hecho y no lo da por cumplido", () => {
    const progress = weekProgress("times", [{ from: "2027-02-01", amount: 3 }], entries, "2027-01-11");
    expect(progress).toEqual({ done: 3, target: null, ratio: 0, met: false });
  });
});
