import type { Pool, PoolClient } from "pg";

export type JobOutcome = "ran" | "skipped_locked" | "skipped_duplicate";

/**
 * Runs a scheduled job at most once per (jobName, runKey) across all worker
 * instances. A session advisory lock prevents concurrent attempts; the unique
 * job_runs row prevents duplicate work after restarts or retries. A row that
 * previously failed may be re-claimed and retried with the same key.
 */
export async function runJob(
  pool: Pool,
  jobName: string,
  runKey: string,
  work: (client: PoolClient) => Promise<void>,
): Promise<JobOutcome> {
  const client = await pool.connect();
  let lockAcquired = false;

  try {
    const lock = await client.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_lock(hashtext($1)::bigint) AS locked",
      [jobName],
    );
    lockAcquired = lock.rows[0]?.locked === true;
    if (!lockAcquired) {
      return "skipped_locked";
    }

    const inserted = await client.query<{ id: string }>(
      "INSERT INTO job_runs (job_name, run_key, status) VALUES ($1, $2, 'running') " +
        "ON CONFLICT (job_name, run_key) DO UPDATE " +
        "SET status = 'running', started_at = now(), finished_at = NULL " +
        "WHERE job_runs.status = 'failed' RETURNING id",
      [jobName, runKey],
    );
    const runId = inserted.rows[0]?.id;
    if (!runId) {
      return "skipped_duplicate";
    }

    try {
      await work(client);
      await client.query(
        "UPDATE job_runs SET status = 'succeeded', finished_at = now() WHERE id = $1",
        [runId],
      );
      return "ran";
    } catch (error) {
      await client
        .query("UPDATE job_runs SET status = 'failed', finished_at = now() WHERE id = $1", [runId])
        .catch(() => undefined);
      throw error;
    }
  } finally {
    if (lockAcquired) {
      await client
        .query("SELECT pg_advisory_unlock(hashtext($1)::bigint)", [jobName])
        .catch(() => undefined);
    }
    client.release();
  }
}
