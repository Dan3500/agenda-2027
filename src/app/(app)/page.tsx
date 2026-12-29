import Link from "next/link";
import { requirePageSession } from "@/server/auth/session-cookie";
import { logout } from "./actions";

export default async function HomePage() {
  await requirePageSession();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Agenda 2027</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Este dispositivo está conectado. La pantalla Hoy llegará pronto.
      </p>
      <Link
        href="/dispositivos"
        className="mt-6 flex min-h-12 items-center justify-center rounded-xl border border-neutral-300 px-4 font-medium dark:border-neutral-700"
      >
        Dispositivos conectados
      </Link>
      <form action={logout}>
        <button
          type="submit"
          className="mt-3 min-h-12 w-full rounded-xl border border-neutral-300 px-4 font-medium dark:border-neutral-700"
        >
          Cerrar sesión
        </button>
      </form>
    </main>
  );
}
