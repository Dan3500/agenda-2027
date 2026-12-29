// Aplica las migraciones pendientes de ./drizzle a la base de datos de DATABASE_URL.
// Con --pendientes solo las enumera, sin cambiar nada.
import { drizzle } from "drizzle-orm/mysql2";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { readFileSync } from "node:fs";
import { createConnection, type RowDataPacket } from "mysql2/promise";
import { parseEnv } from "../src/server/env.ts";

const migrationsFolder = "./drizzle";
const { DATABASE_URL } = parseEnv(process.env);
const { host, pathname } = new URL(DATABASE_URL);

const connection = await createConnection({ uri: DATABASE_URL, timezone: "Z" });
try {
  const [tables] = await connection.query<RowDataPacket[]>("SHOW TABLES LIKE '__drizzle_migrations'");
  const [last] = tables.length
    ? await connection.query<RowDataPacket[]>("SELECT MAX(created_at) AS at FROM __drizzle_migrations")
    : [[]];
  const lastApplied = Number(last[0]?.at ?? 0);
  const journal: { entries: { when: number; tag: string }[] } = JSON.parse(
    readFileSync(`${migrationsFolder}/meta/_journal.json`, "utf8"),
  );
  readMigrationFiles({ migrationsFolder }); // falla si falta algún archivo
  const pending = journal.entries.filter((entry) => entry.when > lastApplied);

  console.log(`Base de datos ${pathname.slice(1)} en ${host}`);
  if (pending.length === 0) {
    console.log("Migraciones al día.");
  } else {
    console.log(`Pendientes: ${pending.map((entry) => entry.tag).join(", ")}`);
    if (!process.argv.includes("--pendientes")) {
      await migrate(drizzle({ client: connection }), { migrationsFolder });
      console.log("Aplicadas.");
    }
  }
} finally {
  await connection.end();
}
