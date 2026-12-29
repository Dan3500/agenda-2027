"use client";

import { startAuthentication } from "@simplewebauthn/browser";
import { useState } from "react";
import { primaryButton } from "../_ui/styles";
import { finishLogin, startLogin } from "./actions";

export function LoginForm() {
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function login() {
    setPending(true);
    setMessage("");
    try {
      const start = await startLogin();
      if (!start.ok) return setMessage(start.message);
      const response = await startAuthentication({ optionsJSON: start.options });
      const finish = await finishLogin(response);
      if (!finish.ok) return setMessage(finish.message);
      window.location.replace("/");
    } catch (error) {
      setMessage(
        error instanceof Error && error.name === "NotAllowedError"
          ? "Has cancelado, o este dispositivo no tiene la passkey. Puedes intentarlo otra vez."
          : "No se ha podido entrar. Inténtalo de nuevo.",
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={login}
        disabled={pending}
        className={`${primaryButton} mt-6`}
      >
        {pending ? "Esperando…" : "Entrar"}
      </button>
      <p role="alert" className="mt-4 min-h-6 text-danger">
        {message}
      </p>
    </>
  );
}
