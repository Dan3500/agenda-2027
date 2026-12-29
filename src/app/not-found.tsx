import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center p-6">
      <h1 className="text-3xl font-semibold">Esta página no existe</h1>
      <Link href="/" className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4">
        Ir a la agenda
      </Link>
    </main>
  );
}
