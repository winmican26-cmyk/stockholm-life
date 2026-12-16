import { createPool } from "@stockholmlife/db";
import type { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __stockholmLifePool: Pool | undefined;
}

/** Process-wide Postgres pool for Next.js server routes (reused across HMR reloads). */
export function getPool(): Pool {
  if (!globalThis.__stockholmLifePool) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) {
      throw new Error("DATABASE_URL is not configured");
    }
    const pool = createPool(databaseUrl, { max: 10 });
    pool.on("error", (error) => {
      console.error("[db] idle client error", error);
    });
    globalThis.__stockholmLifePool = pool;
  }
  return globalThis.__stockholmLifePool;
}
