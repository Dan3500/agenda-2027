import Link from "next/link";
import { RecoveryForm } from "./recovery-form";

export default function RecoverPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Recuperar el acceso</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Si has perdido tus passkeys, usa tu código para crear otra. Se cerrará la sesión en los
        demás dispositivos.
      </p>
      <RecoveryForm />
      <Link href="/entrar" className="inline-flex min-h-11 items-center underline underline-offset-4">
        Volver a entrar con passkey
      </Link>
    </main>
  );
}
