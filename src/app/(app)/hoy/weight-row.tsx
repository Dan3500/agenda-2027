import type { Day } from "@/domain/dates";
import { periodOf, valueOn, weightChange, type Metric } from "@/domain/metrics";
import { formatAmount } from "@/domain/money";
import { recordMetric } from "./actions";
import { AmountRow } from "./amount-form";
import type { SaveStatus } from "./use-entries";

type Props = {
  metrics: Metric[];
  day: Day;
  disabled: boolean;
  onStatus: (status: SaveStatus) => void;
};

/** El peso del fin de semana. De lunes a viernes no aparece. */
export function WeightRow({ metrics, day, disabled, onStatus }: Props) {
  if (periodOf("weight", day) === null) return null;
  const value = valueOn(metrics, "weight", day);
  const change = weightChange(metrics, day);
  return (
    <AmountRow
      title={value === null ? "Peso" : `Peso: ${formatAmount(value)} kg`}
      action={value === null ? "Apuntar peso" : "Corregir peso"}
      buttonText={value === null ? "Apuntar" : "Corregir"}
      label="Peso en kilos"
      initial={value}
      disabled={disabled}
      onSave={(kilos) => recordMetric({ kind: "weight", day, value: kilos })}
      onStatus={onStatus}
    >
      <p className="text-sm">{describe(value, change)}</p>
    </AmountRow>
  );
}

function describe(value: number | null, change: number | null): string {
  if (value === null) return "Una vez por fin de semana";
  if (change === null) return "Tu primer registro";
  if (change === 0) return "Igual que el anterior";
  return `${formatAmount(Math.abs(change))} kg ${change < 0 ? "menos" : "más"} que el anterior`;
}
