import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema/index.ts",
  out: "./migrations",
  strict: true,
  verbose: true,
  dbCredentials: {
    url:
      process.env.MIGRATOR_DATABASE_URL ??
      "postgresql://placeholder:placeholder@127.0.0.1:5432/placeholder",
  },
});
