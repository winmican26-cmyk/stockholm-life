export const DB_ROLES = {
  migrator: "sl_migrator",
  app: "sl_app",
} as const;

export const DEFAULT_DB_NAME = "stockholm_life";

export interface RoleCredentials {
  username: string;
  password: string;
}

export function databaseUrl(
  adminUrl: string,
  database: string,
  credentials?: RoleCredentials,
): string {
  const url = new URL(adminUrl);
  url.pathname = `/${database}`;
  if (credentials) {
    url.username = credentials.username;
    url.password = credentials.password;
  }
  return url.toString();
}
