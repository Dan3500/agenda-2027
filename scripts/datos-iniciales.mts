// Carga las metas y los hábitos de 2027. Si ya hay metas, no cambia nada.
import { drizzle } from "drizzle-orm/mysql2";
import { createConnection } from "mysql2/promise";
import { loadInitialData } from "../src/server/agenda/initial-data.ts";
import { parseEnv } from "../src/server/env.ts";

const MESSAGES = {
  created: "Metas y hábitos cargados.",
  exists: "Ya había metas. No se ha cambiado nada.",
  "no-user": "No hay usuario. Créalo antes con el enlace de alta.",
};

const connection = await createConnection({ uri: parseEnv(process.env).DATABASE_URL, timezone: "Z" });
try {
  const result = await loadInitialData(drizzle({ client: connection }));
  console.log(MESSAGES[result]);
  if (result === "no-user") process.exitCode = 1;
} finally {
  await connection.end();
}
