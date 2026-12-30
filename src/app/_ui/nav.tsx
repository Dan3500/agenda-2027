"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { PendingLink } from "./pending-link";

/** `pages` son las otras páginas que dejan marcada esa pestaña. */
const TABS: { href: string; name: string; pages?: string[]; icon: ReactNode }[] = [
  {
    href: "/",
    name: "Hoy",
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12.5l2.7 2.7L16 9.8" />
      </>
    ),
  },
  {
    href: "/semana",
    name: "Semana",
    icon: <path d="M5 20v-6M12 20V4M19 20V9" />,
  },
  {
    href: "/calendario",
    name: "Año",
    icon: (
      <>
        <rect x="4" y="4" width="6" height="6" rx="1" />
        <rect x="14" y="4" width="6" height="6" rx="1" />
        <rect x="4" y="14" width="6" height="6" rx="1" />
        <rect x="14" y="14" width="6" height="6" rx="1" />
      </>
    ),
  },
  {
    href: "/ajustes",
    name: "Ajustes",
    pages: ["/dispositivos", "/codigo"],
    icon: (
      <>
        <path d="M4 8h9M19 8h1M4 16h2M12 16h8" />
        <circle cx="16" cy="8" r="2.5" />
        <circle cx="9" cy="16" r="2.5" />
      </>
    ),
  },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Pantallas" className="fixed inset-x-3.5 bottom-[max(0.75rem,calc(var(--safe-bottom)-0.75rem))] mx-auto max-w-sm rounded-full bg-frost glass glass-blur">
      <div className="grid grid-cols-4 gap-1 p-1.5">
        {TABS.map(({ href, name, pages, icon }) => {
          const current = path === href || Boolean(pages?.includes(path));
          return (
            <PendingLink
              key={href}
              href={href}
              current={current}
              preload={!current}
              className={`flex min-h-13 items-center justify-center rounded-full text-[13px] ${current ? "bg-aprendizaje/14 font-bold" : "font-medium text-soft"}`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-6"
              >
                {icon}
              </svg>
              {name}
            </PendingLink>
          );
        })}
      </div>
    </nav>
  );
}
