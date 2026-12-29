import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

// Copia propia de la letra: ni la web ni la compilación dependen de Google.
const figtree = localFont({
  src: "./_ui/figtree/figtree-latin.woff2",
  weight: "300 900",
  variable: "--font-figtree",
});

// Cada visita necesita su propio código para la política de contenido (src/proxy.ts).
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Agenda 2027",
  description: "Seguimiento personal de 2027",
  robots: { index: false, follow: false },
  // Instalada en el iPhone, el fondo llega hasta detrás de la hora.
  appleWebApp: { title: "Agenda", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2450c8",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className={figtree.variable}>
      <body className="min-h-dvh font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
