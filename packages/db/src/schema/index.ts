import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const JOB_RUN_STATUSES = ["running", "succeeded", "failed"] as const;
export type JobRunStatus = (typeof JOB_RUN_STATUSES)[number];

/**
 * Durable record of scheduled job executions. The unique (job_name, run_key)
 * pair makes every job idempotent across retries and restarts.
 */
export const jobRuns = pgTable(
  "job_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobName: text("job_name").notNull(),
    runKey: text("run_key").notNull(),
    status: text("status").notNull().default("running"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [
    uniqueIndex("job_runs_job_name_run_key_uq").on(table.jobName, table.runKey),
    index("job_runs_started_at_idx").on(table.startedAt),
    check("job_runs_status_chk", sql`${table.status} IN ('running', 'succeeded', 'failed')`),
  ],
);
