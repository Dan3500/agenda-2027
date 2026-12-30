import { and, eq, inArray } from "drizzle-orm";
import { addDays, type Day } from "@/domain/dates";
import { canReview } from "@/domain/week";
import type { Db } from "../db/client";
import { weeklyReviews } from "../db/schema";

/** Los textos de una revisión. Null si se ha dejado vacío. */
export type Review = {
  wentWell: string | null;
  toAdjust: string | null;
  mainProject: string | null;
};

/** La revisión de esa semana y el proyecto que se eligió para ella en la anterior. */
export async function loadReview(
  db: Db,
  userId: number,
  week: Day,
): Promise<{ review: Review | null; focus: string | null }> {
  const previous = addDays(week, -7);
  const rows = await db
    .select({
      week: weeklyReviews.week,
      wentWell: weeklyReviews.wentWell,
      toAdjust: weeklyReviews.toAdjust,
      mainProject: weeklyReviews.mainProject,
    })
    .from(weeklyReviews)
    .where(and(eq(weeklyReviews.userId, userId), inArray(weeklyReviews.week, [previous, week])));
  const own = rows.find((row) => row.week === week);
  return {
    review: own ? { wentWell: own.wentWell, toAdjust: own.toAdjust, mainProject: own.mainProject } : null,
    focus: rows.find((row) => row.week === previous)?.mainProject ?? null,
  };
}

/** Guarda la revisión, o la borra si está vacía. Devuelve false si esa semana no se puede revisar. */
export async function saveReview(
  db: Db,
  userId: number,
  week: Day,
  review: Review,
  today: Day,
): Promise<boolean> {
  if (!canReview(week, today)) return false;
  if (Object.values(review).every((text) => text === null)) {
    await db
      .delete(weeklyReviews)
      .where(and(eq(weeklyReviews.userId, userId), eq(weeklyReviews.week, week)));
  } else {
    await db
      .insert(weeklyReviews)
      .values({ userId, week, ...review })
      .onDuplicateKeyUpdate({ set: review });
  }
  return true;
}
