import type { NextConfig } from "next";

// La política de contenido (CSP) está en src/proxy.ts, porque cambia en cada visita.
const securityHeaders = [
  // Sin includeSubDomains: solo afecta a este subdominio.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

// Hostinger exige un objeto (no una función) y añade él mismo `output`.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
};

export default nextConfig;
