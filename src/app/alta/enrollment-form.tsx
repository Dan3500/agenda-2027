"use client";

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
