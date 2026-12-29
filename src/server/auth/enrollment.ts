import { randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import type { Db } from "../db/client";
// Con extensión: este archivo también lo ejecuta Node directamente, desde scripts/.
import { enrollmentTokens, users } from "../db/schema.ts";
import { createToken, hashToken } from "./tokens.ts";

export const ENROLLMENT_MINUTES = 15;

/**
 * Crea un enlace de alta para el único usuario de la app, y al propio usuario
 * si aún no existe. Los enlaces anteriores dejan de funcionar.
 */
export async function createEnrollment(
  db: Db,
  { name, now }: { name: string | undefined; now: Date },
): Promise<{ token: string; userName: string; created: boolean }> {
  return db.transaction(async (tx) => {
    const [existing] = await tx.select().from(users).limit(1).for("update");
    let user = existing && { id: existing.id, name: existing.name };
    if (!user) {
      if (!name) throw new Error("No hay ningún usuario: indica el nombre para crearlo");
      const [inserted] = await tx
        .insert(users)
        .values({ name, webauthnUserId: randomBytes(32).toString("base64url"), createdAt: now })
        .$returningId();
      user = { id: inserted!.id, name };
    }
    const token = createToken();
    await tx.delete(enrollmentTokens);
    await tx.insert(enrollmentTokens).values({
      tokenHash: hashToken(token),
      userId: user.id,
      expiresAt: new Date(now.getTime() + ENROLLMENT_MINUTES * 60_000),
    });
    return { token, userName: user.name, created: !existing };
  });
}

export async function findEnrollmentUser(db: Db, token: string, now: Date) {
  const [row] = await db
    .select({ id: users.id, name: users.name, webauthnUserId: users.webauthnUserId })
    .from(enrollmentTokens)
    .innerJoin(users, eq(users.id, enrollmentTokens.userId))
    .where(
      and(eq(enrollmentTokens.tokenHash, hashToken(token)), gt(enrollmentTokens.expiresAt, now)),
    );
  return row ?? null;
}
