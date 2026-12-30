"use client";

import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

function Dimmed({ children }: { children: ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "contents *:opacity-50" : "contents"}>{children}</span>;
}

type Props = {
  href: string;
  label?: string;
  current?: boolean;
  /** Trae la página con sus datos antes de tocar el enlace, para que se abra al momento. */
  preload?: boolean;
  className: string;
  children: ReactNode;
};

/** Enlace que se atenúa desde que se toca hasta que llega la página. */
export function PendingLink({ href, label, current, preload, className, children }: Props) {
  return (
    <Link
      href={href}
      prefetch={preload ? true : undefined}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      <Dimmed>
        <span className="flex flex-col items-center">{children}</span>
      </Dimmed>
    </Link>
  );
}
