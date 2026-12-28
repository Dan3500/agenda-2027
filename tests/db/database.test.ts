import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool, type Pool, type RowDataPacket } from "mysql2/promise";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { isDatabaseUp } from "@/server/db/health";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Falta TEST_DATABASE_URL (copia .env.example en .env.local)");
const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith("_test")) throw new Error("TEST_DATABASE_URL debe acabar en _test");

let pool: Pool;

beforeAll(async () => {
  pool = createPool({ uri: url, connectionLimit: 1, timezone: "Z" });
  await pool.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await pool.query(`CREATE DATABASE \`${dbName}\` CHARACTER SET latin1`);
  await pool.query(`USE \`${dbName}\``);
});

afterAll(() => pool.end());

describe("base de datos", () => {
  it("es MariaDB 12.3, como en Hostinger", async () => {
    const [rows] = await pool.query<RowDataPacket[]>("SELECT VERSION() AS version");
    expect(rows[0]?.version).toMatch(/^12\.3\..*MariaDB/);
  });

  it("aplica las migraciones desde cero y repetirlas no cambia nada", async () => {
    const db = drizzle({ client: pool });
    const count = async () => {
      const [rows] = await pool.query<RowDataPacket[]>(
        "SELECT COUNT(*) AS n FROM __drizzle_migrations",
      );
      return Number(rows[0]?.n);
    };
    await migrate(db, { migrationsFolder: "./drizzle" });
    const applied = await count();
    expect(applied).toBeGreaterThan(0);
    await migrate(db, { migrationsFolder: "./drizzle" });
    expect(await count()).toBe(applied);
  });

  it("queda en utf8mb4 tras migrar", async () => {
    const [rows] = await pool.query<RowDataPacket[]>(
      "SELECT DEFAULT_CHARACTER_SET_NAME AS charset FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?",
      [dbName],
    );
    expect(rows[0]?.charset).toBe("utf8mb4");
  });
});

describe("isDatabaseUp", () => {
  it("es true con conexión", async () => {
    expect(await isDatabaseUp(pool)).toBe(true);
  });

  it("es false sin conexión y solo registra el código", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const down = createPool({ uri: "mysql://usuario:clave@127.0.0.1:1/nada" });
    expect(await isDatabaseUp(down)).toBe(false);
    expect(log.mock.calls.flat().join(" ")).toContain("ECONNREFUSED");
    expect(log.mock.calls.flat().join(" ")).not.toContain("usuario");
    await down.end();
    log.mockRestore();
  });
});
