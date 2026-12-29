import type { Pool } from "mysql2/promise";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { consumeChallenge, saveChallenge } from "@/server/auth/challenges";
import { createEnrollment, findEnrollmentUser } from "@/server/auth/enrollment";
import { startPasskeyRegistration } from "@/server/auth/registration";
import type { Db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { migratedDatabase } from "./test-db";

const NOW = new Date("2027-01-01T10:00:00Z");
const minutes = (n: number) => new Date(NOW.getTime() + n * 60_000);
const rp = { name: "Agenda", origin: "http://localhost:3000", id: "localhost" };

let pool: Pool;
let db: Db;
beforeAll(async () => {
  ({ pool, db } = await migratedDatabase());
});
afterAll(() => pool.end());
beforeEach(async () => {
  await db.delete(users);
});

describe("enlace de alta", () => {
  it("crea el usuario una sola vez", async () => {
    const first = await createEnrollment(db, { name: "Daniel", now: NOW });
    const second = await createEnrollment(db, { name: "Otra persona", now: NOW });
    expect(first.created).toBe(true);
    expect(second).toMatchObject({ created: false, userName: "Daniel" });
    expect(await db.select().from(users)).toHaveLength(1);
  });

  it("exige un nombre si no hay usuario", async () => {
    await expect(createEnrollment(db, { name: undefined, now: NOW })).rejects.toThrow("nombre");
  });

  it("funciona durante 15 minutos", async () => {
    const { token } = await createEnrollment(db, { name: "Daniel", now: NOW });
    expect(await findEnrollmentUser(db, token, minutes(14))).not.toBeNull();
    expect(await findEnrollmentUser(db, token, minutes(15))).toBeNull();
  });

  it("un enlace nuevo anula el anterior", async () => {
    const old = await createEnrollment(db, { name: "Daniel", now: NOW });
    await createEnrollment(db, { name: undefined, now: NOW });
    expect(await findEnrollmentUser(db, old.token, NOW)).toBeNull();
  });

  it("sin enlace válido no se generan opciones de registro", async () => {
    await createEnrollment(db, { name: "Daniel", now: NOW });
    expect(await startPasskeyRegistration(db, rp, { kind: "link", token: "x".repeat(43) }, NOW)).toBeNull();
  });

  it("exige verificar a la persona (Face ID, huella o PIN)", async () => {
    const { token } = await createEnrollment(db, { name: "Daniel", now: NOW });
    const options = await startPasskeyRegistration(db, rp, { kind: "link", token }, NOW);
    expect(options?.authenticatorSelection).toMatchObject({
      residentKey: "required",
      userVerification: "required",
    });
  });
});

describe("retos", () => {
  it("se gastan al primer uso, también con peticiones simultáneas", async () => {
    await saveChallenge(db, "register", "reto", NOW);
    const results = await Promise.all([
      consumeChallenge(db, "register", "reto", NOW),
      consumeChallenge(db, "register", "reto", NOW),
    ]);
    expect(results.filter(Boolean)).toHaveLength(1);
  });

  it("no sirven caducados ni para otra operación", async () => {
    await saveChallenge(db, "register", "reto", NOW);
    expect(await consumeChallenge(db, "login", "reto", NOW)).toBe(false);
    expect(await consumeChallenge(db, "register", "reto", minutes(5))).toBe(false);
  });
});
