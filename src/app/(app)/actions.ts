"use server";

import { redirect } from "next/navigation";
import { clearSessionCookie, getSession } from "@/server/auth/session-cookie";
import { deleteSession } from "@/server/auth/sessions";
import { getDb } from "@/server/db/client";

export async function logout() {
  // Sin requireSession: si la sesión ya no existe, salir debe funcionar igual.
  const session = await getSession();
  if (session) await deleteSession(getDb(), session);
  await clearSessionCookie();
  redirect("/entrar");
}
