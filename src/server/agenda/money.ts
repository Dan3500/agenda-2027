import { and, asc, eq, gte, isNull, lt } from "drizzle-orm";
import { addDays, canLogOn, monthOf, type Day } from "@/domain/dates";
import { periodOf, type Metric, type MetricKind } from "@/domain/metrics";
import { MAX_EUROS } from "@/domain/money";
import type { Db } from "../db/client";
import { expenses, goals, metrics } from "../db/schema";

export type Expense = { id: number; day: Day; amount: number; note: string | null };

/** Lo que hay que saber de las metas de dinero. Null si no se ha puesto. */
export type MoneyGoals = {
  startBalance: number | null;
  monthlySavings: number | null;
  maxSpending: number | null;
};

const activeGoals = (userId: number) => and(eq(goals.userId, userId), isNull(goals.archivedOn));

/** Peso, ahorro y aportaciones de todo el año, y los gastos de los meses de esa semana. */
export async function loadFigures(
  db: Db,
  userId: number,
  week: Day,
): Promise<{ metrics: Metric[]; expenses: Expense[]; goals: MoneyGoals }> {
  const firstDay = `${monthOf(week)}-01`;
  // El día 1 más 31 días siempre cae en el mes siguiente.
  const nextMonth = `${monthOf(addDays(`${monthOf(addDays(week, 6))}-01`, 31))}-01`;
  const [metricRows, expenseRows, goalRows] = await Promise.all([
    db
      .select({ kind: metrics.kind, period: metrics.period, value: metrics.value })
      .from(metrics)
      .where(eq(metrics.userId, userId)),
    db
      .select({ id: expenses.id, day: expenses.day, amount: expenses.amount, note: expenses.note })
      .from(expenses)
      .where(and(eq(expenses.userId, userId), gte(expenses.day, firstDay), lt(expenses.day, nextMonth)))
      .orderBy(asc(expenses.day), asc(expenses.id)),
    db
      .select({ metric: goals.metric, monthly: goals.monthlyAmount, start: goals.startValue })
      .from(goals)
      .where(activeGoals(userId)),
  ]);
  const savings = goalRows.find((goal) => goal.metric === "savings");
  const spending = goalRows.find((goal) => goal.metric === "spending");
  return {
    metrics: metricRows,
    expenses: expenseRows,
    goals: {
      startBalance: savings?.start ?? null,
      monthlySavings: savings?.monthly ?? null,
      maxSpending: spending?.monthly ?? null,
    },
  };
}

const LIMITS: Record<MetricKind, [number, number]> = {
  weight: [20, 400],
  savings: [0, MAX_EUROS],
  invested: [0, MAX_EUROS],
};

/** Guarda o corrige el valor de su periodo. Devuelve false si no se puede registrar. */
export async function saveMetric(
  db: Db,
  userId: number,
  { kind, day, value }: { kind: MetricKind; day: Day; value: number },
  today: Day,
): Promise<boolean> {
  const period = periodOf(kind, day);
  const [min, max] = LIMITS[kind];
  if (!canLogOn(day, today) || period === null || value < min || value > max) return false;
  await db
    .insert(metrics)
    .values({ userId, kind, period, value })
    .onDuplicateKeyUpdate({ set: { value } });
  return true;
}

export async function addExpense(
  db: Db,
  userId: number,
  { day, amount, note }: Omit<Expense, "id">,
  today: Day,
): Promise<boolean> {
  if (!canLogOn(day, today) || amount <= 0 || amount > MAX_EUROS) return false;
  await db.insert(expenses).values({ userId, day, amount, note });
  return true;
}

export async function deleteExpense(db: Db, userId: number, id: number): Promise<boolean> {
  const [{ affectedRows }] = await db
    .delete(expenses)
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId)));
  return affectedRows > 0;
}

/** El saldo con el que empieza el año, del que parte el objetivo de ahorro. */
export async function saveStartBalance(db: Db, userId: number, value: number): Promise<boolean> {
  if (value < 0 || value > MAX_EUROS) return false;
  // Se cuenta lo encontrado, no lo cambiado: repetir el mismo saldo también vale.
  const [goal] = await db
    .select({ id: goals.id })
    .from(goals)
    .where(and(activeGoals(userId), eq(goals.metric, "savings")));
  if (!goal) return false;
  await db.update(goals).set({ startValue: value }).where(eq(goals.id, goal.id));
  return true;
}
