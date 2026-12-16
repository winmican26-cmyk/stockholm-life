import {
  COMMON_BREACHED_PASSWORDS,
  checkPasswordPolicy,
  containsProfanity,
  isReservedUsername,
  loginSchema,
  POLICY_VERSION,
  registerSchema,
} from "@stockholmlife/shared";
import type { Pool } from "pg";
import { hashPassword, verifyPassword } from "./password";
import {
  type AuthRateLimits,
  checkAuthRateLimits,
  DEFAULT_AUTH_RATE_LIMITS,
  type RateLimiter,
} from "./rate-limit";
import {
  createSession,
  hashIp,
  hashSessionToken,
  type Queryable,
  resolveSession,
  revokeAllSessions,
  revokeSession,
  type SessionAccount,
} from "./session";

/**
 * Argon2id hash of a random throwaway password. Used to keep login timing
 * similar whether or not the username exists (account-enumeration defence).
 */
const DUMMY_PASSWORD_HASH =
  "argon2id$v=1$m=19456,t=2,p=1$c3RvY2tob2xtbGlmZS1kdW1teS1zYWx0$dqHlXP-xdQLOU7Cv-tWVj3WfHBKu8iAC8CN89u-dOPg";

export interface PublicAccount {
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  status: string;
  onboardingStep: string;
  locale: string;
  ageGatePassedAt: Date;
  policyVersion: string;
  createdAt: Date;
}

export interface AuthMeta {
  ip: string;
  userAgent?: string | null;
  currentToken?: string;
}

export interface AuthDeps {
  pool: Pool;
  limiter: RateLimiter;
  now: () => Date;
  verifyTurnstile: (token: string | undefined, ip: string) => Promise<boolean>;
  breachCheck?: (password: string) => boolean | Promise<boolean>;
  ipPepper: string;
  limits?: AuthRateLimits;
}

export interface AuthSuccess {
  ok: true;
  account: PublicAccount;
  session: { token: string; expiresAt: Date };
}

export interface AuthFailure {
  ok: false;
  status: number;
  code: string;
  message: string;
  field?: string;
  retryAfterSeconds?: number;
}

export type AuthResult = AuthSuccess | AuthFailure;

interface AccountRow {
  id: string;
  username: string;
  email: string | null;
  password_hash?: string;
  status: string;
  onboarding_step: string;
  locale: string;
  age_gate_passed_at: Date;
  policy_version: string;
  created_at: Date;
}

function toPublicAccount(row: AccountRow): PublicAccount {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    emailVerified: false,
    status: row.status,
    onboardingStep: row.onboarding_step,
    locale: row.locale,
    ageGatePassedAt: row.age_gate_passed_at,
    policyVersion: row.policy_version,
    createdAt: row.created_at,
  };
}

function fail(
  status: number,
  code: string,
  message: string,
  extra: { field?: string; retryAfterSeconds?: number } = {},
): AuthFailure {
  return { ok: false, status, code, message, ...extra };
}

async function audit(
  db: Queryable,
  input: {
    actorAccountId: string | null;
    action: string;
    entityType?: string;
    entityId?: string;
    after?: unknown;
  },
): Promise<void> {
  await db.query(
    "INSERT INTO audit_log (actor_account_id, action, entity_type, entity_id, after) VALUES ($1, $2, $3, $4, $5)",
    [
      input.actorAccountId,
      input.action,
      input.entityType ?? null,
      input.entityId ?? null,
      input.after === undefined ? null : JSON.stringify(input.after),
    ],
  );
}

async function hashedBreach(deps: AuthDeps, password: string): Promise<boolean> {
  const lower = password.toLowerCase();
  if (COMMON_BREACHED_PASSWORDS.has(password) || COMMON_BREACHED_PASSWORDS.has(lower)) {
    return true;
  }
  if (!deps.breachCheck) {
    return false;
  }
  try {
    return await deps.breachCheck(password);
  } catch (error) {
    console.warn("[auth] breach check failed; relying on bundled list", error);
    return false;
  }
}

function validationFailure(
  issues: readonly { path: PropertyKey[]; message: string }[],
): AuthFailure {
  const first = issues[0];
  const field = first?.path[0] === undefined ? undefined : String(first.path[0]);
  return fail(400, "VALIDATION_ERROR", first?.message ?? "Invalid request.", {
    field,
  });
}

export async function registerAccount(
  deps: AuthDeps,
  rawInput: unknown,
  meta: AuthMeta,
): Promise<AuthResult> {
  const parsed = registerSchema.safeParse(rawInput);
  if (!parsed.success) {
    const ipCheck = await deps.limiter.consume(
      `auth:register:ip:${meta.ip}`,
      deps.limits?.ipLimit ?? DEFAULT_AUTH_RATE_LIMITS.ipLimit,
      deps.limits?.windowSeconds ?? DEFAULT_AUTH_RATE_LIMITS.windowSeconds,
    );
    if (!ipCheck.allowed) {
      return fail(429, "RATE_LIMITED", "Too many attempts. Please wait a moment and try again.", {
        retryAfterSeconds: ipCheck.retryAfterSeconds,
      });
    }
    return validationFailure(parsed.error.issues);
  }
  const input = parsed.data;

  const limit = await checkAuthRateLimits(
    deps.limiter,
    { action: "register", ip: meta.ip, username: input.username },
    deps.limits,
  );
  if (!limit.allowed) {
    return fail(429, "RATE_LIMITED", "Too many attempts. Please wait a moment and try again.", {
      retryAfterSeconds: limit.retryAfterSeconds,
    });
  }

  const human = await deps.verifyTurnstile(input.turnstileToken, meta.ip);
  if (!human) {
    return fail(403, "TURNSTILE_FAILED", "Human verification failed. Please try again.");
  }

  if (isReservedUsername(input.username)) {
    return fail(422, "USERNAME_RESERVED", "That username is reserved. Pick another.", {
      field: "username",
    });
  }
  if (containsProfanity(input.username)) {
    return fail(422, "USERNAME_NOT_ALLOWED", "That username is not allowed. Pick another.", {
      field: "username",
    });
  }

  const breached = await hashedBreach(deps, input.password);
  const policy = checkPasswordPolicy(input.password, input.username, () => breached);
  if (!policy.ok) {
    return fail(422, policy.code, policy.message, { field: "password" });
  }

  const passwordHash = await hashPassword(input.password);
  const now = deps.now();
  const ipHash = meta.ip && meta.ip !== "unknown" ? hashIp(meta.ip, deps.ipPepper) : null;

  // Account, initial session and audit entry are created atomically so a
  // failure can never leave a half-registered account or hide the audit trail.
  const client = await deps.pool.connect();
  let row: AccountRow | undefined;
  let session: { token: string; expiresAt: Date } | undefined;
  try {
    await client.query("BEGIN");
    const inserted = await client.query<AccountRow>(
      "INSERT INTO accounts (username, password_hash, email, age_gate_passed_at, policy_version, onboarding_step, locale, created_at, updated_at) " +
        "VALUES ($1, $2, $3, $4, $5, 'character', $6, $4, $4) " +
        "RETURNING id, username::text AS username, email::text AS email, status, onboarding_step, locale, age_gate_passed_at, policy_version, created_at",
      [input.username, passwordHash, input.email ?? null, now, POLICY_VERSION, input.locale],
    );
    row = inserted.rows[0];
    if (!row) {
      throw new Error("Account insert returned no row");
    }
    session = await createSession(client, {
      accountId: row.id,
      ipHash,
      userAgent: meta.userAgent ?? null,
      now,
    });
    await audit(client, {
      actorAccountId: row.id,
      action: "account.registered",
      entityType: "account",
      entityId: row.id,
      after: { username: row.username, locale: row.locale, hasEmail: Boolean(row.email) },
    });
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    if ((error as { code?: string }).code === "23505") {
      return fail(409, "USERNAME_TAKEN", "That username is not available.", { field: "username" });
    }
    throw error;
  } finally {
    client.release();
  }
  if (!row || !session) {
    throw new Error("Registration transaction produced no session");
  }

  return { ok: true, account: toPublicAccount(row), session };
}

export async function loginAccount(
  deps: AuthDeps,
  rawInput: unknown,
  meta: AuthMeta,
): Promise<AuthResult> {
  const parsed = loginSchema.safeParse(rawInput);
  if (!parsed.success) {
    const ipCheck = await deps.limiter.consume(
      `auth:login:ip:${meta.ip}`,
      deps.limits?.ipLimit ?? DEFAULT_AUTH_RATE_LIMITS.ipLimit,
      deps.limits?.windowSeconds ?? DEFAULT_AUTH_RATE_LIMITS.windowSeconds,
    );
    if (!ipCheck.allowed) {
      return fail(429, "RATE_LIMITED", "Too many attempts. Please wait a moment and try again.", {
        retryAfterSeconds: ipCheck.retryAfterSeconds,
      });
    }
    return validationFailure(parsed.error.issues);
  }
  const input = parsed.data;

  const limit = await checkAuthRateLimits(
    deps.limiter,
    { action: "login", ip: meta.ip, username: input.username },
    deps.limits,
  );
  if (!limit.allowed) {
    return fail(429, "RATE_LIMITED", "Too many attempts. Please wait a moment and try again.", {
      retryAfterSeconds: limit.retryAfterSeconds,
    });
  }

  const human = await deps.verifyTurnstile(input.turnstileToken, meta.ip);
  if (!human) {
    return fail(403, "TURNSTILE_FAILED", "Human verification failed. Please try again.");
  }

  const result = await deps.pool.query<AccountRow>(
    "SELECT id, username::text AS username, email::text AS email, password_hash, status, onboarding_step, locale, age_gate_passed_at, policy_version, created_at " +
      "FROM accounts WHERE username = $1",
    [input.username],
  );
  const row = result.rows[0];
  const passwordOk = await verifyPassword(
    input.password,
    row?.password_hash ?? DUMMY_PASSWORD_HASH,
  );
  if (!row || !passwordOk || row.status !== "active") {
    return fail(401, "INVALID_CREDENTIALS", "Incorrect username or password.");
  }

  const now = deps.now();
  if (meta.currentToken) {
    await revokeSession(deps.pool, meta.currentToken, now);
  }
  await deps.pool.query("UPDATE accounts SET last_login_at = $2, updated_at = $2 WHERE id = $1", [
    row.id,
    now,
  ]);
  const session = await createSession(deps.pool, {
    accountId: row.id,
    ipHash: meta.ip && meta.ip !== "unknown" ? hashIp(meta.ip, deps.ipPepper) : null,
    userAgent: meta.userAgent ?? null,
    now,
  });
  await audit(deps.pool, {
    actorAccountId: row.id,
    action: "account.login",
    entityType: "account",
    entityId: row.id,
  });
  return { ok: true, account: toPublicAccount(row), session };
}

export async function logoutSession(
  pool: Pool,
  token: string | undefined,
  now: Date,
): Promise<void> {
  if (!token) {
    return;
  }
  // Revoke and discover the owner atomically; no row means nothing to audit.
  const revoked = await pool.query<{ account_id: string }>(
    "UPDATE sessions SET revoked_at = $2 WHERE token_hash = $1 AND revoked_at IS NULL RETURNING account_id",
    [hashSessionToken(token), now],
  );
  const accountId = revoked.rows[0]?.account_id;
  if (accountId) {
    await audit(pool, {
      actorAccountId: accountId,
      action: "account.logout",
      entityType: "account",
      entityId: accountId,
    });
  }
}

export async function logoutAllSessions(
  pool: Pool,
  account: SessionAccount,
  now: Date,
): Promise<number> {
  const count = await revokeAllSessions(pool, account.accountId, now);
  await audit(pool, {
    actorAccountId: account.accountId,
    action: "account.logout_all",
    entityType: "account",
    entityId: account.accountId,
    after: { revokedSessions: count },
  });
  return count;
}

export async function getSessionAccount(
  pool: Pool,
  token: string | undefined,
  now: Date,
): Promise<SessionAccount | null> {
  if (!token) {
    return null;
  }
  return resolveSession(pool, token, now);
}

export function toPublicAccountFromSession(session: SessionAccount): PublicAccount {
  return {
    id: session.accountId,
    username: session.username,
    email: session.email,
    emailVerified: session.emailVerifiedAt !== null,
    status: session.status,
    onboardingStep: session.onboardingStep,
    locale: session.locale,
    ageGatePassedAt: session.ageGatePassedAt,
    policyVersion: session.policyVersion,
    createdAt: session.createdAt,
  };
}
