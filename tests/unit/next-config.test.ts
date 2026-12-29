import { describe, expect, it } from "vitest";

// Hostinger reescribe next.config.ts antes de compilar y `next build` también
// comprueba los tipos de los tests. La ruta va en una variable para que
// TypeScript no dependa de lo que exporte el archivo reescrito.
const configPath: string = "../../next.config";
const { default: nextConfig } = await import(/* @vite-ignore */ configPath);

// Si se incumple alguna de estas reglas, el despliegue en Hostinger falla
// o ignora la configuración.
describe("next.config para Hostinger", () => {
  it("exporta un objeto, no una función", () => {
    expect(nextConfig).toBeTypeOf("object");
  });

  it("no configura output: lo aplica Hostinger", () => {
    expect(nextConfig).not.toHaveProperty("output");
  });

  it("envía las cabeceras de seguridad en todas las rutas", async () => {
    const [rule] = await nextConfig.headers();
    expect(rule.source).toBe("/:path*");
    expect(rule.headers.map((header: { key: string }) => header.key)).toEqual(
      expect.arrayContaining([
        "Strict-Transport-Security",
        "X-Frame-Options",
        "X-Content-Type-Options",
        "Referrer-Policy",
        "Permissions-Policy",
      ]),
    );
  });
});
