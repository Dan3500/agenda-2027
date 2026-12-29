"use server";

import type { RegistrationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { z } from "zod";
import { clientIp } from "@/server/auth/client-ip";
import { deviceName } from "@/server/auth/device-name";
import { registerAttempt } from "@/server/auth/rate-limit";
import { finishPasskeyRegistration, startPasskeyRegistration } from "@/server/auth/registration";
import { getRelyingParty } from "@/server/auth/relying-party";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";

// Sin sesión: la autoriza el enlace de un solo uso.
const tokenSchema = z.string().regex(/^[\w-]{43}$/);
const base64url = z.string().regex(/^[\w-]+$/).max(20_000);
const responseSchema = z.object({
  id: base64url.max(1364),
  rawId: base64url.max(1364),
  type: z.literal("public-key"),
  clientExtensionResults: z.looseObject({}),
  authenticatorAttachment: z.enum(["platform", "cross-platform"]).optional(),
  response: z.object({
    clientDataJSON: base64url,
    attestationObject: base64url,
    transports: z.array(z.string().max(32)).max(10).optional(),
  }),
});

const INVALID_LINK = "El enlace no es válido, ha caducado o ya se ha usado.";

export async function startEnrollment(token: unknown) {
  const parsed = tokenSchema.safeParse(token);
  if (!parsed.success) return { ok: false as const, message: INVALID_LINK };
  const db = getDb();
  const now = new Date();
  if (!(await registerAttempt(db, "register", clientIp(await headers()), now))) {
    return { ok: false as const, message: "Demasiados intentos. Espera 15 minutos." };
  }
  const options = await startPasskeyRegistration(db, getRelyingParty(), parsed.data, now);
  return options
    ? { ok: true as const, options }
    : { ok: false as const, message: INVALID_LINK };
}

export async function finishEnrollment(token: unknown, response: unknown) {
  const parsedToken = tokenSchema.safeParse(token);
  const parsedResponse = responseSchema.safeParse(response);
  if (!parsedToken.success || !parsedResponse.success) {
    return { ok: false as const, message: INVALID_LINK };
  }
  const userAgent = (await headers()).get("user-agent");
  try {
    const sessionToken = await finishPasskeyRegistration(getDb(), getRelyingParty(), {
      token: parsedToken.data,
      response: parsedResponse.data as RegistrationResponseJSON,
      deviceName: deviceName(userAgent),
      userAgent,
      now: new Date(),
    });
    if (!sessionToken) return { ok: false as const, message: INVALID_LINK };
    await setSessionCookie(sessionToken);
    return { ok: true as const };
  } catch (error) {
    // El detalle se queda en el servidor.
    console.error("[alta]", error instanceof Error ? error.message : "error desconocido");
    return { ok: false as const, message: "No se ha podido comprobar la passkey. Inténtalo de nuevo." };
  }
}
