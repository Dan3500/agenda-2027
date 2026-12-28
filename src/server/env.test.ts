import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("acepta una URL de MySQL", () => {
    const DATABASE_URL = "mysql://u:p@127.0.0.1:3306/agenda";
    expect(parseEnv({ DATABASE_URL })).toEqual({ DATABASE_URL });
  });

  it("falla si falta, nombrando la variable", () => {
    expect(() => parseEnv({})).toThrow("DATABASE_URL");
  });

  it("rechaza otro protocolo sin revelar el valor", () => {
    let message = "";
    try {
      parseEnv({ DATABASE_URL: "postgres://usuario:clave-secreta@host/bd" });
    } catch (error) {
      message = String(error);
    }
    expect(message).toContain("DATABASE_URL");
    expect(message).not.toContain("clave-secreta");
  });
});
