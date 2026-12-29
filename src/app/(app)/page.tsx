import { canLogOn, dayInMadrid, daysOfWeek, weekOf, weekToShow } from "@/domain/dates";
import { loadWeek } from "@/server/agenda/entries";
import { loadFigures } from "@/server/agenda/money";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { Today } from "./hoy/today";

type Props = { searchParams: Promise<{ semana?: string | string[]; dia?: string | string[] }> };

export default async function HomePage({ searchParams }: Props) {
  const { userId } = await requirePageSession();
  const { semana, dia } = await searchParams;
  const today = dayInMadrid(new Date());
  const requested = [dia, semana].find((value) => typeof value === "string");
  const week = weekToShow(requested, today);
  // `dia` lleva a un día concreto. Si no vale, se elige hoy o el lunes de esa semana.
  const chosen = typeof dia === "string" && daysOfWeek(week).includes(dia) && canLogOn(dia, today);
  const day = chosen ? dia : weekOf(today) === week ? today : week;
  const db = getDb();
  const [{ habits, entries }, figures] = await Promise.all([
    loadWeek(db, userId, week),
    loadFigures(db, userId, week),
  ]);
  return (
    <main className="relative min-h-lvh pt-(--safe-top) pb-[calc(7rem+var(--safe-bottom))]">
      {/* La clave reinicia la pantalla al ir a otra semana o si cambia el día. */}
      <Today
        key={`${day} ${today}`}
        today={today}
        week={week}
        initialDay={day}
        habits={habits}
        entries={entries}
        figures={figures}
      />
    </main>
  );
}
