"use client";

import { primaryButton } from "../_ui/styles";
import { useRegistration } from "./use-registration";

export function EnrollmentForm() {
  const { register, message, pending } = useRegistration();
  // El token va tras la almohadilla para que no llegue a los registros del servidor.
  const start = () => register({ kind: "link", token: window.location.hash.slice(1) });

  return (
    <>
      <button
        type="button"
        onClick={start}
        disabled={pending}
        className={`${primaryButton} mt-6`}
      >
        {pending ? "Esperando…" : "Crear passkey"}
      </button>
      <p role="alert" className="mt-4 min-h-6 text-danger">
        {message}
      </p>
    </>
  );
}
