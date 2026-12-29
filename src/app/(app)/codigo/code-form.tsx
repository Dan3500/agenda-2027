"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { useState } from "react";
import { createCode, startCode } from "./actions";

export function CodeForm({ hasCode }: { hasCode: boolean }) {
  const [code, setCode] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function create() {
    setPending(true);
    setMessage("");
    try {
      const response = await startAuthentication({ optionsJSON: await startCode() });
      const created = await createCode(response);
      if (created) setCode(created);
      else setMessage("No se ha podido comprobar tu passkey. Inténtalo de nuevo.");
    } catch {
      setMessage("No se ha creado ningún código. Puedes intentarlo otra vez.");
    } finally {
      setPending(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code!);
      setMessage("Copiado.");
    } catch {
      setMessage("No se ha podido copiar. Selecciónalo a mano.");
    }
  }

  return (
    <>
      {!code && (
        <p className="mt-4 font-medium">
          {hasCode
            ? "Ya tienes un código. Si creas otro, el anterior deja de servir."
            : "Aún no tienes ningún código."}
        </p>
      )}
      {code && (
        <div className="mt-6 rounded-xl border border-neutral-300 p-4 dark:border-neutral-700">
          <p className="font-medium">Guárdalo ahora: no se volverá a mostrar.</p>
          <p data-testid="code" className="mt-3 font-mono text-lg break-words select-all">
            {code}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={code ? copy : create}
        disabled={pending}
        className="mt-6 min-h-12 w-full rounded-xl bg-neutral-900 px-4 font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "Esperando…" : code ? "Copiar" : hasCode ? "Crear otro código" : "Crear código"}
      </button>
      <p role="status" className="mt-4 min-h-6">
        {message}
      </p>
    </>
  );
}
