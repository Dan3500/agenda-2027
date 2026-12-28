import { getPool } from "@/server/db/client";
import { isDatabaseUp } from "@/server/db/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const up = await isDatabaseUp(getPool());
  return Response.json(
    { status: up ? "ok" : "error" },
    { status: up ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
