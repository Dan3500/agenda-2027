import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session-cookie";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getSession()) redirect("/");
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Agenda 2027</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Entra con Face ID, Touch ID o el PIN de tu dispositivo.
      </p>
      <LoginForm />
      <Link href="/recuperar" className="inline-flex min-h-11 items-center underline underline-offset-4">
        He perdido mis passkeys
      </Link>
    </main>
  );
}
