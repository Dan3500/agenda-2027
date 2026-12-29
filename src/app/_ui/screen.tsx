import Link from "next/link";
import type { ReactNode } from "react";

type Props = { title: string; back?: boolean; children: ReactNode };

/** Pantalla de la zona privada: cabecera con la paleta y contenido debajo. */
export function Screen({ title, back = false, children }: Props) {
  return (
    <main className="min-h-dvh pb-10">
      <header className="rounded-b-4xl bg-header text-white">
        <div className="mx-auto max-w-md px-5 pt-4 pb-6">
          {back && (
            <Link
              href="/"
              className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-white"
            >
              Volver
            </Link>
          )}
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{title}</h1>
        </div>
      </header>
      <div className="mx-auto max-w-md px-5 pt-6">{children}</div>
    </main>
  );
}
