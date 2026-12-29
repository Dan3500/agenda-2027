import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "../db/client";
import { findSession, SESSION_DAYS, type Session } from "./sessions";

const isProduction = process.env.NODE_ENV === "production";

// Con __Host- el navegador exige HTTPS y no la comparte con otros subdominios.
// En desarrollo no hay HTTPS, y Safari la rechazaría.
export const SESSION_COOKIE = isProduction ? "__Host-agenda_session" : "agenda_session";

/** Solo en Server Actions y Route Handlers: Next no deja escribir cookies al pintar. */
export async function setSessionCookie(token: string): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function clearSessionCookie(): Promise<void> {
  // Se sobrescribe con los mismos atributos: __Host- los exige también al borrar.
  (await cookies()).set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

/** Comprueba la sesión sin tocar la cookie. */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? findSession(getDb(), token, new Date()) : null;
}

/** Para cada página privada: sin sesión, lleva a la pantalla de entrada. */
export async function requirePageSession(): Promise<Session> {
  return (await getSession()) ?? redirect("/entrar");
}

/**
 * Para cada Server Action: exige sesión y alarga la cookie, así que
 * usar la app mantiene el dispositivo conectado.
 */
export async function requireSession(): Promise<Session> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const session = token ? await findSession(getDb(), token, new Date()) : null;
  if (!token || !session) throw new Error("Sesión no válida");
  await setSessionCookie(token);
  return session;
}
