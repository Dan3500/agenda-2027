"use client";

import { useFormStatus } from "react-dom";
import { secondaryButton } from "../_ui/styles";

/** Botón de un formulario que cierra una sesión: avisa mientras el servidor responde. */
export function CloseSessionButton({ device, className }: { device?: string; className: string }) {
  const { pending } = useFormStatus();
  const suffix = device ? ` en ${device}` : "";
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label={`${pending ? "Cerrando" : "Cerrar"} sesión${suffix}`}
      className={`${secondaryButton} ${className}`}
    >
      {pending ? "Cerrando…" : "Cerrar sesión"}
    </button>
  );
}
