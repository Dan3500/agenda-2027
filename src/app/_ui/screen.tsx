import Link from "next/link";
import type { ReactNode } from "react";

/** Fondo fijo con la paleta: los recuadros de cristal pasan por encima al deslizar. */
export function Aurora() {
  return <div aria-hidden="true" className="fixed inset-0 -z-10 bg-aurora" />;
}

type Props = {
  title: string;
  /** Dirección a la que lleva «Volver». */
  back?: string;
  /** Sin recuadro, cuando la pantalla trae los suyos. */
  bare?: boolean;
  children: ReactNode;
};

/** Pantalla de la zona privada: título y contenido en un recuadro de cristal. */
export function Screen({ title, back, bare = false, children }: Props) {
  return (
    <main className="min-h-dvh pb-28">
      <Aurora />
      <header className="text-white">
        <div className="mx-auto max-w-md px-5 pt-4 pb-5">
          {back && (
            <Link
              href={back}
              className="inline-flex min-h-11 items-center font-medium underline underline-offset-4 focus-visible:outline-white"
            >
              Volver
            </Link>
          )}
          <h1 className="mt-2 text-[34px] leading-tight font-extrabold tracking-tight">{title}</h1>
        </div>
      </header>
      <div className="mx-auto max-w-md px-3.5">
        {bare ? children : <div className="rounded-3xl bg-frost px-4 py-5 glass">{children}</div>}
      </div>
    </main>
  );
}
