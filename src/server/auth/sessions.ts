import { and, desc, eq, gt, lte } from "drizzle-orm";
import type { Db } from "../db/client";
import { sessions } from "../db/schema";
import { createToken, hashToken } from "./tokens";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** Chrome no admite cookies de más de 400 días, así que la sesión se renueva con el uso. */
export const SESSION_DAYS = 400;

export type Session = { tokenHash: string; userId: number };

const expiryFrom = (now: Date) => new Date(now.getTime() + SESSION_DAYS * DAY_MS);

/** Devuelve el token para la cookie. No se puede recuperar después. */
export async function createSession(
  db: Db,
  { userId, userAgent, now }: { userId: number; userAgent: string | null; now: Date },
): Promise<string> {
  await db.delete(sessions).where(lte(sessions.expiresAt, now));
  const token = createToken();
  await db.insert(sessions).values({
    tokenHash: hashToken(token),
    userId,
    userAgent: userAgent?.slice(0, 255) ?? null,
    createdAt: now,
    lastSeenAt: now,
    expiresAt: expiryFrom(now),
  });
  return token;
}

/** Comprueba el token y, como mucho una vez por hora, alarga la sesión. */
export async function findSession(db: Db, token: string, now: Date): Promise<Session | null> {
  const tokenHash = hashToken(token);
  const [row] = await db
    .select({ userId: sessions.userId, lastSeenAt: sessions.lastSeenAt })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, tokenHash), gt(sessions.expiresAt, now)));
  if (!row) return null;

  if (now.getTime() - row.lastSeenAt.getTime() >= HOUR_MS) {
    await db
      .update(sessions)
      .set({ lastSeenAt: now, expiresAt: expiryFrom(now) })
      .where(eq(sessions.tokenHash, tokenHash));
  }
  return { tokenHash, userId: row.userId };
}

/** Dispositivos conectados, primero el usado más recientemente. */
export async function listSessions(db: Db, userId: number, now: Date) {
  return db
    .select({
      tokenHash: sessions.tokenHash,
      userAgent: sessions.userAgent,
      lastSeenAt: sessions.lastSeenAt,
    })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, now)))
    .orderBy(desc(sessions.lastSeenAt));
}

/** Filtra también por usuario: nadie puede cerrar la sesión de otro. */
export async function deleteSession(db: Db, { tokenHash, userId }: Session): Promise<void> {
  await db
    .delete(sessions)
    .where(and(eq(sessions.tokenHash, tokenHash), eq(sessions.userId, userId)));
}
