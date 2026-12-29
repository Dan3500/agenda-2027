import type { ReactNode } from "react";
import type { Day } from "@/domain/dates";
import { habitWeek, type Habit, type HabitEntry } from "@/domain/progress";
import { RATINGS } from "@/domain/ratings";
import { AREAS, type RingArea } from "../../_ui/areas";
import { Ring } from "../../_ui/ring";

const FOCUS = "focus-visible:outline-white disabled:opacity-60";

type Props = {
  area: RingArea;
  habits: Habit[];
  entries: HabitEntry[];
  day: Day;
  disabled: boolean;
  onChange: (habit: Habit, value: number) => void;
  /** Lo que va al final del panel. */
  children?: ReactNode;
};

/** Los hábitos de un área, con un control distinto según cómo se mide cada uno. */
export function HabitPanel({ area, habits, entries, day, disabled, onChange, children }: Props) {
  const own = habits.filter((habit) => habit.area === area);
  if (own.length === 0) return null;
  const style = AREAS[area];
  const valueOf = (habit: Habit) =>
    entries.find((entry) => entry.habitId === habit.id && entry.day === day)?.value ?? 0;
  const ofKind = (kind: Habit["kind"]) => own.filter((habit) => habit.kind === kind);

  return (
    <section
      aria-labelledby={`panel-${area}`}
      className={`flex flex-col gap-4 rounded-3xl px-4 py-5 text-white glass ${style.panel}`}
    >
      <h2 id={`panel-${area}`} className="text-xl font-bold">
        {style.name}
      </h2>

      {ofKind("times").length > 0 && (
        <div className="grid grid-cols-2 gap-2.5">
          {ofKind("times").map((habit) => {
            const done = valueOf(habit) > 0;
            const { ratio, text } = habitWeek(habit, entries, day);
            return (
              <button
                key={habit.id}
                type="button"
                aria-pressed={done}
                disabled={disabled}
                onClick={() => onChange(habit, done ? 0 : 1)}
                className={`flex min-h-28 flex-col justify-between rounded-2xl p-3.5 text-left ${FOCUS} ${done ? style.marked : "bg-inset inset-ring inset-ring-white/15"}`}
              >
                <span className="text-lg font-bold">{habit.name}</span>
                <span className="flex items-center gap-2.5 font-semibold">
                  <Ring
                    size={44}
                    width={7}
                    ratio={ratio}
                    track={done ? style.track : style.glowTrack}
                    gradient={`${done ? "ring" : "glow"}-${area}`}
                    done={done}
                  />
                  {text}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {ofKind("rating").map((habit) => (
        <fieldset key={habit.id} disabled={disabled}>
          <div className="mb-2.5 flex items-baseline justify-between gap-3">
            <legend className="float-left font-semibold">{habit.name}</legend>
            <span className="text-sm">{habitWeek(habit, entries, day).text}</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {Object.entries(RATINGS).map(([level, name]) => {
              const marked = valueOf(habit) === Number(level);
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={marked}
                  onClick={() => onChange(habit, marked ? 0 : Number(level))}
                  className={`min-h-12 rounded-xl text-[13px] font-semibold ${FOCUS} ${marked ? style.marked : "bg-inset inset-ring inset-ring-white/15"}`}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}

      {ofKind("quantity").map((habit) => {
        const { ratio, text } = habitWeek(habit, entries, day);
        const value = valueOf(habit);
        const step = habit.unit === "min" ? 15 : 1;
        const unit = habit.unit === "min" ? "minutos" : (habit.unit ?? "");
        const button =
          "h-12 w-11 text-2xl font-medium focus-visible:outline-white disabled:opacity-40";
        return (
          <div key={habit.id} className="flex items-center gap-3">
            <Ring size={48} width={7} ratio={ratio} track={style.glowTrack} gradient={`glow-${area}`} />
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold">{habit.name}</h3>
              <p className="text-sm">{text}</p>
            </div>
            <div className="flex items-center rounded-2xl bg-inset inset-ring inset-ring-white/15">
              <button
                type="button"
                aria-label={`Quitar ${step} ${unit} de ${habit.name}`}
                disabled={disabled || value === 0}
                onClick={() => onChange(habit, Math.max(0, value - step))}
                className={button}
              >
                −
              </button>
              <span className="w-15 text-center text-[15px] font-bold">
                {value} {habit.unit}
              </span>
              <button
                type="button"
                aria-label={`Añadir ${step} ${unit} de ${habit.name}`}
                disabled={disabled}
                onClick={() => onChange(habit, value + step)}
                className={button}
              >
                +
              </button>
            </div>
          </div>
        );
      })}
      {children}
    </section>
  );
}
