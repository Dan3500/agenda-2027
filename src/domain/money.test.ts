import { expect, it } from "vitest";
import { difference, expectedSavings, formatAmount, formatEuros, monthSpending, parseAmount, spendingRatio } from "./money";

it.each([
  ["2027-01", 2200],
  ["2027-02", 2400],
  ["2027-12", 4400],
])("partiendo de 2.000 € y sumando 200 al mes, en %s tocan %i €", (month, expected) => {
  expect(expectedSavings(2000, 200, month)).toBe(expected);
});

it.each([
  [[], { spent: 0, left: 400, over: false, ratio: 0 }],
  [[100.1, 299.9], { spent: 400, left: 0, over: false, ratio: 1 }], // Justo en el máximo no se pasa.
  [[0.1, 0.2, 399.71], { spent: 400.01, left: -0.01, over: true, ratio: 40001 / 40000 }],
])("con un máximo de 400 € y gastos %j", (amounts, expected) => {
  expect(monthSpending(amounts, 400)).toEqual(expected);
});

it("la parte gastada solo cuenta los gastos de ese mes", () => {
  const expenses = [
    { day: "2027-01-31", amount: 100 },
    { day: "2027-02-01", amount: 30 },
  ];
  expect(spendingRatio(expenses, 400, "2027-01-15")).toBe(0.25);
  expect(spendingRatio(expenses, 20, "2027-02-02")).toBe(1.5);
  expect(spendingRatio(expenses, null, "2027-01-15")).toBeNull();
  expect(spendingRatio([], 0, "2027-01-15")).toBe(0);
  expect(spendingRatio(expenses, 0, "2027-01-15")).toBe(1);
});

it.each([
  ["12", 12],
  ["12,5", 12.5],
  ["12.50", 12.5],
  [" 1.234,50 € ", 1234.5],
  ["2.000", 2000],
  ["1.234.567", 1234567],
  ["70,", 70],
  ["0", 0],
])("entiende «%s»", (text, expected) => {
  expect(parseAmount(text)).toBe(expected);
});

it.each(["", "abc", "-5", "1,234", "12,5,0", "1.2.3", "1e3", ",5"])("no acepta «%s»", (text) => {
  expect(parseAmount(text)).toBeNull();
});

it("escribe los euros como en España", () => {
  expect(formatEuros(3000)).toBe("3.000\u00a0€");
  expect(formatEuros(124.5)).toBe("124,50\u00a0€");
  expect(formatAmount(79.9)).toBe("79,9");
});

it("resta sin errores de decimales", () => {
  expect(difference(0.3, 0.1)).toBe(0.2);
});
