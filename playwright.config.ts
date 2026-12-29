import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const databaseUrl = process.env.E2E_DATABASE_URL;
if (!databaseUrl) throw new Error("Falta E2E_DATABASE_URL (copia .env.example en .env.local)");

const origin = "http://localhost:3100";

// Prueba el build de producción: ejecuta antes `npm run build`.
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1, // comparten la base de datos
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: origin, ...devices["Pixel 7"] },
  webServer: {
    command: "npm run start -- -p 3100",
    url: origin,
    env: { DATABASE_URL: databaseUrl, APP_ORIGIN: origin },
  },
});
