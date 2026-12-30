import Link from "next/link";
import { blanksBefore, daysOfMonth } from "@/domain/calendar";
import { monthName, type Day, type Month } from "@/domain/dates";
import type { Area } from "@/domain/progress";

/** Según cuántas áreas tienen algo ese día. */
const LEVELS = [
  "bg-ink/10",
  "bg-level-1",
  "bg-level-2 text-ground",
  "bg-level-3 text-ground",
];

type Props = { months: Month[]; areas: Record<Day, Area[]>; today: Day };

/** Los doce meses. Cada uno lleva a su vista de mes. */
export function YearView({ months, areas, today }: Props) {
  return (
    <div className="rounded-3xl bg-frost px-3.5 py-5 glass">
      <ul className="grid grid-cols-2 gap-x-4.5 gap-y-6">
        {months.map((month) => {
          const days = daysOfMonth(month);
          const active = days.filter((day) => areas[day]).length;
          return (
            <li key={month}>
              <Link
                href={`/calendario?mes=${month}`}
                prefetch={false}
                aria-label={`Abrir ${monthName(month)}: ${active} ${active === 1 ? "día" : "días"} con algo apuntado`}
                className="block rounded-lg active:opacity-70"
              >
                <span className="mb-1.5 block font-bold first-letter:uppercase">{monthName(month)}</span>
                <span className="grid grid-cols-7 gap-0.5">
                  {Array.from({ length: blanksBefore(month) }, (_, index) => (
                    <span key={index} />
                  ))}
                  {days.map((day) => (
                    <span
                      key={day}
                      className={`flex h-5.5 items-center justify-center rounded-md text-[11px] font-semibold ${day > today ? "text-soft" : LEVELS[areas[day]?.length ?? 0]}`}
                    >
                      {Number(day.slice(8))}
                    </span>
                  ))}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 flex items-center gap-2 text-sm text-soft">
        Áreas en el día: ninguna
        {LEVELS.map((level) => (
          <span key={level} aria-hidden="true" className={`size-4.5 rounded-[5px] ${level}`} />
        ))}
        tres
      </p>
    </div>
  );
}
