import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { and, eq, gt } from "drizzle-orm";
import type { Db } from "../db/client";
import { enrollmentTokens, passkeys, sessions } from "../db/schema";
import { consumeChallenge, saveChallenge } from "./challenges";
import { findEnrollmentUser } from "./enrollment";
import { consumeRecoveryCode, findRecoveryUser } from "./recovery";
import type { RelyingParty } from "./relying-party";
import { createSession } from "./sessions";
import { hashToken } from "./tokens";

/** Lo que autoriza a registrar una passkey. */
export type Grant = { kind: "link"; token: string } | { kind: "recovery"; code: string };

const findUser = (db: Db, grant: Grant, now: Date) =>
  grant.kind === "link"
    ? findEnrollmentUser(db, grant.token, now)
    : findRecoveryUser(db, grant.code);

async function spend(tx: Db, grant: Grant, userId: number, now: Date): Promise<boolean> {
  if (grant.kind === "recovery") {
    if (!(await consumeRecoveryCode(tx, grant.code))) return false;
    // Si se ha perdido todo, se cierran las sesiones que quedaran abiertas.
    await tx.delete(sessions).where(eq(sessions.userId, userId));
    return true;
  }
  const [used] = await tx
    .delete(enrollmentTokens)
    .where(
      and(
        eq(enrollmentTokens.tokenHash, hashToken(grant.token)),
        gt(enrollmentTokens.expiresAt, now),
      ),
    );
  return used.affectedRows === 1;
}

/** Devuelve null si el enlace o el código no valen, han caducado o ya se usaron. */
export async function startPasskeyRegistration(db: Db, rp: RelyingParty, grant: Grant, now: Date) {
  const user = await findUser(db, grant, now);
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

/** Guarda la passkey, gasta el enlace o el código y abre sesión. Devuelve el token de la cookie, o null. */
export async function finishPasskeyRegistration(
  db: Db,
  rp: RelyingParty,
  input: {
    grant: Grant;
    response: RegistrationResponseJSON;
    deviceName: string;
    userAgent: string | null;
    now: Date;
  },
): Promise<string | null> {
  const { grant, response, deviceName, userAgent, now } = input;
  const user = await findUser(db, grant, now);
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
    // Se gasta dentro de la transacción: dos altas a la vez no pueden usar el mismo permiso.
    if (!(await spend(tx, grant, user.id, now))) return null;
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
