import { and, eq, gt, lte } from "drizzle-orm";
import type { Db } from "../db/client";
import { authChallenges } from "../db/schema";
import { hashToken } from "./tokens";

const CHALLENGE_MINUTES = 5;
type Kind = "register" | "login";

export async function saveChallenge(db: Db, kind: Kind, challenge: string, now: Date) {
  await db.delete(authChallenges).where(lte(authChallenges.expiresAt, now));
  await db.insert(authChallenges).values({
    idHash: hashToken(challenge),
    kind,
    challenge,
    expiresAt: new Date(now.getTime() + CHALLENGE_MINUTES * 60_000),
  });
}

/** Gasta el reto: solo devuelve true la primera vez, aunque lleguen dos peticiones a la vez. */
export async function consumeChallenge(db: Db, kind: Kind, challenge: string, now: Date) {
  const [result] = await db
    .delete(authChallenges)
    .where(
      and(
        eq(authChallenges.idHash, hashToken(challenge)),
        eq(authChallenges.kind, kind),
        gt(authChallenges.expiresAt, now),
      ),
    );
  return result.affectedRows === 1;
}
