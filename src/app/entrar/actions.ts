"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { z } from "zod";
import { clientIp } from "@/server/auth/client-ip";
import { finishPasskeyLogin, startPasskeyLogin } from "@/server/auth/login";
import { clearAttempts, registerAttempt } from "@/server/auth/rate-limit";
import { getRelyingParty } from "@/server/auth/relying-party";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";

// Sin sesión: aquí es donde se consigue.
const base64url = z.string().regex(/^[\w-]+$/).max(20_000);
const responseSchema = z.object({
  id: base64url.max(1364),
  rawId: base64url.max(1364),
  type: z.literal("public-key"),
  clientExtensionResults: z.looseObject({}),
  authenticatorAttachment: z.enum(["platform", "cross-platform"]).optional(),
  response: z.object({
    clientDataJSON: base64url,
    authenticatorData: base64url,
    signature: base64url,
    userHandle: base64url.optional(),
  }),
});

const REJECTED = "No se ha podido entrar con esa passkey.";

export async function startLogin() {
  const db = getDb();
  const now = new Date();
  if (!(await registerAttempt(db, "login", clientIp(await headers()), now))) {
    return { ok: false as const, message: "Demasiados intentos. Espera 15 minutos." };
  }
  return { ok: true as const, options: await startPasskeyLogin(db, getRelyingParty(), now) };
}

export async function finishLogin(response: unknown) {
  const parsed = responseSchema.safeParse(response);
  if (!parsed.success) return { ok: false as const, message: REJECTED };
  const db = getDb();
  const requestHeaders = await headers();
  try {
    const token = await finishPasskeyLogin(db, getRelyingParty(), {
      response: parsed.data as AuthenticationResponseJSON,
      userAgent: requestHeaders.get("user-agent"),
      now: new Date(),
    });
    if (!token) return { ok: false as const, message: REJECTED };
    await clearAttempts(db, "login", clientIp(requestHeaders));
    await setSessionCookie(token);
    return { ok: true as const };
  } catch (error) {
    // El detalle se queda en el servidor.
    console.error("[entrar]", error instanceof Error ? error.message : "error desconocido");
    return { ok: false as const, message: REJECTED };
  }
}
