import { addDays, dayInMadrid, FIRST_DAY, weekOf, weekToShow } from "@/domain/dates";
import { describeWeightChange, valueOn, weightChange } from "@/domain/metrics";
import { formatAmount, formatEuros, spendingRatio } from "@/domain/money";
import { areaRatio } from "@/domain/progress";
import { areaChange, canReview, lastDayOf, spentInWeek, weekRange } from "@/domain/week";
import { loadWeek } from "@/server/agenda/entries";
import { loadFigures } from "@/server/agenda/money";
import { loadReview } from "@/server/agenda/reviews";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { RING_AREAS, RingGradients } from "../../_ui/areas";
import { Screen } from "../../_ui/screen";
import { WeekNav } from "../../_ui/week-nav";
import { WeekRings, type RingValue } from "../../_ui/week-rings";
import { AreaWeek } from "./area-week";
import { ReviewForm } from "./review-form";

type Props = { searchParams: Promise<{ semana?: string | string[] }> };

export default async function WeekPage({ searchParams }: Props) {
  const { userId } = await requirePageSession();
  const { semana } = await searchParams;
  const today = dayInMadrid(new Date());
  const week = weekToShow(typeof semana === "string" ? semana : undefined, today);
  const db = getDb();
  const [current, previous, { metrics, expenses, goals }, { review, focus }] = await Promise.all([
    loadWeek(db, userId, week),
    loadWeek(db, userId, addDays(week, -7)),
    loadFigures(db, userId, week),
    loadReview(db, userId, week),
  ]);

  const lastDay = lastDayOf(week, today);
  const rings = RING_AREAS.flatMap((area): RingValue[] => {
    const ratio = areaRatio(area, current.habits, current.entries, week);
    return ratio === null
      ? []
      : [{ kind: area, ratio, change: areaChange(area, current, previous, week, today) }];
  });
  // Lo gastado en el mes hasta el final de esa semana, no después.
  const spending = spendingRatio(expenses.filter(({ day }) => day <= lastDay), goals.maxSpending, lastDay);
  if (spending !== null) rings.push({ kind: "gastos", ratio: spending });

  const saturday = addDays(week, 5);
  const weight = valueOn(metrics, "weight", saturday);
  return (
    <Screen title="Semana" bare>
      <RingGradients />
      <div className="flex flex-col gap-3.5">
        <div className="-mt-4">
          <WeekNav path="/semana" week={week} today={today} text={weekRange(week)} />
        </div>
        {focus && (
          <p className="rounded-3xl bg-panel-proyectos px-4 py-3 text-white glass">
            <span className="block text-sm">Proyecto principal</span>
            <span className="text-lg font-bold break-words">{focus}</span>
          </p>
        )}
        <WeekRings values={rings} />
        <p className="px-2 text-sm text-white">
          {week > FIRST_DAY &&
            (weekOf(today) === week
              ? "Comparado con la semana pasada a estas alturas. "
              : "Comparado con la semana anterior. ")}
          {spending !== null && "Los gastos son los de todo el mes."}
        </p>
        {RING_AREAS.map((area) => (
          <AreaWeek key={area} area={area} {...current} week={week} />
        ))}
        <section aria-label="Peso y gastos" className="rounded-3xl bg-frost px-4 py-2 glass">
          <dl className="divide-y divide-ink/10">
            <Figure
              name="Peso"
              value={weight === null ? "Sin apuntar" : `${formatAmount(weight)} kg`}
              detail={weight === null ? undefined : describeWeightChange(weightChange(metrics, saturday))}
            />
            <Figure name="Gastado esta semana" value={formatEuros(spentInWeek(expenses, week))} />
          </dl>
        </section>
        {canReview(week, today) && <ReviewForm key={week} week={week} review={review} />}
      </div>
    </Screen>
  );
}

function Figure({ name, value, detail }: { name: string; value: string; detail?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-3">
      <dt className="font-semibold">{name}</dt>
      <dd className="text-right">
        <span className="font-bold">{value}</span>
        {detail && <span className="block text-sm text-soft">{detail}</span>}
      </dd>
    </div>
  );
}
