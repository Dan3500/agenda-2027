import { eq } from "drizzle-orm";
import type { Pool } from "mysql2/promise";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loadInitialData } from "@/server/agenda/initial-data";
import { createEnrollment } from "@/server/auth/enrollment";
import type { Db } from "@/server/db/client";
import { entries, expenses, goals, habits, habitTargets, metrics, users } from "@/server/db/schema";
import { migratedDatabase } from "./test-db";

let pool: Pool | undefined;
let db: Db;
beforeEach(async () => {
  await pool?.end();
  ({ pool, db } = await migratedDatabase());
});
afterAll(() => pool?.end());

const createUser = async () => {
  await createEnrollment(db, { name: "Daniel", now: new Date("2027-01-01T10:00:00Z") });
  const [user] = await db.select().from(users);
  return user!.id;
};

describe("datos iniciales", () => {
  it("se cargan una sola vez", async () => {
    await createUser();
    expect(await loadInitialData(db)).toBe("created");
    expect(await loadInitialData(db)).toBe("exists");
    expect(await db.select().from(goals)).toHaveLength(9);

    const targets = await db
      .select({ name: habits.name, amount: habitTargets.amount, goodDays: habitTargets.goodDays })
      .from(habits)
      .innerJoin(habitTargets, eq(habitTargets.habitId, habits.id))
      .orderBy(habits.id);
    expect(targets).toEqual([
      { name: "Musculación", amount: 3, goodDays: null },
      { name: "Cardio", amount: 4, goodDays: null },
      { name: "Nutrición", amount: 6, goodDays: 7 },
      { name: "Inglés", amount: 150, goodDays: null },
      { name: "Ciberseguridad", amount: 60, goodDays: null },
      { name: "Proyectos", amount: 120, goodDays: null },
    ]);
  });

  it("sin usuario no se carga nada", async () => {
    expect(await loadInitialData(db)).toBe("no-user");
    expect(await db.select().from(goals)).toHaveLength(0);
  });
});

describe("tablas", () => {
  it("guardan días y euros exactos, sin horas ni redondeos", async () => {
    const userId = await createUser();
    await db.insert(expenses).values({ userId, day: "2027-03-28", amount: 12.35, note: "Café ☕" });
    const [row] = await db.select().from(expenses);
    expect(row).toMatchObject({ day: "2027-03-28", amount: 12.35, note: "Café ☕" });
  });

  it("solo admiten un registro por hábito y día, y un peso por fin de semana", async () => {
    const userId = await createUser();
    await loadInitialData(db);
    const [habit] = await db.select().from(habits);
    const entry = { habitId: habit!.id, day: "2027-01-02", value: 1 };
    await db.insert(entries).values(entry);
    await expect(db.insert(entries).values(entry)).rejects.toThrow();

    const weight = { userId, kind: "weight" as const, period: "2027-01-02", value: 70.5 };
    await db.insert(metrics).values(weight);
    await expect(db.insert(metrics).values(weight)).rejects.toThrow();
  });

  it("no dejan borrar un hábito que tiene registros", async () => {
    await createUser();
    await loadInitialData(db);
    const [habit] = await db.select().from(habits);
    await db.insert(entries).values({ habitId: habit!.id, day: "2027-01-02", value: 1 });
    await expect(db.delete(habits).where(eq(habits.id, habit!.id))).rejects.toThrow();
  });
});
