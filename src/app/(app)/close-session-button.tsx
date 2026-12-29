"use client";

import { useFormStatus } from "react-dom";

/** Botón de un formulario que cierra una sesión: avisa mientras el servidor responde. */
export function CloseSessionButton({ device, className }: { device?: string; className: string }) {
  const { pending } = useFormStatus();
  const suffix = device ? ` en ${device}` : "";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${pending ? "Cerrando" : "Cerrar"} sesión${suffix}`}
      className={`rounded-xl border border-neutral-300 px-4 font-medium active:bg-neutral-200 disabled:opacity-60 dark:border-neutral-700 dark:active:bg-neutral-800 ${className}`}
    >
      {pending ? "Cerrando…" : "Cerrar sesión"}
    </button>
  );
}
