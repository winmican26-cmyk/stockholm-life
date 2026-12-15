import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

/**
 * Loads the monorepo root .env (if present). Shell-provided variables always
 * win because dotenv does not override existing values by default.
 */
export function loadRootEnv(): void {
  const envPath = fileURLToPath(new URL("../../../.env", import.meta.url));
  if (existsSync(envPath)) {
    config({ path: envPath, quiet: true });
  }
}
