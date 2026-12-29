import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, gt } from "drizzle-orm";
import type { Db } from "../db/client";
import { enrollmentTokens, passkeys } from "../db/schema";
import { consumeChallenge, saveChallenge } from "./challenges";
import { findEnrollmentUser } from "./enrollment";
import type { RelyingParty } from "./relying-party";
import { createSession } from "./sessions";
import { hashToken } from "./tokens";

/** Devuelve null si el enlace no existe, ha caducado o ya se usó. */
export async function startPasskeyRegistration(db: Db, rp: RelyingParty, token: string, now: Date) {
  const user = await findEnrollmentUser(db, token, now);
  if (!user) return null;

  const existing = await db
    .select({ id: passkeys.credentialId })
    .from(passkeys)
    .where(eq(passkeys.userId, user.id));
  const options = await generateRegistrationOptions({
    rpName: rp.name,
    rpID: rp.id,
    userName: user.name,
    userDisplayName: user.name,
    userID: new Uint8Array(Buffer.from(user.webauthnUserId, "base64url")),
    excludeCredentials: existing,
    // Passkey que se puede elegir sin escribir el usuario, y con Face ID, huella o PIN.
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await saveChallenge(db, "register", options.challenge, now);
  return options;
}

/** Guarda la passkey, gasta el enlace y abre sesión. Devuelve el token de la cookie, o null. */
export async function finishPasskeyRegistration(
  db: Db,
  rp: RelyingParty,
  input: {
    token: string;
    response: RegistrationResponseJSON;
    deviceName: string;
    userAgent: string | null;
    now: Date;
  },
): Promise<string | null> {
  const { token, response, deviceName, userAgent, now } = input;
  const user = await findEnrollmentUser(db, token, now);
  if (!user) return null;

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: (challenge) => consumeChallenge(db, "register", challenge, now),
    expectedOrigin: rp.origin,
    expectedRPID: rp.id,
    requireUserVerification: true,
  });
  if (!verification.verified) return null;
  const { credential } = verification.registrationInfo;

  return db.transaction(async (tx) => {
    // Se gasta dentro de la transacción: dos altas a la vez no pueden usar el mismo enlace.
    const [used] = await tx
      .delete(enrollmentTokens)
      .where(
        and(eq(enrollmentTokens.tokenHash, hashToken(token)), gt(enrollmentTokens.expiresAt, now)),
      );
    if (used.affectedRows !== 1) return null;
    await tx.insert(passkeys).values({
      credentialId: credential.id,
      userId: user.id,
      name: deviceName,
      publicKey: Buffer.from(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports?.join(",").slice(0, 255) ?? null,
      createdAt: now,
    });
    return createSession(tx, { userId: user.id, userAgent, now });
  });
}
