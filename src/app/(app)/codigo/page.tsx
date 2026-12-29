import Link from "next/link";
import { hasRecoveryCode } from "@/server/auth/recovery";
import { requirePageSession } from "@/server/auth/session-cookie";
import { getDb } from "@/server/db/client";
import { CodeForm } from "./code-form";

export default async function CodePage() {
  const { userId } = await requirePageSession();
  const hasCode = await hasRecoveryCode(getDb(), userId);
  return (
    <main className="mx-auto min-h-dvh max-w-md p-6">
      <Link href="/" className="inline-flex min-h-11 items-center underline underline-offset-4">
        Volver
      </Link>
      <h1 className="mt-2 text-3xl font-semibold">Código de recuperación</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Sirve para entrar una vez si pierdes todas tus passkeys. Guárdalo en tu gestor de
        contraseñas o en papel.
      </p>
      <CodeForm hasCode={hasCode} />
    </main>
  );
}
