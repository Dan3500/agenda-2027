import { getSession } from "@/server/auth/session-cookie";

export default async function HomePage() {
  const session = await getSession();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Agenda 2027</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        {session ? "Este dispositivo está conectado." : "En construcción."}
      </p>
    </main>
  );
}
