import { eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { users } from "../db/schema";
import { createRecoveryCode, normalizeRecoveryCode } from "./recovery-code";
import { hashToken } from "./tokens";

const hashCode = (code: string) => hashToken(normalizeRecoveryCode(code) ?? "");

/** Crea un código y anula el anterior. Solo se puede ver ahora: se guarda su hash. */
export async function replaceRecoveryCode(db: Db, userId: number): Promise<string> {
  const code = createRecoveryCode();
  await db.update(users).set({ recoveryCodeHash: hashCode(code) }).where(eq(users.id, userId));
  return code;
}

export async function hasRecoveryCode(db: Db, userId: number): Promise<boolean> {
  const [user] = await db
    .select({ hash: users.recoveryCodeHash })
    .from(users)
    .where(eq(users.id, userId));
  return Boolean(user?.hash);
}

export async function findRecoveryUser(db: Db, code: string) {
  if (!normalizeRecoveryCode(code)) return null;
  const [user] = await db
    .select({ id: users.id, name: users.name, webauthnUserId: users.webauthnUserId })
    .from(users)
    .where(eq(users.recoveryCodeHash, hashCode(code)));
  return user ?? null;
}

/** Gasta el código: solo devuelve true la primera vez. */
export async function consumeRecoveryCode(db: Db, code: string): Promise<boolean> {
  const [result] = await db
    .update(users)
    .set({ recoveryCodeHash: null })
    .where(eq(users.recoveryCodeHash, hashCode(code)));
  return result.affectedRows === 1;
}
