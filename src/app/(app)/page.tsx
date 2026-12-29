import Link from "next/link";
import { dayInMadrid, weekToShow } from "@/domain/dates";
import { loadWeek } from "@/server/agenda/entries";
import { loadFigures } from "@/server/agenda/money";
import { hasRecoveryCode } from "@/server/auth/recovery";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { textLink } from "../_ui/styles";
import { Today } from "./hoy/today";

type Props = { searchParams: Promise<{ semana?: string | string[] }> };

export default async function HomePage({ searchParams }: Props) {
  const { userId } = await requirePageSession();
  const { semana } = await searchParams;
  const today = dayInMadrid(new Date());
  const week = weekToShow(typeof semana === "string" ? semana : undefined, today);
  const db = getDb();
  const [{ habits, entries }, figures, hasCode] = await Promise.all([
    loadWeek(db, userId, week),
    loadFigures(db, userId, week),
    hasRecoveryCode(db, userId),
  ]);
  return (
    <main className="relative min-h-lvh pt-(--safe-top) pb-[calc(7rem+var(--safe-bottom))]">
      {/* La clave reinicia la pantalla al cambiar de semana o de día. */}
      <Today
        key={`${week} ${today}`}
        today={today}
        week={week}
        habits={habits}
        entries={entries}
        figures={figures}
      />
      {!hasCode && (
        <p className="mx-auto max-w-md px-5 pt-4 text-white">
          <Link href="/codigo" className={textLink}>
            Crea tu código de recuperación
          </Link>
        </p>
      )}
    </main>
  );
}
