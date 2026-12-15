import { createRealtimeServer } from "./server";

const port = Number.parseInt(process.env.REALTIME_PORT ?? process.env.PORT ?? "3001", 10);
const version = process.env.APP_VERSION ?? "dev";
const corsOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

const instance = createRealtimeServer({ version, corsOrigins });

instance.httpServer.listen(port, "0.0.0.0", () => {
  console.log(`[realtime] listening on :${port}`);
});

async function shutdown(): Promise<void> {
  await instance.close();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
