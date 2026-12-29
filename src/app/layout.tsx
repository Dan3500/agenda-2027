import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

// Cada visita necesita su propio código para la política de contenido (src/proxy.ts).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agenda 2027",
  description: "Seguimiento personal de 2027",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-dvh bg-white text-neutral-900 antialiased dark:bg-neutral-950 dark:text-neutral-100">
        {children}
      </body>
    </html>
  );
}
