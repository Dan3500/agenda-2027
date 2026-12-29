"use client";

import type { FormEvent } from "react";
import { primaryButton } from "../_ui/styles";
import { useRegistration } from "../alta/use-registration";

export function RecoveryForm() {
  const { register, message, pending } = useRegistration();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    void register({ kind: "recovery", code: String(code ?? "") });
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor="code" className="font-medium">
        Código de recuperación
      </label>
      <input
        id="code"
        name="code"
        required
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="mt-2 min-h-12 w-full rounded-2xl border border-soft bg-transparent px-4 font-mono"
      />
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButton} mt-4`}
      >
        {pending ? "Esperando…" : "Crear una passkey nueva"}
      </button>
      <p role="alert" className="mt-4 min-h-6 text-danger">
        {message}
      </p>
    </form>
  );
}
