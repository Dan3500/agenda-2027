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
  className: string;
  children: ReactNode;
};

/** Enlace que se atenúa desde que se toca hasta que llega la página. */
export function PendingLink({ href, label, current, className, children }: Props) {
  return (
    <Link
      href={href}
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
