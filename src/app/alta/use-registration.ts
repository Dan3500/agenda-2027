"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useState } from "react";
import { finishEnrollment, startEnrollment } from "./actions";

type Grant = { kind: "link"; token: string } | { kind: "recovery"; code: string };

/** Crea la passkey y entra. Lo comparten el enlace de alta y el código de recuperación. */
export function useRegistration() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function register(grant: Grant) {
    setPending(true);
    setMessage("");
    try {
      const start = await startEnrollment(grant);
      if (!start.ok) return setMessage(start.message);
      const response = await startRegistration({ optionsJSON: start.options });
      const finish = await finishEnrollment(grant, response);
      if (!finish.ok) return setMessage(finish.message);
      window.location.replace("/");
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      setMessage(
        name === "InvalidStateError"
          ? "Este dispositivo ya tiene una passkey de la agenda: entra con ella."
          : name === "NotAllowedError"
            ? "Has cancelado, o se ha agotado el tiempo. Puedes intentarlo otra vez."
            : "No se ha podido crear la passkey. Inténtalo de nuevo.",
      );
    } finally {
      setPending(false);
    }
  }

  return { register, message, pending };
}
