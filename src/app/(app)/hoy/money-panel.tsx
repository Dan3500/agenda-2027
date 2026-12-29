import { useState } from "react";
import { monthName, monthOf, type Day } from "@/domain/dates";
import { investedSoFar, valueOn, type Metric } from "@/domain/metrics";
import { difference, expectedSavings, formatEuros, monthSpending } from "@/domain/money";
import type { Expense, MoneyGoals } from "@/server/agenda/money";
import { recordExpense, recordMetric, recordStartBalance, removeExpense } from "./actions";
import { AmountRow, panelButton } from "./amount-form";
import type { SaveStatus } from "./use-entries";

type Props = {
  metrics: Metric[];
  expenses: Expense[];
  goals: MoneyGoals;
  day: Day;
  disabled: boolean;
  onStatus: (status: SaveStatus) => void;
};

/** Gastos, ahorro y aportaciones del mes al que pertenece el día elegido. */
export function MoneyPanel(props: Props) {
  return (
    <section
      aria-labelledby="panel-dinero"
      className="flex flex-col gap-5 rounded-3xl bg-panel-dinero px-4 py-5 text-white glass"
    >
      <h2 id="panel-dinero" className="text-xl font-bold">
        Dinero de {monthName(monthOf(props.day))}
      </h2>
      <Spending {...props} />
      <Savings {...props} />
      <Invested {...props} />
    </section>
  );
}

function Spending({ expenses, goals, day, disabled, onStatus }: Props) {
  const ofMonth = expenses.filter((expense) => monthOf(expense.day) === monthOf(day));
  const max = goals.maxSpending;
  const { spent, left, over } = monthSpending(ofMonth.map((expense) => expense.amount), max ?? 0);
  return (
    <div className="flex flex-col gap-3">
      <AmountRow
        title={`Gastos: ${formatEuros(spent)}`}
        action="Añadir gasto"
        buttonText="Añadir"
        label="Importe en euros"
        initial={null}
        withNote
        disabled={disabled}
        onSave={(amount, note) => recordExpense({ day, amount, note })}
        onStatus={onStatus}
      >
        {max !== null && (
          <p className={`text-sm ${over ? "font-bold" : ""}`}>
            {over
              ? `Te has pasado ${formatEuros(-left)} del máximo`
              : `Te quedan ${formatEuros(left)} de ${formatEuros(max)}`}
          </p>
        )}
      </AmountRow>
      {max !== null && (
        <svg aria-hidden="true" viewBox="0 0 100 8" preserveAspectRatio="none" className="h-2 w-full rounded-full bg-inset">
          <rect
            width={max > 0 ? Math.min((spent / max) * 100, 100) : 0}
            height="8"
            className={over ? "fill-[#ffc463]" : "fill-white"}
          />
        </svg>
      )}
      {ofMonth.length > 0 && <ExpenseList expenses={ofMonth} onStatus={onStatus} />}
    </div>
  );
}

function ExpenseList({ expenses, onStatus }: Pick<Props, "expenses" | "onStatus">) {
  const [deleting, setDeleting] = useState<number | null>(null);

  async function remove({ id, amount }: Expense) {
    if (!window.confirm(`¿Borrar el gasto de ${formatEuros(amount)}?`)) return;
    setDeleting(id);
    onStatus("saving");
    const deleted = await removeExpense(id).catch(() => false);
    onStatus(deleted ? "saved" : "error");
    setDeleting(null);
  }

  return (
    <details>
      <summary className="min-h-11 cursor-pointer content-center font-medium focus-visible:outline-white">
        {expenses.length === 1 ? "Ver el gasto" : `Ver los ${expenses.length} gastos`}
      </summary>
      <ul className="divide-y divide-white/20">
        {expenses.toReversed().map((expense) => (
          <li key={expense.id} className="flex items-center gap-3 py-1.5">
            <span className="w-6 flex-none text-sm">{Number(expense.day.slice(8))}</span>
            <span className="min-w-0 flex-1 text-sm break-words">{expense.note ?? "Sin nota"}</span>
            <span className="font-semibold whitespace-nowrap">{formatEuros(expense.amount)}</span>
            <button
              type="button"
              aria-label={`Borrar el gasto de ${formatEuros(expense.amount)}`}
              disabled={deleting !== null}
              onClick={() => remove(expense)}
              className="flex size-11 flex-none items-center justify-center focus-visible:outline-white disabled:opacity-40"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
              </svg>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

function Savings({ metrics, goals, day, disabled, onStatus }: Props) {
  const [editingStart, setEditingStart] = useState(false);
  const { startBalance, monthlySavings } = goals;
  const saved = valueOn(metrics, "savings", day);

  // Vale también antes de enero: es el saldo con el que se empieza.
  if (startBalance === null || editingStart) {
    return (
      <AmountRow
        key="start"
        title="Ahorro"
        action="Poner saldo inicial"
        buttonText="Empezar"
        label="Saldo el 1 de enero, en euros"
        initial={startBalance}
        disabled={false}
        startsOpen={editingStart}
        onClose={() => setEditingStart(false)}
        onSave={recordStartBalance}
        onStatus={onStatus}
      >
        <p className="text-sm">Escribe con cuánto empiezas el año</p>
      </AmountRow>
    );
  }

  const expected =
    monthlySavings === null ? null : expectedSavings(startBalance, monthlySavings, monthOf(day));
  return (
    <AmountRow
      key="month"
      title={saved === null ? "Ahorro" : `Ahorro: ${formatEuros(saved)}`}
      action={saved === null ? "Apuntar ahorro" : "Corregir ahorro"}
      buttonText={saved === null ? "Apuntar" : "Corregir"}
      label="Total ahorrado, en euros"
      initial={saved}
      disabled={disabled}
      onSave={(value) => recordMetric({ kind: "savings", day, value })}
      onStatus={onStatus}
      footer={
        <button type="button" onClick={() => setEditingStart(true)} className={panelButton}>
          Cambiar el saldo inicial ({formatEuros(startBalance)})
        </button>
      }
    >
      {expected !== null && <p className="text-sm">{describe(saved, expected)}</p>}
    </AmountRow>
  );
}

function describe(saved: number | null, expected: number): string {
  if (saved === null) return `Este mes deberías llegar a ${formatEuros(expected)}`;
  const extra = difference(saved, expected);
  if (extra === 0) return "Justo lo previsto";
  return extra > 0
    ? `${formatEuros(extra)} más de lo previsto`
    : `Te faltan ${formatEuros(-extra)} para lo previsto`;
}

function Invested({ metrics, day, disabled, onStatus }: Props) {
  const invested = valueOn(metrics, "invested", day);
  return (
    <AmountRow
      title={invested === null ? "ETF" : `ETF: ${formatEuros(invested)}`}
      action={invested === null ? "Apuntar aportación" : "Corregir aportación"}
      buttonText={invested === null ? "Apuntar" : "Corregir"}
      label="Aportado este mes, en euros"
      initial={invested}
      disabled={disabled}
      onSave={(value) => recordMetric({ kind: "invested", day, value })}
      onStatus={onStatus}
    >
      <p className="text-sm">{formatEuros(investedSoFar(metrics, day))} aportados en el año</p>
    </AmountRow>
  );
}
