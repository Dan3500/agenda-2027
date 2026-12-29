"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { headers } from "next/headers";
import { clientIp } from "@/server/auth/client-ip";
import { finishPasskeyLogin, startPasskeyLogin } from "@/server/auth/login";
import { clearAttempts, registerAttempt } from "@/server/auth/rate-limit";
import { getRelyingParty } from "@/server/auth/relying-party";
import { setSessionCookie } from "@/server/auth/session-cookie";
import { authenticationResponseSchema } from "@/server/auth/webauthn-schemas";
import { getDb } from "@/server/db/client";

// Sin sesión: aquí es donde se consigue.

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
  const parsed = authenticationResponseSchema.safeParse(response);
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
