import { createPool } from "@stockholmlife/db";
import type { Pool } from "pg";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  type AuthDeps,
  getSessionAccount,
  loginAccount,
  logoutAllSessions,
  logoutSession,
  registerAccount,
  toPublicAccountFromSession,
} from "./auth-service";
import { MemoryRateLimiter } from "./rate-limit";
import { hashSessionToken, resolveSession } from "./session";

const databaseUrl = process.env.DATABASE_URL;
const describeWithDatabase = databaseUrl ? describe : describe.skip;

const baseTime = new Date("2026-12-16T12:00:00.000Z");

describe("auth helpers without a database", () => {
  it("maps session accounts to public accounts without leaking secrets", () => {
    const publicAccount = toPublicAccountFromSession({
      accountId: "acc-1",
      username: "sofi",
      email: null,
      emailVerifiedAt: null,
      status: "active",
      onboardingStep: "character",
      locale: "sv",
      ageGatePassedAt: baseTime,
      policyVersion: "v1",
      createdAt: baseTime,
      sessionExpiresAt: baseTime,
    });
    expect(publicAccount).toMatchObject({
      id: "acc-1",
      username: "sofi",
      email: null,
      emailVerified: false,
      onboardingStep: "character",
    });
    expect(Object.keys(publicAccount)).not.toContain("passwordHash");
    expect(Object.keys(publicAccount)).not.toContain("token");
  });
});

describeWithDatabase("auth service (Postgres)", () => {
  let pool: Pool;
  let counter = 0;
  let currentNow = new Date(baseTime);
  let turnstileOk = true;

  function nextUsername(label = "u"): string {
    counter += 1;
    return `it${process.pid.toString(36)}${label}${counter}`;
  }

  function makeDeps(overrides: Partial<AuthDeps> = {}): AuthDeps {
    return {
      pool,
      limiter: new MemoryRateLimiter(() => currentNow.getTime()),
      now: () => currentNow,
      verifyTurnstile: async () => turnstileOk,
      ipPepper: "test-pepper-0123456789abcdef",
      ...overrides,
    };
  }

  function ip(offset = 1): string {
    counter += 1;
    return `203.0.113.${((offset + (counter % 200)) % 250) + 1}`;
  }

  function registration(username: string, overrides: Record<string, unknown> = {}) {
    return {
      username,
      password: "long-enough-passphrase",
      email: "",
      ageGateAccepted: true,
      locale: "sv",
      turnstileToken: "test-token",
      ...overrides,
    };
  }

  beforeAll(async () => {
    pool = createPool(databaseUrl ?? "", { max: 4 });
    await pool.query("DELETE FROM audit_log");
    await pool.query("DELETE FROM sessions");
    await pool.query("DELETE FROM accounts");
  });

  beforeEach(() => {
    currentNow = new Date(baseTime);
    turnstileOk = true;
  });

  afterAll(async () => {
    if (databaseUrl) {
      await pool.end();
    }
  });

  it("registers without email, stores a hashed session, and logs in/out with rotation", async () => {
    const deps = makeDeps();
    const username = nextUsername();
    const registered = await registerAccount(deps, registration(username.toUpperCase()), {
      ip: ip(),
      userAgent: "vitest",
    });
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;

    expect(registered.account.username).toBe(username.toLowerCase());
    expect(registered.account.email).toBeNull();
    expect(registered.account.onboardingStep).toBe("character");
    expect(registered.session.token).not.toBe(hashSessionToken(registered.session.token));

    const stored = await pool.query<{ token_hash: string; ip_hash: string | null }>(
      "SELECT token_hash, ip_hash FROM sessions WHERE token_hash = $1",
      [hashSessionToken(registered.session.token)],
    );
    expect(stored.rows[0]?.token_hash).toBe(hashSessionToken(registered.session.token));
    expect(stored.rows[0]?.token_hash).not.toBe(registered.session.token);
    expect(stored.rows[0]?.ip_hash).toMatch(/^[a-f0-9]{64}$/);

    const accountRow = await pool.query<{ email: string | null }>(
      "SELECT email FROM accounts WHERE id = $1",
      [registered.account.id],
    );
    expect(accountRow.rows[0]?.email).toBeNull();

    const audits = await pool.query<{ action: string }>(
      "SELECT action FROM audit_log WHERE actor_account_id = $1 ORDER BY created_at",
      [registered.account.id],
    );
    expect(audits.rows.map((row) => row.action)).toContain("account.registered");

    // Duplicate usernames are rejected case-insensitively (citext).
    const duplicate = await registerAccount(deps, registration(username.toUpperCase()), {
      ip: ip(),
    });
    expect(duplicate).toMatchObject({ ok: false, status: 409, code: "USERNAME_TAKEN" });

    // Wrong password and the same generic error shape.
    const wrong = await loginAccount(
      deps,
      { username, password: "wrong-password-123", turnstileToken: "tok" },
      { ip: ip() },
    );
    expect(wrong).toMatchObject({ ok: false, status: 401, code: "INVALID_CREDENTIALS" });

    const unknown = await loginAccount(
      deps,
      { username: nextUsername("missing"), password: "wrong-password-123", turnstileToken: "tok" },
      { ip: ip() },
    );
    expect(unknown).toMatchObject({ ok: false, status: 401, code: "INVALID_CREDENTIALS" });

    // Successful login rotates the session: the previous token is revoked.
    const loggedIn = await loginAccount(
      deps,
      { username, password: "long-enough-passphrase", turnstileToken: "tok" },
      { ip: ip(), currentToken: registered.session.token },
    );
    expect(loggedIn.ok).toBe(true);
    if (!loggedIn.ok) return;
    expect(loggedIn.session.token).not.toBe(registered.session.token);
    expect(await resolveSession(pool, registered.session.token, currentNow)).toBeNull();
    const active = await resolveSession(pool, loggedIn.session.token, currentNow);
    expect(active?.username).toBe(username);
    expect(active?.onboardingStep).toBe("character");

    // Single logout revokes only the current session.
    await logoutSession(pool, loggedIn.session.token, currentNow);
    expect(await resolveSession(pool, loggedIn.session.token, currentNow)).toBeNull();
    // Logging out a second time is a harmless no-op.
    await logoutSession(pool, loggedIn.session.token, currentNow);

    // Logout-all revokes every active session for the account.
    const second = await loginAccount(
      deps,
      { username, password: "long-enough-passphrase", turnstileToken: "tok" },
      { ip: ip() },
    );
    const third = await loginAccount(
      deps,
      { username, password: "long-enough-passphrase", turnstileToken: "tok" },
      { ip: ip() },
    );
    expect(second.ok && third.ok).toBe(true);
    if (!second.ok || !third.ok) return;
    const sessionAccount = await getSessionAccount(pool, second.session.token, currentNow);
    expect(sessionAccount).not.toBeNull();
    if (!sessionAccount) return;
    const revoked = await logoutAllSessions(pool, sessionAccount, currentNow);
    expect(revoked).toBeGreaterThanOrEqual(2);
    expect(await resolveSession(pool, second.session.token, currentNow)).toBeNull();
    expect(await resolveSession(pool, third.session.token, currentNow)).toBeNull();
  });

  it("enforces the age gate, username rules, password policy, email validation and Turnstile", async () => {
    const deps = makeDeps();

    const minor = await registerAccount(
      deps,
      registration(nextUsername(), { ageGateAccepted: false }),
      { ip: ip() },
    );
    expect(minor).toMatchObject({
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      field: "ageGateAccepted",
    });

    const reserved = await registerAccount(deps, registration("Admin"), { ip: ip() });
    expect(reserved).toMatchObject({
      ok: false,
      status: 422,
      code: "USERNAME_RESERVED",
      field: "username",
    });

    const profane = await registerAccount(deps, registration("fuckyou1"), { ip: ip() });
    expect(profane).toMatchObject({
      ok: false,
      status: 422,
      code: "USERNAME_NOT_ALLOWED",
      field: "username",
    });

    const malformed = await registerAccount(deps, registration("bad name!"), { ip: ip() });
    expect(malformed).toMatchObject({
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      field: "username",
    });

    const username = nextUsername();
    const breached = await registerAccount(
      deps,
      registration(username, { password: "password123" }),
      { ip: ip() },
    );
    expect(breached).toMatchObject({
      ok: false,
      status: 422,
      code: "PASSWORD_BREACHED",
      field: "password",
    });

    const containsName = await registerAccount(
      deps,
      registration(username, { password: `xx${username}yy-long` }),
      { ip: ip() },
    );
    expect(containsName).toMatchObject({
      ok: false,
      status: 422,
      code: "PASSWORD_TOO_WEAK",
      field: "password",
    });

    const badEmail = await registerAccount(
      deps,
      registration(nextUsername(), { email: "not-an-email" }),
      { ip: ip() },
    );
    expect(badEmail).toMatchObject({
      ok: false,
      status: 400,
      code: "VALIDATION_ERROR",
      field: "email",
    });

    turnstileOk = false;
    const robot = await registerAccount(deps, registration(nextUsername()), { ip: ip() });
    expect(robot).toMatchObject({ ok: false, status: 403, code: "TURNSTILE_FAILED" });
    turnstileOk = true;

    const withEmail = await registerAccount(
      deps,
      registration(nextUsername(), { email: "  Sofi@Example.COM ", locale: "en" }),
      { ip: ip() },
    );
    expect(withEmail.ok).toBe(true);
    if (!withEmail.ok) return;
    expect(withEmail.account.email).toBe("sofi@example.com");
    expect(withEmail.account.locale).toBe("en");
  });

  it("rate limits login per IP and per username with Retry-After information", async () => {
    const username = nextUsername();
    const registered = await registerAccount(makeDeps(), registration(username), { ip: ip() });
    expect(registered.ok).toBe(true);

    const ipLimiter = new MemoryRateLimiter(() => currentNow.getTime());
    const ipDeps = makeDeps({
      limiter: ipLimiter,
      limits: { ipLimit: 2, usernameLimit: 50, windowSeconds: 60 },
    });
    const sharedIp = "198.51.100.10";
    const first = await loginAccount(
      ipDeps,
      { username, password: "wrong-password-123", turnstileToken: "tok" },
      { ip: sharedIp },
    );
    expect(first).toMatchObject({ ok: false, status: 401 });
    const second = await loginAccount(
      ipDeps,
      { username, password: "wrong-password-123", turnstileToken: "tok" },
      { ip: sharedIp },
    );
    expect(second).toMatchObject({ ok: false, status: 401 });
    const blocked = await loginAccount(
      ipDeps,
      { username, password: "long-enough-passphrase", turnstileToken: "tok" },
      { ip: sharedIp },
    );
    expect(blocked).toMatchObject({
      ok: false,
      status: 429,
      code: "RATE_LIMITED",
      retryAfterSeconds: 60,
    });

    // Reset the fixed window by advancing time.
    currentNow = new Date(baseTime.getTime() + 61_000);

    const userDeps = makeDeps({
      limiter: new MemoryRateLimiter(() => currentNow.getTime()),
      limits: { ipLimit: 50, usernameLimit: 2, windowSeconds: 60 },
    });
    for (const offset of [1, 2]) {
      const attempt = await loginAccount(
        userDeps,
        { username: username.toUpperCase(), password: "wrong-password-123", turnstileToken: "tok" },
        { ip: `198.51.100.${offset}` },
      );
      expect(attempt).toMatchObject({ ok: false, status: 401 });
    }
    const userBlocked = await loginAccount(
      userDeps,
      { username, password: "long-enough-passphrase", turnstileToken: "tok" },
      { ip: "198.51.100.3" },
    );
    expect(userBlocked).toMatchObject({ ok: false, status: 429, code: "RATE_LIMITED" });
  });

  it("slides session expiry on activity and enforces the 90-day absolute cap", async () => {
    const deps = makeDeps();
    const registered = await registerAccount(deps, registration(nextUsername()), { ip: ip() });
    expect(registered.ok).toBe(true);
    if (!registered.ok) return;
    const token = registered.session.token;
    const t0 = baseTime.getTime();
    const day = 24 * 60 * 60 * 1000;

    const at10 = await resolveSession(pool, token, new Date(t0 + 10 * day));
    expect(at10?.sessionExpiresAt.getTime()).toBe(t0 + 40 * day);

    const at39 = await resolveSession(pool, token, new Date(t0 + 39 * day));
    expect(at39?.sessionExpiresAt.getTime()).toBe(t0 + 69 * day);

    const at68 = await resolveSession(pool, token, new Date(t0 + 68 * day));
    expect(at68?.sessionExpiresAt.getTime()).toBe(t0 + 90 * day);

    const at89 = await resolveSession(pool, token, new Date(t0 + 89 * day));
    expect(at89?.sessionExpiresAt.getTime()).toBe(t0 + 90 * day);

    expect(await resolveSession(pool, token, new Date(t0 + 90 * day))).toBeNull();
  });
});
