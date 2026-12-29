import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** Impide que una capa importe lo que no le toca. Ver «Arquitectura» en README.md. */
const layer = (files, regex, message) => ({
  files: [files],
  rules: { "no-restricted-imports": ["error", { patterns: [{ regex, message }] }] },
});

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  layer(
    "src/domain/**",
    "^(?!\\./|vitest$)",
    "domain/ solo puede importar de domain/: ni web, ni base de datos, ni paquetes.",
  ),
  layer(
    "src/server/**",
    "^(@/app|react)(/|$)|^(\\.\\./)+app/",
    "server/ no puede depender de las pantallas.",
  ),
  layer(
    "src/app/**",
    "^(drizzle-orm|mysql2)(/|$)|/db/schema$",
    "app/ no consulta la base de datos: usa una función de server/.",
  ),
  globalIgnores([".next/**", "coverage/**", "next-env.d.ts"]),
]);
