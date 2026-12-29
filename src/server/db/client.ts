import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import { createPool, type Pool } from "mysql2/promise";
import { parseEnv } from "../env";

// En desarrollo, Next recarga los módulos: se guarda el pool en globalThis
// para no abrir conexiones nuevas en cada recarga.
const globalForDb = globalThis as typeof globalThis & { agendaPool?: Pool };

/** Se crea en el primer uso, así `next build` no necesita base de datos. */
export function getPool(): Pool {
  globalForDb.agendaPool ??= createPool({
    uri: parseEnv(process.env).DATABASE_URL,
    connectionLimit: 5,
    queueLimit: 50,
    connectTimeout: 5_000,
    timezone: "Z",
  });
  return globalForDb.agendaPool;
}

export type Db = MySql2Database;

/** MariaDB: usar select/insert/update, no `db.query` (genera SQL solo de MySQL). */
export function getDb(): Db {
  return drizzle({ client: getPool() });
}
