import { Pool, type PoolConfig } from "pg";

export function createPool(connectionString: string, options: PoolConfig = {}): Pool {
  return new Pool({ connectionString, max: 5, ...options });
}

export async function checkDatabase(pool: Pool): Promise<void> {
  const result = await pool.query<{ ok: number }>("SELECT 1 AS ok");
  if (result.rows[0]?.ok !== 1) {
    throw new Error("Database check failed");
  }
}
