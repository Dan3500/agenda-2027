import { and, count, eq, lte } from "drizzle-orm";
import type { Db } from "../db/client";
import { authAttempts } from "../db/schema";
import { hashToken } from "./tokens";

export const MAX_ATTEMPTS = 10;
const WINDOW_MINUTES = 15;
type Kind = "login" | "register" | "recovery";

/**
 * Apunta un intento y dice si se permite. El límite es por conexión y nunca
 * bloquea la cuenta: si no, cualquiera podría dejar fuera a su dueño.
 */
export async function registerAttempt(db: Db, kind: Kind, ip: string, now: Date) {
  const ipHash = hashToken(ip);
  await db
    .delete(authAttempts)
    .where(lte(authAttempts.createdAt, new Date(now.getTime() - WINDOW_MINUTES * 60_000)));
  // Se apunta antes de contar, para que peticiones simultáneas no se cuelen.
  await db.insert(authAttempts).values({ kind, ipHash, createdAt: now });
  const [row] = await db
    .select({ total: count() })
    .from(authAttempts)
    .where(and(eq(authAttempts.kind, kind), eq(authAttempts.ipHash, ipHash)));
  return (row?.total ?? 0) <= MAX_ATTEMPTS;
}

/** Al entrar bien, los fallos anteriores dejan de contar. */
export async function clearAttempts(db: Db, kind: Kind, ip: string) {
  await db
    .delete(authAttempts)
    .where(and(eq(authAttempts.kind, kind), eq(authAttempts.ipHash, hashToken(ip))));
}
