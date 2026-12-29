import { expect, it } from "vitest";
import { expectedSavings, monthSpending } from "./money";

it.each([
  ["2027-01", 2200],
  ["2027-02", 2400],
  ["2027-12", 4400],
])("partiendo de 2.000 € y sumando 200 al mes, en %s tocan %i €", (month, expected) => {
  expect(expectedSavings(2000, 200, month)).toBe(expected);
});

it.each([
  [[], { spent: 0, left: 400, over: false }],
  [[100.1, 299.9], { spent: 400, left: 0, over: false }], // Justo en el máximo no se pasa.
  [[0.1, 0.2, 399.71], { spent: 400.01, left: -0.01, over: true }],
])("con un máximo de 400 € y gastos %j", (amounts, expected) => {
  expect(monthSpending(amounts, 400)).toEqual(expected);
});
