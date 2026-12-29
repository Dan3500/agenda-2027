import Link from "next/link";
import type { ReactNode } from "react";

type Props = { href: string; name: string; detail: string; color: string; icon: ReactNode };

/** Fila de Ajustes que lleva a otra pantalla. */
export function SettingsLink({ href, name, detail, color, icon }: Props) {
  return (
    <Link href={href} className="flex min-h-18 items-center gap-3.5 py-3 active:opacity-70">
      <svg
        aria-hidden="true"
        viewBox="-6 -6 36 36"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`size-10 flex-none rounded-xl text-white ${color}`}
      >
        {icon}
      </svg>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm text-soft">{detail}</span>
      </span>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 flex-none text-soft"
      >
        <path d="M9 5l7 7-7 7" />
      </svg>
    </Link>
  );
}
