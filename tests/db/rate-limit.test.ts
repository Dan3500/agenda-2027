import type { Pool } from "mysql2/promise";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { clearAttempts, MAX_ATTEMPTS, registerAttempt } from "@/server/auth/rate-limit";
import type { Db } from "@/server/db/client";
import { authAttempts } from "@/server/db/schema";
import { migratedDatabase } from "./test-db";

const NOW = new Date("2027-01-01T10:00:00Z");
const minutes = (n: number) => new Date(NOW.getTime() + n * 60_000);
let pool: Pool;
let db: Db;
beforeAll(async () => {
  ({ pool, db } = await migratedDatabase());
});
afterAll(() => pool.end());
beforeEach(async () => {
  await db.delete(authAttempts);
});

async function exhaust() {
  for (let i = 0; i < MAX_ATTEMPTS; i++) {
    expect(await registerAttempt(db, "login", "1.1.1.1", NOW)).toBe(true);
  }
}

describe("límite de intentos", () => {
  it("permite 10 y rechaza el siguiente", async () => {
    await exhaust();
    expect(await registerAttempt(db, "login", "1.1.1.1", NOW)).toBe(false);
  });

  it("no afecta a otras conexiones ni a otras operaciones", async () => {
    await exhaust();
    expect(await registerAttempt(db, "login", "2.2.2.2", NOW)).toBe(true);
    expect(await registerAttempt(db, "register", "1.1.1.1", NOW)).toBe(true);
  });

  it("se libera a los 15 minutos", async () => {
    await exhaust();
    expect(await registerAttempt(db, "login", "1.1.1.1", minutes(14))).toBe(false);
    expect(await registerAttempt(db, "login", "1.1.1.1", minutes(30))).toBe(true);
  });

  it("entrar bien borra los intentos de esa conexión", async () => {
    await exhaust();
    await clearAttempts(db, "login", "1.1.1.1");
    expect(await registerAttempt(db, "login", "1.1.1.1", NOW)).toBe(true);
  });

  it("no guarda la dirección IP", async () => {
    await registerAttempt(db, "login", "1.1.1.1", NOW);
    expect(JSON.stringify(await db.select().from(authAttempts))).not.toContain("1.1.1.1");
  });
});
