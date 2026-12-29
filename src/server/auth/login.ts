import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { eq } from "drizzle-orm";
import type { Db } from "../db/client";
import { passkeys, users } from "../db/schema";
import { consumeChallenge, saveChallenge } from "./challenges";
import type { RelyingParty } from "./relying-party";
import { createSession } from "./sessions";

/** No dice qué passkeys existen: el dispositivo ofrece las que tenga para este dominio. */
export async function startPasskeyLogin(db: Db, rp: RelyingParty, now: Date) {
  const options = await generateAuthenticationOptions({
    rpID: rp.id,
    userVerification: "required",
  });
  await saveChallenge(db, "login", options.challenge, now);
  return options;
}

/** Comprueba la firma y gasta el reto. Devuelve el usuario, o null si la passkey no vale. */
export async function verifyPasskey(
  db: Db,
  rp: RelyingParty,
  { response, now }: { response: AuthenticationResponseJSON; now: Date },
): Promise<number | null> {
  const [passkey] = await db
    .select({
      credentialId: passkeys.credentialId,
      publicKey: passkeys.publicKey,
      counter: passkeys.counter,
      userId: passkeys.userId,
      webauthnUserId: users.webauthnUserId,
    })
    .from(passkeys)
    .innerJoin(users, eq(users.id, passkeys.userId))
    .where(eq(passkeys.credentialId, response.id));
  if (!passkey) return null;
  const { userHandle } = response.response;
  if (userHandle && userHandle !== passkey.webauthnUserId) return null;

  const { verified, authenticationInfo } = await verifyAuthenticationResponse({
    response,
    expectedChallenge: (challenge) => consumeChallenge(db, "login", challenge, now),
    expectedOrigin: rp.origin,
    expectedRPID: rp.id,
    requireUserVerification: true,
    credential: {
      id: passkey.credentialId,
      publicKey: new Uint8Array(passkey.publicKey),
      counter: passkey.counter,
    },
  });
  if (!verified) return null;

  await db
    .update(passkeys)
    .set({ counter: authenticationInfo.newCounter, lastUsedAt: now })
    .where(eq(passkeys.credentialId, passkey.credentialId));
  return passkey.userId;
}

/** Devuelve el token de la cookie, o null si la passkey no vale. */
export async function finishPasskeyLogin(
  db: Db,
  rp: RelyingParty,
  input: { response: AuthenticationResponseJSON; userAgent: string | null; now: Date },
): Promise<string | null> {
  const userId = await verifyPasskey(db, rp, input);
  if (userId === null) return null;
  return createSession(db, { userId, userAgent: input.userAgent, now: input.now });
}
