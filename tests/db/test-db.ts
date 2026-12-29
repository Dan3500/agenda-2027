import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";

const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Falta TEST_DATABASE_URL (copia .env.example en .env.local)");
export const dbName = new URL(url).pathname.slice(1);
if (!dbName.endsWith("_test")) throw new Error("TEST_DATABASE_URL debe acabar en _test");

/** Vacía la base de pruebas. Parte de latin1 para comprobar que la migración lo corrige. */
export async function emptyDatabase() {
  const pool = createPool({ uri: url, connectionLimit: 1, timezone: "Z" });
  await pool.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await pool.query(`CREATE DATABASE \`${dbName}\` CHARACTER SET latin1`);
  await pool.query(`USE \`${dbName}\``);
  return pool;
}

export async function migratedDatabase() {
  const pool = await emptyDatabase();
  const db = drizzle({ client: pool });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return { pool, db };
}
