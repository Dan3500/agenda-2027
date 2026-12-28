import { defineConfig } from "drizzle-kit";

// Solo para generar SQL. Las migraciones se aplican con `npm run db:migrate`.
export default defineConfig({
  dialect: "mysql",
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
});
