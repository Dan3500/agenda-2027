import type { Pool } from "mysql2/promise";

export async function isDatabaseUp(pool: Pick<Pool, "query">): Promise<boolean> {
  try {
    await pool.query({ sql: "SELECT 1", timeout: 3_000 });
    return true;
  } catch (error) {
    // Solo el código: el mensaje completo incluye usuario y host.
    const code = error instanceof Error && "code" in error ? String(error.code) : "DESCONOCIDO";
    console.error(`[health] la base de datos no responde: ${code}`);
    return false;
  }
}
