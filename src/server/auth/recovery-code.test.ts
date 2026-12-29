import { describe, expect, it } from "vitest";
import { createRecoveryCode, normalizeRecoveryCode } from "./recovery-code";

describe("código de recuperación", () => {
  it("tiene 8 grupos de 4 y no se repite", () => {
    const codes = Array.from({ length: 200 }, createRecoveryCode);
    for (const code of codes) expect(code).toMatch(/^([0-9A-HJKMNP-TV-Z]{4}-){7}[0-9A-HJKMNP-TV-Z]{4}$/);
    expect(new Set(codes).size).toBe(200);
  });

  it("se reconoce en minúsculas, con espacios y con O, I o L", () => {
    const expected = "0011" + "A".repeat(28);
    expect(normalizeRecoveryCode(` oOiL ${"aaaa ".repeat(7)}`)).toBe(expected);
    expect(normalizeRecoveryCode(`0011-${"AAAA-".repeat(6)}AAAA`)).toBe(expected);
  });

  it.each(["", "0011", "U".repeat(32), "A".repeat(33), "ñ".repeat(32)])("rechaza %j", (input) => {
    expect(normalizeRecoveryCode(input)).toBeNull();
  });
});
