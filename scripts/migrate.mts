// Aplica las migraciones pendientes de ./drizzle a la base de datos de DATABASE_URL.
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createConnection } from "mysql2/promise";
import { parseEnv } from "../src/server/env.ts";

const { DATABASE_URL } = parseEnv(process.env);
const { host, pathname } = new URL(DATABASE_URL);
console.log(`Migrando ${pathname.slice(1)} en ${host}…`);

const connection = await createConnection({ uri: DATABASE_URL, timezone: "Z" });
try {
  await migrate(drizzle({ client: connection }), { migrationsFolder: "./drizzle" });
  console.log("Migraciones al día.");
} finally {
  await connection.end();
}
