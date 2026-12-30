import type { Day } from "@/domain/dates";
import { describeWeightChange, periodOf, valueOn, weightChange, type Metric } from "@/domain/metrics";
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
      <p className="text-sm">
        {value === null ? "Una vez por fin de semana" : describeWeightChange(weightChange(metrics, day))}
      </p>
    </AmountRow>
  );
}
