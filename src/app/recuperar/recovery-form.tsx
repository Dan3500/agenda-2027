"use client";

import type { FormEvent } from "react";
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
        className="mt-2 min-h-12 w-full rounded-xl border border-neutral-400 bg-transparent px-4 font-mono dark:border-neutral-600"
      />
      <button
        type="submit"
        disabled={pending}
        className="mt-4 min-h-12 w-full rounded-xl bg-neutral-900 px-4 font-medium text-white disabled:opacity-60 dark:bg-white dark:text-neutral-900"
      >
        {pending ? "Esperando…" : "Crear una passkey nueva"}
      </button>
      <p role="alert" className="mt-4 min-h-6 text-red-700 dark:text-red-400">
        {message}
      </p>
    </form>
  );
}
