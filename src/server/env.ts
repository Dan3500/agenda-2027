import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.url({ protocol: /^mysql$/ }),
});

export type Env = z.infer<typeof envSchema>;

/** Valida las variables de entorno. El error nombra la variable, nunca su valor. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const names = [...new Set(result.error.issues.map((issue) => issue.path.join(".")))];
    throw new Error(`Variables de entorno ausentes o no válidas: ${names.join(", ")}`);
  }
  return result.data;
}
