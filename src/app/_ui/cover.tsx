import type { ReactNode } from "react";

const RINGS = [
  { radius: 170, done: "M25 430A170 170 0 0 1 342 345" },
  { radius: 134, done: "M61 430A134 134 0 0 1 195 296" },
  { radius: 98, done: "M97 430A98 98 0 0 1 264 361" },
];

/** Pantalla con el atardecer arriba, para las páginas que se ven sin entrar. */
export function Cover({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col">
      <svg
        aria-hidden="true"
        viewBox="0 100 390 330"
        preserveAspectRatio="xMidYMax meet"
        className="h-[38dvh] w-full flex-none bg-[#2450c8]"
      >
        <defs>
          <linearGradient id="sunset" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2450c8" />
            <stop offset="0.42" stopColor="#4a5fd0" />
            <stop offset="0.62" stopColor="#9958cf" />
            <stop offset="0.82" stopColor="#fb66b3" />
            <stop offset="1" stopColor="#ff9a44" />
          </linearGradient>
        </defs>
        {/* Mucho más ancho que el dibujo, para llenar también una pantalla de ordenador. */}
        <rect x="-3000" y="100" width="6390" height="330" fill="url(#sunset)" />
        <circle cx="195" cy="430" r="64" fill="#ffc463" />
        <g fill="none" stroke="#ffffff" strokeWidth="22" strokeLinecap="round">
          {RINGS.map(({ radius, done }) => (
            <g key={radius}>
              <circle cx="195" cy="430" r={radius} strokeOpacity="0.3" />
              <path d={done} />
            </g>
          ))}
        </g>
      </svg>
      <div className="mx-auto w-full max-w-md px-5 pt-8 pb-10">
        <h1 className="text-4xl font-extrabold tracking-tight">{title}</h1>
        {children}
      </div>
    </main>
  );
}
