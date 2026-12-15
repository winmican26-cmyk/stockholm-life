import { apiSuccess, healthDataSchema } from "@stockholmlife/shared";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const data = healthDataSchema.parse({
    status: "ok",
    service: "web",
    version: process.env.APP_VERSION ?? "dev",
    timestamp: new Date().toISOString(),
  });

  return Response.json(apiSuccess(data), {
    status: 200,
    headers: { "cache-control": "no-store" },
  });
}
