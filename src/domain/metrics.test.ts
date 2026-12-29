import { expect, it } from "vitest";
import { investedSoFar, periodOf, valueOn, weightChange, type Metric } from "./metrics";

const weight = (period: string, value: number): Metric => ({ kind: "weight", period, value });
const invested = (period: string, value: number): Metric => ({ kind: "invested", period, value });

it("el peso va por fin de semana y el dinero, por mes", () => {
  expect(periodOf("weight", "2027-01-17")).toBe("2027-01-16");
  expect(periodOf("weight", "2027-01-15")).toBeNull();
  expect(periodOf("savings", "2027-01-31")).toBe("2027-01-01");
  expect(periodOf("invested", "2027-02-01")).toBe("2027-02-01");
});

it("encuentra el valor del periodo de ese día, sin mezclar tipos", () => {
  const metrics = [weight("2027-01-16", 71.2), invested("2027-01-01", 200)];
  expect(valueOn(metrics, "weight", "2027-01-17")).toBe(71.2);
  expect(valueOn(metrics, "weight", "2027-01-09")).toBeNull();
  expect(valueOn(metrics, "invested", "2027-01-20")).toBe(200);
  expect(valueOn(metrics, "savings", "2027-01-20")).toBeNull();
});

it("compara el peso con el último anterior, aunque falten fines de semana", () => {
  const metrics = [weight("2027-01-30", 70.8), weight("2027-01-02", 72), weight("2027-01-09", 71.3)];
  expect(weightChange(metrics, "2027-01-31")).toBe(-0.5);
  expect(weightChange(metrics, "2027-01-10")).toBe(-0.7);
  expect(weightChange(metrics, "2027-01-02")).toBeNull();
  expect(weightChange(metrics, "2027-01-16")).toBeNull();
});

it("suma lo aportado en el año hasta ese mes", () => {
  const metrics = [
    invested("2027-01-01", 100.1),
    invested("2027-02-01", 200.2),
    invested("2027-03-01", 50),
    invested("2026-12-01", 999),
    weight("2027-01-02", 72),
  ];
  expect(investedSoFar(metrics, "2027-02-10")).toBe(300.3);
  expect(investedSoFar(metrics, "2027-03-01")).toBe(350.3);
  expect(investedSoFar([], "2027-01-01")).toBe(0);
});
