import { expect, it } from "vitest";
import packageJson from "../../package.json";

// El glibc de Hostinger es anterior a 2.29: Next no puede cargar allí su
// compilador nativo y Turbopack no funciona sin él. Webpack sí (con WASM).
it("compila con Webpack, porque Turbopack no funciona en Hostinger", () => {
  expect(packageJson.scripts.build).toBe("next build --webpack");
});
