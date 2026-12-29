"use client";

import Link from "next/link";
import { useState } from "react";
import { areasByDay, blanksBefore, daysOfMonth, describeDay, neighbours } from "@/domain/calendar";
import { canLogOn, longDay, monthName, type Day, type Month } from "@/domain/dates";
import type { Area, Habit, HabitEntry } from "@/domain/progress";
import { AREAS, RING_AREAS, RingGradients } from "../../_ui/areas";
import { PendingLink } from "../../_ui/pending-link";
import { Ring } from "../../_ui/ring";
import { primaryButton } from "../../_ui/styles";

const LETTERS = ["L", "M", "X", "J", "V", "S", "D"];
const card = "rounded-3xl bg-frost glass";
const arrow = "flex min-h-11 items-center rounded-2xl bg-ink/10 px-4 text-[15px] font-semibold";

type Props = { month: Month; today: Day; habits: Habit[]; entries: HabitEntry[] };

export function MonthView({ month, today, habits, entries }: Props) {
  const days = daysOfMonth(month);
  const loggable = days.filter((day) => canLogOn(day, today));
  const [day, setDay] = useState(loggable.includes(today) ? today : (loggable[0] ?? null));
  const areas = areasByDay(habits, entries);
  const { previous, next } = neighbours(month);

  return (
    <div className="flex flex-col gap-3.5">
      <RingGradients />
      <section aria-label="Días del mes" className={`${card} px-3 py-3.5`}>
        <div className="mb-3 flex justify-between gap-3">
          {previous ? (
            <PendingLink href={`/calendario?mes=${previous}`} label="Mes anterior" className={arrow}>
              Anterior
            </PendingLink>
          ) : (
            <span />
          )}
          {next && (
            <PendingLink href={`/calendario?mes=${next}`} label="Mes siguiente" className={arrow}>
              Siguiente
            </PendingLink>
          )}
        </div>
        <div className="grid grid-cols-7 gap-y-1.5 text-center">
          {LETTERS.map((letter) => (
            <span key={letter} aria-hidden="true" className="text-[13px] font-medium text-soft">
              {letter}
            </span>
          ))}
          {Array.from({ length: blanksBefore(month) }, (_, index) => (
            <span key={index} />
          ))}
          {days.map((date) => (
            <DayButton
              key={date}
              day={date}
              areas={areas[date] ?? []}
              selected={date === day}
              disabled={!canLogOn(date, today)}
              onSelect={() => setDay(date)}
            />
          ))}
        </div>
      </section>

      {day && (
        <section aria-labelledby="day-title" className={`${card} flex flex-col gap-3 px-4 py-5`}>
          <h2 id="day-title" className="text-xl font-bold first-letter:uppercase">
            {longDay(day)}
          </h2>
          <dl className="flex flex-col gap-3">
            {RING_AREAS.map((area) => (
              <div key={area} className="flex items-baseline justify-between gap-3">
                <dt className={`font-semibold ${AREAS[area].text}`}>{AREAS[area].name}</dt>
                <dd className="text-right">
                  {describeDay(area, habits, entries, day) || "Nada apuntado"}
                </dd>
              </div>
            ))}
          </dl>
          <Link href={`/?dia=${day}`} className={primaryButton}>
            Editar este día
          </Link>
        </section>
      )}

      {loggable.length > 0 && <Totals month={month} days={days.length} areas={Object.values(areas)} />}
    </div>
  );
}

type DayButtonProps = {
  day: Day;
  areas: Area[];
  selected: boolean;
  disabled: boolean;
  onSelect: () => void;
};

const RADIUS = 19;
const THIRD = (2 * Math.PI * RADIUS) / 3;
const GAP = 6;

/** Un día con su anillo partido en tres: una parte por área. */
function DayButton({ day, areas, selected, disabled, onSelect }: DayButtonProps) {
  const names = RING_AREAS.filter((area) => areas.includes(area)).map((area) => AREAS[area].name);
  return (
    <button
      type="button"
      aria-pressed={selected}
      aria-label={`${longDay(day)}: ${names.join(", ") || "nada apuntado"}`}
      disabled={disabled}
      onClick={onSelect}
      className="relative flex h-12 items-center justify-center rounded-xl disabled:text-soft"
    >
      {!disabled && (
        <svg aria-hidden="true" viewBox="0 0 44 44" fill="none" className="absolute size-11">
          {RING_AREAS.map((area, index) => (
            <circle
              key={area}
              cx="22"
              cy="22"
              r={RADIUS}
              strokeWidth="5"
              strokeDasharray={`${(THIRD - GAP).toFixed(1)} 200`}
              strokeDashoffset={(-(THIRD * index + GAP / 2)).toFixed(1)}
              transform="rotate(-90 22 22)"
              className={areas.includes(area) ? AREAS[area].stroke : "stroke-ink/10"}
            />
          ))}
        </svg>
      )}
      <span
        className={`flex size-7 items-center justify-center rounded-full text-[15px] font-bold ${selected ? "bg-ink text-ground" : ""}`}
      >
        {Number(day.slice(8))}
      </span>
    </button>
  );
}

function Totals({ month, days, areas }: { month: Month; days: number; areas: Area[][] }) {
  return (
    <section aria-labelledby="totals-title" className={`${card} flex flex-col gap-4 px-4 py-5`}>
      <h2 id="totals-title" className="text-xl font-bold first-letter:uppercase">
        {monthName(month)}, en total
      </h2>
      <dl className="grid grid-cols-3 gap-2.5">
        {RING_AREAS.map((area) => {
          const count = areas.filter((list) => list.includes(area)).length;
          return (
            <div key={area} className="flex flex-col-reverse items-center gap-2">
              <dt className={`text-sm font-semibold ${AREAS[area].text}`}>{AREAS[area].name}</dt>
              <dd className="relative flex items-center justify-center">
                <Ring
                  size={92}
                  width={11}
                  ratio={count / days}
                  track={AREAS[area].track}
                  gradient={`ring-${area}`}
                />
                <span className="absolute text-2xl font-extrabold">{count}</span>
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="text-sm text-soft">Días del mes con algo apuntado en cada área.</p>
    </section>
  );
}
