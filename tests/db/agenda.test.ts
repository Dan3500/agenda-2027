import { eq } from "drizzle-orm";
import type { Pool } from "mysql2/promise";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { loadWeek, saveEntry } from "@/server/agenda/entries";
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

describe("registros de la semana", () => {
  const TODAY = "2027-01-15";
  const setup = async () => {
    const userId = await createUser();
    await loadInitialData(db);
    const { habits: all } = await loadWeek(db, userId, "2027-01-11");
    const id = (name: string) => all.find((habit) => habit.name === name)!.id;
    return { userId, id };
  };

  it("trae los hábitos con su área y su objetivo, y solo lo de esa semana", async () => {
    const { userId, id } = await setup();
    const habitId = id("Inglés");
    for (const day of ["2027-01-10", "2027-01-11", "2027-01-17", "2027-01-18"]) {
      expect(await saveEntry(db, userId, { habitId, day, value: 30 }, "2027-01-18")).toBe(true);
    }
    const week = await loadWeek(db, userId, "2027-01-11");
    expect(week.habits).toHaveLength(6);
    expect(week.habits[2]).toMatchObject({
      name: "Nutrición",
      area: "fisico",
      targets: [{ from: "2026-12-28", amount: 6, goodDays: 7 }],
    });
    expect(week.entries.map((entry) => entry.day).sort()).toEqual(["2027-01-11", "2027-01-17"]);
  });

  it("corrige el valor del día, y con 0 borra solo ese día", async () => {
    const { userId, id } = await setup();
    const entry = { habitId: id("Inglés"), day: TODAY };
    await saveEntry(db, userId, { ...entry, value: 30 }, TODAY);
    await saveEntry(db, userId, { ...entry, value: 45 }, TODAY);
    expect(await db.select().from(entries)).toMatchObject([{ value: 45 }]);
    const others = [
      { ...entry, day: "2027-01-14", value: 15 },
      { habitId: id("Cardio"), day: TODAY, value: 1 },
    ];
    for (const other of others) await saveEntry(db, userId, other, TODAY);
    await saveEntry(db, userId, { ...entry, value: 0 }, TODAY);
    const left = await db.select().from(entries);
    expect(left).toHaveLength(2);
    expect(left).toEqual(expect.arrayContaining(others.map((other) => expect.objectContaining(other))));
  });

  it("rechaza días y valores que no tocan, y hábitos de otra persona", async () => {
    const { userId, id } = await setup();
    const good = { habitId: id("Nutrición"), day: TODAY, value: 4 };
    const save = (change: Partial<typeof good>, user = userId) =>
      saveEntry(db, user, { ...good, ...change }, TODAY);
    expect(await save({ day: "2027-01-16" })).toBe(false);
    expect(await save({ day: "2026-12-31" })).toBe(false);
    expect(await save({ value: 5 })).toBe(false);
    expect(await save({ value: -1 })).toBe(false);
    expect(await save({ habitId: id("Cardio"), value: 2 })).toBe(false);
    expect(await save({ habitId: id("Inglés"), value: 1441 })).toBe(false);
    expect(await save({ habitId: 9999 })).toBe(false);
    expect(await save({}, userId + 1)).toBe(false);
    expect((await loadWeek(db, userId + 1, "2027-01-11")).habits).toHaveLength(0);
    expect(await db.select().from(entries)).toHaveLength(0);
    expect(await save({})).toBe(true);
  });

  it("un hábito archivado se ve en sus semanas, pero no después", async () => {
    const { userId, id } = await setup();
    const habitId = id("Cardio");
    await db.update(habits).set({ archivedOn: "2027-01-13" }).where(eq(habits.id, habitId));
    const names = async (week: string) =>
      (await loadWeek(db, userId, week)).habits.map((habit) => habit.name);
    expect(await names("2027-01-11")).toContain("Cardio");
    expect(await names("2027-01-18")).not.toContain("Cardio");
    expect(await saveEntry(db, userId, { habitId, day: "2027-01-12", value: 1 }, TODAY)).toBe(true);
    expect(await saveEntry(db, userId, { habitId, day: "2027-01-13", value: 1 }, TODAY)).toBe(false);
  });
});
