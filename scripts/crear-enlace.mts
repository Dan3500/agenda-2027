// Crea el usuario, si no existe, y un enlace de un solo uso para registrar una passkey.
import { drizzle } from "drizzle-orm/mysql2";
import { createConnection } from "mysql2/promise";
import { createEnrollment, ENROLLMENT_MINUTES } from "../src/server/auth/enrollment.ts";
import { parseEnv } from "../src/server/env.ts";

const name = process.argv[2]?.trim().slice(0, 100);
const origin = process.env.APP_ORIGIN ?? "http://localhost:3000";
const connection = await createConnection({ uri: parseEnv(process.env).DATABASE_URL, timezone: "Z" });
try {
  const { token, userName, created } = await createEnrollment(drizzle({ client: connection }), {
    name,
    now: new Date(),
  });
  console.log(created ? `Usuario creado: ${userName}` : `Usuario: ${userName}`);
  console.log(`Abre este enlace en los próximos ${ENROLLMENT_MINUTES} minutos. Sirve una sola vez:`);
  console.log(`\n  ${origin}/alta#${token}\n`);
} finally {
  await connection.end();
}
