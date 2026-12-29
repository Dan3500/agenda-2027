"use client";

import { useState } from "react";
import {
  addDays,
  canLogOn,
  daysOfWeek,
  FIRST_DAY,
  longDay,
  weekdayName,
  weekOf,
  type Day,
} from "@/domain/dates";
import { areaRatio, type Habit, type HabitEntry } from "@/domain/progress";
import type { Metric } from "@/domain/metrics";
import type { Expense, MoneyGoals } from "@/server/agenda/money";
import { PendingLink } from "../../_ui/pending-link";
import { Aurora } from "../../_ui/screen";
import { RingGradients, type RingArea } from "./areas";
import { HabitPanel } from "./habit-panel";
import { MoneyPanel } from "./money-panel";
import { useEntries, type SaveStatus } from "./use-entries";
import { WeekRings } from "./week-rings";
import { WeightRow } from "./weight-row";

const AREAS: RingArea[] = ["fisico", "aprendizaje", "proyectos"];
const LETTERS = ["L", "M", "X", "J", "V", "S", "D"];
const STATUS: Record<SaveStatus, string> = {
  idle: "",
  saving: "Guardando…",
  saved: "Guardado",
  error: "No se ha guardado",
};
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type Props = {
  today: Day;
  week: Day;
  habits: Habit[];
  entries: HabitEntry[];
  figures: { metrics: Metric[]; expenses: Expense[]; goals: MoneyGoals };
};

/** La semana, sus anillos y lo que se registra cada día. */
export function Today({ today, week, habits, entries: fromServer, figures }: Props) {
  const days = daysOfWeek(week);
  const started = today >= FIRST_DAY;
  const start = week < FIRST_DAY ? FIRST_DAY : week; // la primera semana empieza el 1 de enero
  const initialDay = started && days.includes(today) ? today : start;
  const [day, setDay] = useState(initialDay);
  const { entries, save, status, setStatus } = useEntries(fromServer);

  const ratios = AREAS.flatMap((area): [RingArea, number][] => {
    const ratio = areaRatio(area, habits, entries, week);
    return ratio === null ? [] : [[area, ratio]];
  });
  const arrow = "flex size-11 items-center justify-center text-4xl leading-none focus-visible:outline-white";

  return (
    <>
      <Aurora />
      <RingGradients />
      <header className="text-white">
        <div className="mx-auto flex max-w-md flex-col gap-4 px-3.5 pt-6">
          <div className="flex items-baseline justify-between gap-3 px-1.5">
            <h1 className="text-[34px] leading-tight font-extrabold tracking-tight">
              {day === today ? "Hoy" : capitalize(weekdayName(day))}
            </h1>
            <p role="status" className="text-sm font-semibold">
              {STATUS[status]}
            </p>
          </div>
          <div className="-my-2 flex items-center justify-between">
            {week > weekOf(FIRST_DAY) ? (
              <PendingLink href={`/?semana=${addDays(week, -7)}`} label="Semana anterior" className={arrow}>
                ‹
              </PendingLink>
            ) : (
              <span className="size-11" />
            )}
            <p className="font-medium">{longDay(day)}</p>
            {addDays(week, 7) <= today ? (
              <PendingLink href={`/?semana=${addDays(week, 7)}`} label="Semana siguiente" className={arrow}>
                ›
              </PendingLink>
            ) : (
              <span className="size-11" />
            )}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((date, index) => {
              const selected = date === day;
              const logged = entries.some((entry) => entry.day === date && entry.value > 0);
              return (
                <button
                  key={date}
                  type="button"
                  aria-pressed={selected}
                  aria-label={longDay(date)}
                  disabled={!canLogOn(date, today)}
                  onClick={() => setDay(date)}
                  className={`flex min-h-16 flex-col items-center justify-center rounded-2xl focus-visible:outline-white disabled:opacity-70 ${selected ? "bg-white/90 text-[#4a1391]" : ""}`}
                >
                  <span className="text-[13px] font-medium">{LETTERS[index]}</span>
                  <span className="text-lg leading-tight font-bold">{Number(date.slice(8))}</span>
                  <span
                    className={`mt-0.5 size-1.5 rounded-full ${logged ? (selected ? "bg-[#d6006c]" : "bg-white") : ""}`}
                  />
                </button>
              );
            })}
          </div>
          <WeekRings ratios={ratios} />
        </div>
      </header>

      <div className="mx-auto flex max-w-md flex-col gap-3.5 px-3.5 pt-3.5">
        {!started && (
          <p className="rounded-3xl bg-frost px-4 py-3 font-medium glass">
            Podrás empezar a apuntar el {longDay(FIRST_DAY)}.
          </p>
        )}
        {AREAS.map((area) => (
          <HabitPanel
            key={area}
            area={area}
            habits={habits}
            entries={entries}
            day={day}
            disabled={!canLogOn(day, today)}
            onChange={(habit, value) => save({ habitId: habit.id, day, value })}
          >
            {area === "fisico" && (
              <WeightRow
                key={day}
                metrics={figures.metrics}
                day={day}
                disabled={!canLogOn(day, today)}
                onStatus={setStatus}
              />
            )}
          </HabitPanel>
        ))}
        <MoneyPanel
          key={day}
          {...figures}
          day={day}
          disabled={!canLogOn(day, today)}
          onStatus={setStatus}
        />
      </div>
    </>
  );
}
