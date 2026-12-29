"use server";

import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { z } from "zod";
import { clientIp } from "@/server/auth/client-ip";
import { deviceName } from "@/server/auth/device-name";
import { registerAttempt } from "@/server/auth/rate-limit";
import {
  finishPasskeyRegistration,
  startPasskeyRegistration,
  type Grant,
} from "@/server/auth/registration";
import { getRelyingParty } from "@/server/auth/relying-party";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { registrationResponseSchema } from "@/server/auth/webauthn-schemas";
import { getDb } from "@/server/db/client";

// Sin sesión: las autoriza un enlace de un solo uso o el código de recuperación.
const grantSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("link"), token: z.string().max(100) }),
  z.object({ kind: z.literal("recovery"), code: z.string().max(100) }),
]);

const fail = (message: string) => ({ ok: false as const, message });
const rejected = (grant?: Grant) =>
  fail(
    grant?.kind === "recovery"
      ? "El código no es correcto o ya se ha usado."
      : "El enlace no es válido, ha caducado o ya se ha usado.",
  );

async function isAllowed(grant: Grant, now: Date) {
  const kind = grant.kind === "recovery" ? "recovery" : "register";
  return registerAttempt(getDb(), kind, clientIp(await headers()), now);
}
const TOO_MANY = "Demasiados intentos. Espera 15 minutos.";

export async function startEnrollment(input: unknown) {
  const grant = grantSchema.safeParse(input);
  if (!grant.success) return rejected();
  const now = new Date();
  if (!(await isAllowed(grant.data, now))) return fail(TOO_MANY);
  const options = await startPasskeyRegistration(getDb(), getRelyingParty(), grant.data, now);
  return options ? { ok: true as const, options } : rejected(grant.data);
}

export async function finishEnrollment(input: unknown, response: unknown) {
  const grant = grantSchema.safeParse(input);
  const parsed = registrationResponseSchema.safeParse(response);
  if (!grant.success || !parsed.success) return rejected();
  const now = new Date();
  if (!(await isAllowed(grant.data, now))) return fail(TOO_MANY);
  const userAgent = (await headers()).get("user-agent");
  try {
    const sessionToken = await finishPasskeyRegistration(getDb(), getRelyingParty(), {
      grant: grant.data,
      response: parsed.data as RegistrationResponseJSON,
      deviceName: deviceName(userAgent),
      userAgent,
      now,
    });
    if (!sessionToken) return rejected(grant.data);
    await setSessionCookie(sessionToken);
    return { ok: true as const };
  } catch (error) {
    // El detalle se queda en el servidor.
    console.error("[alta]", error instanceof Error ? error.message : "error desconocido");
    return fail("No se ha podido comprobar la passkey. Inténtalo de nuevo.");
  }
}
