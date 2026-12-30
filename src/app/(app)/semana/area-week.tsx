import { daysOfWeek, weekdayName, type Day } from "@/domain/dates";
import { habitWeek, type Habit, type HabitEntry } from "@/domain/progress";
import { daysDone } from "@/domain/week";
import { AREAS, type RingArea } from "../../_ui/areas";

const LETTERS = ["L", "M", "X", "J", "V", "S", "D"];

type Props = { area: RingArea; habits: Habit[]; entries: HabitEntry[]; week: Day };

/** Los hábitos de un área: el total de la semana y qué días se hizo algo. */
export function AreaWeek({ area, habits, entries, week }: Props) {
  const own = habits.filter((habit) => habit.area === area);
  if (own.length === 0) return null;
  const { name, text, fill } = AREAS[area];
  return (
    <section aria-labelledby={`week-${area}`} className="rounded-3xl bg-frost px-4 py-5 glass">
      <h2 id={`week-${area}`} className={`text-xl font-bold ${text}`}>
        {name}
      </h2>
      <ul className="divide-y divide-ink/10">
        {own.map((habit) => {
          const done = daysDone(habit, entries, week);
          return (
            <li key={habit.id} className="py-3 last:pb-0">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="font-semibold">{habit.name}</h3>
                <p className="text-sm">{habitWeek(habit, entries, week).text}</p>
              </div>
              <p className="sr-only">Días: {done.map(weekdayName).join(", ") || "ninguno"}</p>
              <div aria-hidden="true" className="mt-2 grid grid-cols-7 gap-1.5">
                {daysOfWeek(week).map((day, index) => (
                  <span
                    key={day}
                    className={`rounded-lg py-1 text-center text-[13px] font-semibold ${done.includes(day) ? fill : "bg-ink/8 text-soft"}`}
                  >
                    {LETTERS[index]}
                  </span>
                ))}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
