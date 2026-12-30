import Link from "next/link";
import { areasByDay, daysOfMonth, monthsOf, monthToShow } from "@/domain/calendar";
import { dayInMadrid, monthName } from "@/domain/dates";
import { loadPeriod } from "@/server/agenda/entries";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { Screen } from "../../_ui/screen";
import { MonthView } from "./month-view";
import { YearView } from "./year-view";

const YEAR = 2027;

type Props = { searchParams: Promise<{ mes?: string | string[]; vista?: string | string[] }> };

export default async function CalendarPage({ searchParams }: Props) {
  const { userId } = await requirePageSession();
  const { mes, vista } = await searchParams;
  const today = dayInMadrid(new Date());

  if (vista === "anio") {
    const { habits, entries } = await loadPeriod(getDb(), userId, `${YEAR}-01-01`, `${YEAR}-12-31`);
    return (
      <Screen title={String(YEAR)} bare aside={<Views year />}>
        <YearView months={monthsOf(YEAR)} areas={areasByDay(habits, entries)} today={today} />
      </Screen>
    );
  }

  const month = monthToShow(typeof mes === "string" ? mes : undefined, today);
  const days = daysOfMonth(month);
  const { habits, entries } = await loadPeriod(getDb(), userId, days[0]!, days.at(-1)!);
  const name = monthName(month);
  return (
    <Screen title={name[0]!.toUpperCase() + name.slice(1)} bare aside={<Views />}>
      <MonthView key={`${month} ${today}`} month={month} today={today} habits={habits} entries={entries} />
    </Screen>
  );
}

function Views({ year = false }: { year?: boolean }) {
  const tab = (active: boolean) =>
    `flex min-h-11 items-center rounded-xl px-4 font-semibold focus-visible:outline-white ${active ? "bg-white/90 text-[#4a1391]" : ""}`;
  return (
    <nav aria-label="Vista" className="flex rounded-2xl bg-inset p-1">
      <Link href="/calendario" aria-current={year ? undefined : "page"} className={tab(!year)}>
        Mes
      </Link>
      <Link href="/calendario?vista=anio" aria-current={year ? "page" : undefined} className={tab(year)}>
        Año
      </Link>
    </nav>
  );
}
