import { systemClock } from "@stockholmlife/game-core";
import { createHealthServer } from "@stockholmlife/shared/health-server";
import { Pool } from "pg";
import { runJob } from "./run-job";
import { minuteRunKey } from "./schedule";

const version = process.env.APP_VERSION ?? "dev";
const port = Number.parseInt(process.env.WORKER_PORT ?? process.env.PORT ?? "3002", 10);
const databaseUrl = process.env.DATABASE_URL;

const health = createHealthServer({ service: "worker", version });
health.listen(port, "0.0.0.0", () => {
  console.log(`[worker] health listening on :${port}`);
});

const pool = databaseUrl ? new Pool({ connectionString: databaseUrl, max: 2 }) : null;
if (!pool) {
  console.warn("[worker] DATABASE_URL not set; heartbeat disabled in M0 skeleton.");
}

const clock = systemClock();
let tickInFlight = false;

async function tick(): Promise<void> {
  if (!pool || tickInFlight) {
    return;
  }
  tickInFlight = true;
  try {
    const runKey = minuteRunKey("heartbeat", clock.now());
    const outcome = await runJob(pool, "heartbeat", runKey, async (client) => {
      await client.query("SELECT 1");
    });
    if (outcome === "ran") {
      console.log(`[worker] heartbeat ${runKey} ok`);
    }
  } catch (error) {
    console.error("[worker] heartbeat failed", error);
  } finally {
    tickInFlight = false;
  }
}

const timer = pool ? setInterval(() => void tick(), 60_000) : null;
if (pool) {
  void tick();
}

async function shutdown(): Promise<void> {
  if (timer) {
    clearInterval(timer);
  }
  await new Promise<void>((resolve) => health.close(() => resolve()));
  if (pool) {
    await pool.end();
  }
  process.exit(0);
}

process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
