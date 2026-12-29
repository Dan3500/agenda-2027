import type { Month } from "./dates";

const cents = (euros: number) => Math.round(euros * 100);

/**
 * Lo que debería haber ahorrado al terminar ese mes de 2027. Se cuenta desde el inicio
 * del año, así que un mes flojo no baja el listón del siguiente.
 */
export function expectedSavings(start: number, monthlyIncrease: number, month: Month): number {
  const monthsPassed = Number(month.slice(0, 4)) * 12 + Number(month.slice(5)) - 2027 * 12;
  return (cents(start) + cents(monthlyIncrease) * monthsPassed) / 100;
}

/** Gastado en el mes. `left` es negativo si se ha pasado del máximo. */
export function monthSpending(amounts: readonly number[], max: number) {
  // En céntimos: sumar decimales arrastra errores (0,1 + 0,2 no da 0,3).
  const spent = amounts.reduce((sum, amount) => sum + cents(amount), 0);
  return { spent: spent / 100, left: (cents(max) - spent) / 100, over: spent > cents(max) };
}
