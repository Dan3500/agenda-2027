/** Las passkeys quedan ligadas a este dominio: si cambia, hay que registrarlas de nuevo. */
export function getRelyingParty() {
  const origin =
    process.env.APP_ORIGIN ??
    (process.env.NODE_ENV === "production"
      ? "https://agenda.danielsoltero.com"
      : "http://localhost:3000");
  return { name: "Agenda 2027", origin, id: new URL(origin).hostname };
}

export type RelyingParty = ReturnType<typeof getRelyingParty>;
