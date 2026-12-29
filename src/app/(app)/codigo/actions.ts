"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { startPasskeyLogin, verifyPasskey } from "@/server/auth/login";
import { replaceRecoveryCode } from "@/server/auth/recovery";
import { getRelyingParty } from "@/server/auth/relying-party";
import { requireSession } from "@/server/auth/session-cookie";
import { authenticationResponseSchema } from "@/server/auth/webauthn-schemas";
import { getDb } from "@/server/db/client";

// Además de la sesión se pide la passkey: con un móvil desbloqueado
// o una cookie robada no basta para sacar un código.
export async function startCode() {
  await requireSession();
  return startPasskeyLogin(getDb(), getRelyingParty(), new Date());
}

export async function createCode(response: unknown): Promise<string | null> {
  const { userId } = await requireSession();
  const parsed = authenticationResponseSchema.safeParse(response);
  if (!parsed.success) return null;
  try {
    const verifiedUserId = await verifyPasskey(getDb(), getRelyingParty(), {
      response: parsed.data as AuthenticationResponseJSON,
      now: new Date(),
    });
    return verifiedUserId === userId ? await replaceRecoveryCode(getDb(), userId) : null;
  } catch (error) {
    console.error("[codigo]", error instanceof Error ? error.message : "error desconocido");
    return null;
  }
}
