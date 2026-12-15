import { checkDatabase, createPool } from "@stockholmlife/db";
import { apiError, apiSuccess, healthDataSchema } from "@stockholmlife/shared";

export const dynamic = "force-dynamic";

const noStore = { "cache-control": "no-store" };

export async function GET(): Promise<Response> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return Response.json(apiError("DB_NOT_CONFIGURED", "DATABASE_URL is not set"), {
      status: 503,
      headers: noStore,
    });
  }

  const pool = createPool(databaseUrl, { max: 1, connectionTimeoutMillis: 3000 });
  try {
    await checkDatabase(pool);
    const data = healthDataSchema.parse({
      status: "ok",
      service: "web",
      version: process.env.APP_VERSION ?? "dev",
      timestamp: new Date().toISOString(),
    });
    return Response.json(apiSuccess(data), { status: 200, headers: noStore });
  } catch (error) {
    console.error("Readiness check failed", error);
    return Response.json(apiError("DB_UNAVAILABLE", "Database is not reachable"), {
      status: 503,
      headers: noStore,
    });
  } finally {
    await pool.end();
  }
}
