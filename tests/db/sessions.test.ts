import type { Pool, RowDataPacket } from "mysql2/promise";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSession, deleteSession, findSession, listSessions } from "@/server/auth/sessions";
import type { Db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { migratedDatabase } from "./test-db";

const START = new Date("2027-01-01T10:00:00Z");
const after = (days: number) => new Date(START.getTime() + days * 86_400_000);

let pool: Pool;
let db: Db;
let userId: number;

beforeAll(async () => {
  ({ pool, db } = await migratedDatabase());
});
afterAll(() => pool.end());

beforeEach(async () => {
  await db.delete(users); // borra también las sesiones, en cascada
  const [user] = await db
    .insert(users)
    .values({ name: "Prueba", webauthnUserId: "abc", createdAt: START })
    .$returningId();
  userId = user!.id;
});

const create = (now = START) => createSession(db, { userId, userAgent: "Safari", now });
const rows = async () => (await pool.query<RowDataPacket[]>("SELECT * FROM sessions"))[0];

describe("sesiones", () => {
  it("reconoce al usuario con el token y rechaza cualquier otro", async () => {
    const token = await create();
    expect((await findSession(db, token, START))?.userId).toBe(userId);
    expect(await findSession(db, "otro", START)).toBeNull();
    expect(await findSession(db, token.toUpperCase(), START)).toBeNull();
  });

  it("no guarda el token en la base de datos", async () => {
    const token = await create();
    expect(JSON.stringify(await rows())).not.toContain(token);
  });

  it("caduca a los 400 días sin uso", async () => {
    const token = await create();
    expect(await findSession(db, token, after(400))).toBeNull();
  });

  it("no caduca mientras se use", async () => {
    const token = await create();
    for (const day of [399, 798, 1197]) {
      expect(await findSession(db, token, after(day)), `día ${day}`).not.toBeNull();
    }
  });

  it("escribe en la base de datos como mucho una vez por hora", async () => {
    const token = await create();
    const [before] = await rows();
    await findSession(db, token, after(0.9 / 24));
    expect((await rows())[0]).toEqual(before);
    await findSession(db, token, after(1 / 24));
    expect((await rows())[0]).not.toEqual(before);
  });

  it("cerrar una sesión deja abiertas las demás", async () => {
    const phone = await create();
    const laptop = await create();
    await deleteSession(db, (await findSession(db, phone, START))!);
    expect(await findSession(db, phone, START)).toBeNull();
    expect(await findSession(db, laptop, START)).not.toBeNull();
  });

  it("no permite cerrar la sesión de otro usuario", async () => {
    const token = await create();
    const session = (await findSession(db, token, START))!;
    await deleteSession(db, { ...session, userId: userId + 1 });
    expect(await findSession(db, token, START)).not.toBeNull();
  });

  it("al crear una sesión borra las caducadas", async () => {
    await create();
    await create(after(500));
    expect(await rows()).toHaveLength(1);
  });

  it("enumera los dispositivos del usuario, sin los caducados", async () => {
    await create();
    const recent = await create(after(1));
    const list = await listSessions(db, userId, after(2));
    expect(list).toHaveLength(2);
    expect(list[0]?.tokenHash).toBe((await findSession(db, recent, after(1)))?.tokenHash);
    expect(await listSessions(db, userId, after(400))).toHaveLength(1);
    expect(await listSessions(db, userId + 1, after(2))).toHaveLength(0);
  });

  it("admite un user agent muy largo", async () => {
    await createSession(db, { userId, userAgent: "x".repeat(1000), now: START });
    expect((await rows())[0]?.user_agent).toHaveLength(255);
  });
});
