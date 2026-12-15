import { Pool } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const appUrl = process.env.DATABASE_URL;
const migratorUrl = process.env.MIGRATOR_DATABASE_URL;
const suite = appUrl && migratorUrl ? describe : describe.skip;

suite("database roles and migrations (integration)", () => {
  let appPool: Pool;

  beforeAll(() => {
    appPool = new Pool({ connectionString: appUrl });
  });

  afterAll(async () => {
    await appPool.end();
  });

  it("lets the app role insert, read, update and delete job_runs", async () => {
    const key = `integration-${crypto.randomUUID()}`;
    const inserted = await appPool.query<{ id: string }>(
      "INSERT INTO job_runs (job_name, run_key) VALUES ($1, $2) RETURNING id",
      ["integration_test", key],
    );
    expect(inserted.rowCount).toBe(1);

    const updated = await appPool.query(
      "UPDATE job_runs SET status = 'succeeded', finished_at = now() WHERE run_key = $1",
      [key],
    );
    expect(updated.rowCount).toBe(1);

    const selected = await appPool.query<{ status: string }>(
      "SELECT status FROM job_runs WHERE run_key = $1",
      [key],
    );
    expect(selected.rows[0]?.status).toBe("succeeded");

    await appPool.query("DELETE FROM job_runs WHERE run_key = $1", [key]);
  });

  it("forbids the app role from DDL", async () => {
    await expect(appPool.query("CREATE TABLE should_not_exist (id int)")).rejects.toMatchObject({
      code: "42501",
    });
    await expect(appPool.query("DROP TABLE job_runs")).rejects.toMatchObject({ code: "42501" });
  });

  it("applies migrations as the migrator and records them", async () => {
    const migratorPool = new Pool({ connectionString: migratorUrl });
    try {
      const applied = await migratorPool.query<{ count: number }>(
        "SELECT count(*)::int AS count FROM drizzle.__drizzle_migrations",
      );
      expect(applied.rows[0]?.count ?? 0).toBeGreaterThan(0);

      const owner = await migratorPool.query<{ tableowner: string }>(
        "SELECT tableowner FROM pg_tables WHERE schemaname = 'public' AND tablename = 'job_runs'",
      );
      expect(owner.rows[0]?.tableowner).toBe("sl_migrator");
    } finally {
      await migratorPool.end();
    }
  });
});
