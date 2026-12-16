import { createHash, createHmac, randomBytes } from "node:crypto";
import type { Pool, PoolClient } from "pg";

/** Anything that can run a parameterized query: a pool or a transaction client. */
export type Queryable = Pick<Pool, "query"> | Pick<PoolClient, "query">;

export const SESSION_COOKIE_NAME = "sl_session";
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const SESSION_ABSOLUTE_CAP_MS = 90 * 24 * 60 * 60 * 1000;

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function hashIp(ip: string, pepper: string): string {
  return createHmac("sha256", pepper).update(ip, "utf8").digest("hex");
}

export function parseCookieHeader(header: string | null, name: string): string | undefined {
  if (!header) {
    return undefined;
  }
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) {
      continue;
    }
    const key = part.slice(0, index).trim();
    if (key === name) {
      const value = part.slice(index + 1).trim();
      try {
        return decodeURIComponent(value);
      } catch {
        return value;
      }
    }
  }
  return undefined;
}

export function serializeSessionCookie(
  token: string,
  options: { secure: boolean; maxAgeSeconds?: number },
): string {
  const maxAge = options.maxAgeSeconds ?? SESSION_TTL_MS / 1000;
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export function serializeClearSessionCookie(options: { secure: boolean }): string {
  const parts = [`${SESSION_COOKIE_NAME}=`, "Path=/", "HttpOnly", "SameSite=Lax", "Max-Age=0"];
  if (options.secure) {
    parts.push("Secure");
  }
  return parts.join("; ");
}

export interface SessionRecord {
  token: string;
  sessionId: string;
  expiresAt: Date;
}

export async function createSession(
  db: Queryable,
  input: { accountId: string; ipHash?: string | null; userAgent?: string | null; now: Date },
): Promise<SessionRecord> {
  const token = generateSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = new Date(input.now.getTime() + SESSION_TTL_MS);
  const result = await db.query<{ id: string }>(
    "INSERT INTO sessions (account_id, token_hash, expires_at, ip_hash, user_agent, last_seen_at, created_at) " +
      "VALUES ($1, $2, $3, $4, $5, $6, $6) RETURNING id",
    [
      input.accountId,
      tokenHash,
      expiresAt,
      input.ipHash ?? null,
      input.userAgent ? input.userAgent.slice(0, 512) : null,
      input.now,
    ],
  );
  const sessionId = result.rows[0]?.id;
  if (!sessionId) {
    throw new Error("Failed to create session");
  }
  return { token, sessionId, expiresAt };
}

export interface SessionAccount {
  accountId: string;
  username: string;
  email: string | null;
  emailVerifiedAt: Date | null;
  status: string;
  onboardingStep: string;
  locale: string;
  ageGatePassedAt: Date;
  policyVersion: string;
  createdAt: Date;
  sessionExpiresAt: Date;
}

interface SessionJoinRow {
  account_id: string;
  username: string;
  email: string | null;
  email_verified_at: Date | null;
  status: string;
  onboarding_step: string;
  locale: string;
  age_gate_passed_at: Date;
  policy_version: string;
  created_at: Date;
  expires_at: Date;
}

/**
 * Resolves a session token to an active account and slides the session expiry
 * (30 days) without exceeding the 90-day absolute cap from session creation.
 */
export async function resolveSession(
  pool: Pool,
  token: string,
  now: Date,
): Promise<SessionAccount | null> {
  if (!token || token.length > 256) {
    return null;
  }
  const tokenHash = hashSessionToken(token);
  const result = await pool.query<SessionJoinRow & { updated_expires_at: Date }>(
    "WITH touched AS ( " +
      "  UPDATE sessions SET last_seen_at = $2::timestamptz, " +
      "    expires_at = LEAST(created_at + interval '90 days', $2::timestamptz + interval '30 days') " +
      "  WHERE token_hash = $1 AND revoked_at IS NULL AND expires_at > $2::timestamptz " +
      "  RETURNING account_id, expires_at AS updated_expires_at " +
      ") " +
      "SELECT a.id AS account_id, a.username::text AS username, a.email::text AS email, " +
      "  a.email_verified_at, a.status, a.onboarding_step, a.locale, a.age_gate_passed_at, " +
      "  a.policy_version, a.created_at, t.updated_expires_at " +
      "FROM touched t JOIN accounts a ON a.id = t.account_id " +
      "WHERE a.status = 'active'",
    [tokenHash, now],
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    accountId: row.account_id,
    username: row.username,
    email: row.email,
    emailVerifiedAt: row.email_verified_at,
    status: row.status,
    onboardingStep: row.onboarding_step,
    locale: row.locale,
    ageGatePassedAt: row.age_gate_passed_at,
    policyVersion: row.policy_version,
    createdAt: row.created_at,
    sessionExpiresAt: row.updated_expires_at,
  };
}

export async function revokeSession(pool: Pool, token: string, now: Date): Promise<boolean> {
  if (!token) {
    return false;
  }
  const result = await pool.query(
    "UPDATE sessions SET revoked_at = $2 WHERE token_hash = $1 AND revoked_at IS NULL",
    [hashSessionToken(token), now],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function revokeAllSessions(pool: Pool, accountId: string, now: Date): Promise<number> {
  const result = await pool.query(
    "UPDATE sessions SET revoked_at = $2 WHERE account_id = $1 AND revoked_at IS NULL",
    [accountId, now],
  );
  return result.rowCount ?? 0;
}

export function sessionCookieMaxAgeSeconds(expiresAt: Date, now: Date): number {
  return Math.max(0, Math.floor((expiresAt.getTime() - now.getTime()) / 1000));
}

export function absoluteCapDate(createdAt: Date): Date {
  return new Date(createdAt.getTime() + SESSION_ABSOLUTE_CAP_MS);
}
