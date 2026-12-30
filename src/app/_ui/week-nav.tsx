import { addDays, FIRST_DAY, type Day } from "@/domain/dates";
import { PendingLink } from "./pending-link";

const arrow = "flex size-11 items-center justify-center text-4xl leading-none focus-visible:outline-white";

type Props = { path: string; week: Day; today: Day; text: string };

/** Flechas para cambiar de semana, sin salirse de lo que se puede registrar. */
export function WeekNav({ path, week, today, text }: Props) {
  const previous = addDays(week, -7);
  const next = addDays(week, 7);
  return (
    <div className="flex items-center justify-between text-white">
      {previous >= FIRST_DAY ? (
        <PendingLink href={`${path}?semana=${previous}`} label="Semana anterior" className={arrow}>
          ‹
        </PendingLink>
      ) : (
        <span className="size-11" />
      )}
      <p className="font-medium">{text}</p>
      {next <= today ? (
        <PendingLink href={`${path}?semana=${next}`} label="Semana siguiente" className={arrow}>
          ›
        </PendingLink>
      ) : (
        <span className="size-11" />
      )}
    </div>
  );
}
