import { Client } from "pg";
import { loadRootEnv } from "./load-env";
import { DB_ROLES, DEFAULT_DB_NAME, databaseUrl } from "./urls";

loadRootEnv();

const adminUrl = process.env.ADMIN_DATABASE_URL;
const database = process.env.APP_DB_NAME ?? DEFAULT_DB_NAME;
const migratorPassword = process.env.MIGRATOR_PASSWORD;
const appPassword = process.env.APP_PASSWORD;

if (!adminUrl) {
  fail("ADMIN_DATABASE_URL is required (superuser/owner connection to the maintenance database).");
}
if (!migratorPassword || !appPassword) {
  fail("MIGRATOR_PASSWORD and APP_PASSWORD are required.");
}
if (!/^[a-z_][a-z0-9_]*$/.test(database)) {
  fail("APP_DB_NAME must be a lowercase Postgres identifier (letters, digits, underscore).");
}

if (adminUrl && migratorPassword && appPassword) {
  await bootstrap({
    adminUrl,
    database,
    migratorPassword,
    appPassword,
  });
}

interface BootstrapOptions {
  adminUrl: string;
  database: string;
  migratorPassword: string;
  appPassword: string;
}

async function bootstrap(options: BootstrapOptions): Promise<void> {
  const admin = new Client({ connectionString: options.adminUrl });
  await admin.connect();
  try {
    await ensureRole(admin, DB_ROLES.migrator, options.migratorPassword);
    await ensureRole(admin, DB_ROLES.app, options.appPassword);

    const existing = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [
      options.database,
    ]);
    if ((existing.rowCount ?? 0) === 0) {
      await admin.query(
        `CREATE DATABASE "${options.database}" OWNER ${DB_ROLES.migrator} ENCODING 'UTF8'`,
      );
      console.log(`Created database ${options.database} (owner ${DB_ROLES.migrator}).`);
    } else {
      console.log(`Database ${options.database} already exists.`);
    }
  } finally {
    await admin.end();
  }

  const target = new Client({ connectionString: databaseUrl(options.adminUrl, options.database) });
  await target.connect();
  try {
    // Precreate the trusted citext extension as the admin so migrations never
    // depend on extension-creation rights of the migrator role (managed
    // Postgres providers can restrict CREATE EXTENSION).
    await target.query("CREATE EXTENSION IF NOT EXISTS citext");
    // The migrator owns the schema; the app role gets DML only. Default
    // privileges ensure future migration-created tables are usable by sl_app.
    await target.query(`ALTER SCHEMA public OWNER TO ${DB_ROLES.migrator}`);
    await target.query("REVOKE CREATE ON SCHEMA public FROM PUBLIC");
    await target.query(`REVOKE ALL ON SCHEMA public FROM ${DB_ROLES.app}`);
    await target.query(`GRANT USAGE ON SCHEMA public TO ${DB_ROLES.app}`);
    await target.query(`GRANT USAGE, CREATE ON SCHEMA public TO ${DB_ROLES.migrator}`);
    await target.query(
      `GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${DB_ROLES.app}`,
    );
    await target.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${DB_ROLES.app}`);
    await target.query(
      `ALTER DEFAULT PRIVILEGES FOR ROLE ${DB_ROLES.migrator} IN SCHEMA public ` +
        `GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${DB_ROLES.app}`,
    );
    await target.query(
      `ALTER DEFAULT PRIVILEGES FOR ROLE ${DB_ROLES.migrator} IN SCHEMA public ` +
        `GRANT USAGE, SELECT ON SEQUENCES TO ${DB_ROLES.app}`,
    );
    console.log(`Privileges applied in ${options.database}.`);
  } finally {
    await target.end();
  }
  console.log("Bootstrap complete. Use DATABASE_URL (sl_app) at runtime and");
  console.log("MIGRATOR_DATABASE_URL (sl_migrator) only for pnpm db:migrate.");
}

async function ensureRole(client: Client, role: string, password: string): Promise<void> {
  const existing = await client.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [role]);
  const literal = client.escapeLiteral(password);
  if ((existing.rowCount ?? 0) === 0) {
    await client.query(
      `CREATE ROLE ${role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD ${literal}`,
    );
    console.log(`Created role ${role}.`);
  } else {
    await client.query(
      `ALTER ROLE ${role} WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD ${literal}`,
    );
    console.log(`Role ${role} already exists; refreshed login settings.`);
  }
}

function fail(message: string): never {
  console.error(`Bootstrap failed: ${message}`);
  process.exit(1);
}
