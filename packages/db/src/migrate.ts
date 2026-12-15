import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { loadRootEnv } from "./load-env";

loadRootEnv();

const migratorUrl = process.env.MIGRATOR_DATABASE_URL;

if (!migratorUrl) {
  console.error("MIGRATOR_DATABASE_URL is required to run migrations.");
  process.exit(1);
}

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));
const pool = new Pool({ connectionString: migratorUrl, max: 1 });

try {
  const db = drizzle(pool);
  await migrate(db, { migrationsFolder });
  console.log("Database migrations applied successfully.");
} catch (error) {
  console.error("Migration failed:", error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
