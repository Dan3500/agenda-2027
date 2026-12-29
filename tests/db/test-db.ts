import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "mysql2/promise";

/** Los tests borran la base entera: solo se admite una que acabe en _test. */
export function databaseName(url: string) {
  const name = new URL(url).pathname.slice(1);
  if (!name.endsWith("_test")) throw new Error("La base de datos de tests debe acabar en _test");
  return name;
}

function testUrl() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("Falta TEST_DATABASE_URL (copia .env.example en .env.local)");
  return url;
}

/** Vacía la base de pruebas. Parte de latin1 para comprobar que la migración lo corrige. */
export async function emptyDatabase(url = testUrl()) {
  const dbName = databaseName(url);
  const pool = createPool({ uri: url, connectionLimit: 1, timezone: "Z" });
  await pool.query(`DROP DATABASE IF EXISTS \`${dbName}\``);
  await pool.query(`CREATE DATABASE \`${dbName}\` CHARACTER SET latin1`);
  await pool.query(`USE \`${dbName}\``);
  return pool;
}

export async function migratedDatabase(url = testUrl()) {
  const pool = await emptyDatabase(url);
  const db = drizzle({ client: pool });
  await migrate(db, { migrationsFolder: "./drizzle" });
  return { pool, db };
}
