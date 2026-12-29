"use client";

import { startRegistration } from "@simplewebauthn/browser";
import { useState } from "react";
import { finishEnrollment, startEnrollment } from "./actions";

export function EnrollmentForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function register() {
    setPending(true);
    setMessage("");
    try {
      // El token va tras la almohadilla para que no llegue a los registros del servidor.
      const token = window.location.hash.slice(1);
      const start = await startEnrollment(token);
      if (!start.ok) return setMessage(start.message);
      const response = await startRegistration({ optionsJSON: start.options });
      const finish = await finishEnrollment(token, response);
      if (!finish.ok) return setMessage(finish.message);
      window.location.replace("/");
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      setMessage(
        name === "InvalidStateError"
          ? "Este dispositivo ya tiene una passkey de la agenda."
          : name === "NotAllowedError"
            ? "Has cancelado, o se ha agotado el tiempo. Puedes intentarlo otra vez."
            : "No se ha podido crear la passkey. Inténtalo de nuevo.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={register}
        disabled={pending}
        className="mt-6 min-h-12 w-full rounded-xl bg-neutral-900 px-4 font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "Esperando…" : "Crear passkey"}
      </button>
      <p role="alert" className="mt-4 min-h-6 text-red-700 dark:text-red-400">
        {message}
      </p>
    </>
  );
}
