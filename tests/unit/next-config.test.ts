import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";

// Si se incumple alguna de estas reglas, el despliegue en Hostinger falla
// o ignora la configuración.
describe("next.config para Hostinger", () => {
  it("exporta un objeto, no una función", () => {
    expect(typeof nextConfig).toBe("object");
  });

  it("no configura output: lo aplica Hostinger", () => {
    expect(nextConfig).not.toHaveProperty("output");
  });
});
