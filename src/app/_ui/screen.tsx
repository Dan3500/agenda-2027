import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Fondo con la paleta, tan alto como la página. No es fijo porque Safari no pinta lo fijo
 * detrás de sus barras. Su contenedor debe ser `relative`.
 */
export function Aurora() {
  return <div aria-hidden="true" className="absolute inset-0 -z-10 bg-aurora" />;
}

type Props = {
  title: string;
  /** Dirección a la que lleva «Volver». */
  back?: string;
  /** Sin recuadro, cuando la pantalla trae los suyos. */
  bare?: boolean;
  /** Lo que va a la derecha del título. */
  aside?: ReactNode;
  children: ReactNode;
};

/** Pantalla de la zona privada: título y contenido en un recuadro de cristal. */
export function Screen({ title, back, bare = false, aside, children }: Props) {
  return (
    <main className="relative min-h-lvh pt-(--safe-top) pb-[calc(7rem+var(--safe-bottom))]">
      <Aurora />
      <div className="animate-enter">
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
            <div className="mt-2 flex items-center justify-between gap-3">
              <h1 className="text-[34px] leading-tight font-extrabold tracking-tight">{title}</h1>
              {aside}
            </div>
          </div>
        </header>
        <div className="mx-auto max-w-md px-3.5">
          {bare ? children : <div className="rounded-3xl bg-frost px-4 py-5 glass">{children}</div>}
        </div>
      </div>
    </main>
  );
}
