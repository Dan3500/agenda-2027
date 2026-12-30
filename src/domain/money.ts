import { monthOf, type Day, type Month } from "./dates";

const cents = (euros: number) => Math.round(euros * 100);

/**
 * Lo que debería haber ahorrado al terminar ese mes de 2027. Se cuenta desde el inicio
 * del año, así que un mes flojo no baja el listón del siguiente.
 */
export function expectedSavings(start: number, monthlyIncrease: number, month: Month): number {
  const monthsPassed = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 2027 * 12;
  return (cents(start) + cents(monthlyIncrease) * monthsPassed) / 100;
}

/** Suma en céntimos: con decimales, 0,1 + 0,2 no da 0,3. */
export const total = (amounts: readonly number[]): number =>
  amounts.reduce((sum, amount) => sum + cents(amount), 0) / 100;

/**
 * Gastado en el mes. `left` es negativo si se ha pasado del máximo, y `ratio` es la parte
 * del máximo gastada, que entonces supera el 1.
 */
export function monthSpending(amounts: readonly number[], max: number) {
  const spent = cents(total(amounts));
  const over = spent > cents(max);
  const ratio = max > 0 ? spent / cents(max) : Number(over);
  return { spent: spent / 100, left: (cents(max) - spent) / 100, over, ratio };
}

/** Los gastos del mes de ese día. */
export const inMonthOf = <T extends { day: Day }>(expenses: readonly T[], day: Day): T[] =>
  expenses.filter((expense) => monthOf(expense.day) === monthOf(day));

/** La parte del máximo del mes ya gastada. Null si no hay máximo. */
export const spendingRatio = (
  expenses: readonly { day: Day; amount: number }[],
  max: number | null,
  day: Day,
): number | null =>
  max === null ? null : monthSpending(inMonthOf(expenses, day).map(({ amount }) => amount), max).ratio;

/** Lo más que se puede apuntar de una vez: descarta un cero de más. */
export const MAX_EUROS = 9_999_999;

/**
 * Lee un número escrito a mano: «12,5», «12.50» o «1.234,50». Null si no lo es o si
 * tiene más de dos decimales.
 */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[\s€]/g, "");
  // Un punto seguido de tres cifras separa los miles.
  const plain = /^\d{1,3}(\.\d{3})+(,\d*)?$/.test(clean) ? clean.replaceAll(".", "") : clean;
  const normal = plain.replace(",", ".");
  return /^\d+(\.\d{0,2})?$/.test(normal) ? Number(normal) : null;
}

const format = (value: number, decimals: number): string =>
  value.toLocaleString("es-ES", {
    useGrouping: "always",
    minimumFractionDigits: decimals,
    maximumFractionDigits: 2,
  });

/** Con los decimales justos: «71,9», «3.000». */
export const formatAmount = (value: number): string => format(value, 0);

/** «1.234,50 €» o «3.000 €». Con espacio duro, para que el símbolo no salte de línea. */
export const formatEuros = (value: number): string =>
  `${format(value, Number.isInteger(value) ? 0 : 2)}\u00a0€`;

/** Diferencia exacta en céntimos: 0,3 − 0,1 da 0,2. */
export const difference = (value: number, other: number): number =>
  (cents(value) - cents(other)) / 100;
