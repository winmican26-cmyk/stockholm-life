# M1 Evidence Record — Anonymous account and onboarding shell

Date: 2026-12-16 (Europe/Stockholm). Environment: Windows, Node v24.14.0, pnpm 11.22.0, PostgreSQL 16 binaries (temporary local cluster on `127.0.0.1:55433`, `--wal-segsize=1`, trust auth, removed after validation). No production credentials were used or invented.

## 1. Delivered in M1

| Area | Files / endpoints |
|------|-------------------|
| Validation + policy | `packages/shared/src/auth.ts` — Zod `registerSchema`/`loginSchema`, username normalization (`^[A-Za-z0-9_]{3,20}$`, lowercased), optional email (trimmed, lowercased, blank → absent, Zod `z.email()`), reserved usernames, profanity filter (incl. leetspeak + Swedish/English terms), password policy (10–128 chars, not containing username, bundled breached-password list), policy version constant. |
| Database | `packages/db/src/schema/index.ts` + `migrations/0001_complete_trauma.sql` — `accounts` (citext username unique, optional citext email, Argon2id hash, `age_gate_passed_at`, `policy_version`, status/onboarding_step/locale check constraints, no DOB/real name), `sessions` (SHA-256 token hash unique, expiry, revoked_at, ip_hash, user_agent, last_seen_at), `audit_log` (actor FK set null, action, entity, before/after JSONB). Migration starts with `CREATE EXTENSION IF NOT EXISTS citext;` (trusted extension, owner `sl_migrator`). |
| Password + sessions | `apps/web/src/server/password.ts` (Argon2id via `node:crypto.argon2`, m=19456 KiB, t=2, p=1, 16-byte salt, 32-byte tag; constant-time verify; optional HIBP k-anonymity range check). `apps/web/src/server/session.ts` (random 256-bit tokens, SHA-256 storage, `sl_session` cookie `Path=/; HttpOnly; SameSite=Lax; Secure` in prod, 30-day sliding + 90-day absolute cap, rotation on login, revoke/revoke-all, HMAC-SHA-256 IP hashing with pepper). |
| Rate limits | `apps/web/src/server/rate-limit.ts` + `rate-limit-factory.ts` — fixed-window limits per IP (10/min) and per username (5/min) for register and login, `Retry-After` on 429, atomic Redis Lua `EVAL` (INCR + TTL + missing-TTL repair) when `REDIS_URL` is set, in-process fallback (warned) when Redis is unavailable. |
| Turnstile | `apps/web/src/server/turnstile.ts` + `apps/web/src/app/turnstile-widget.tsx` — server `siteverify`; test secret accepted without network; production fails closed without a secret; implicit widget rendered only when `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is set. |
| API routes | `POST /api/auth/register` (201 + session cookie, emits `signup_started`, `age_gate_passed`, `account_created`), `POST /api/auth/login` (rotates session, generic errors, dummy Argon2 verify for unknown users), `POST /api/auth/logout`, `POST /api/auth/logout-all`, `GET /api/me` (sliding cookie refresh, `no-store`). All mutations require a same-origin `Origin` header (403 `CSRF_ORIGIN` otherwise) and a ≤16 KB JSON body. |
| Auth service | `apps/web/src/server/auth-service.ts` — registration runs account insert + session insert + `account.registered` audit in one transaction (rollback on failure; unique violation → 409 `USERNAME_TAKEN`); login revokes presented session, updates `last_login_at`, audits; logout/logout-all audit. |
| Pages / UI | Landing v1 updated with CTA → `/onboarding`, sign-in link, legal links, SSR `landing_viewed` event. `/onboarding` age gate → account form (client, resume redirect when signed in). `/login`, `/account` (protected), `/onboarding/character` (protected M1 resume shell), `/legal/terms|privacy|cookies` (localized draft placeholders), `logout-button.tsx`. Bilingual EN/SV strings in `src/messages/{en,sv}.ts`. |
| Guards | `apps/web/src/server/guards.ts` — server-side `getPageSession`/`requirePageSession` redirect `/login`, `onboardingRouteForStep` resume logic. |
| Docs | `docs/security/auth-checklist.md` (OWASP ASVS L1 subset, 22 controls + residual risks), `docs/analytics.md` implementation note, `docs/05-reference-lagos-life.md` M1 consultation log + checked parity item, `docs/runbooks/provisioning.md` new secrets, `.env.example`. |

## 2. Deterministic validation

| Check | Command | Result |
|-------|---------|--------|
| Format/lint | `pnpm lint` (`biome check .`) | `Checked 101 files in 84ms. No fixes applied.` exit 0 |
| Architecture guard | `pnpm check:rules` | `check-rules: OK (no ambient Date.now/Math.random in apps/*)` exit 0 |
| Typecheck | `pnpm typecheck` | Done for `packages/ui`, `game-core`, `shared`, `db`, `apps/realtime`, `worker`, `web`; exit 0 |
| Tests (with Postgres) | `pnpm test` with `DATABASE_URL`/`MIGRATOR_DATABASE_URL` against temp cluster | `game-core` 13/13; `shared` 10/10; `db` 3/3 (role privileges); `worker` 1/1; `realtime` 1/1; `web` 25/25 across 6 files (20 unit + 5 integration incl. 4 Postgres tests). Exit 0. |
| Production build | `NODE_ENV=production APP_VERSION=m1-smoke pnpm --filter @stockholmlife/web build` | Compiled + TypeScript + 11 static pages OK. Routes include `/`, `/onboarding`, `/onboarding/character`, `/login`, `/account`, `/legal/[doc]`, `/api/auth/{register,login,logout,logout-all}`, `/api/me`, plus M0 health/PWA routes. Exit 0. |

### Automated test coverage added

- `packages/shared/src/auth.test.ts` (6): username normalization/rejections, blank/valid email, 18+ literal requirement, login parsing, reserved names + profanity + leetspeak, password length/username inclusion/breached checks.
- `apps/web/src/server/password.test.ts` (2): unique salted Argon2id hashes, verify roundtrip, malformed-hash rejection.
- `apps/web/src/server/session.test.ts` (6): token entropy/hash, cookie attributes + `Secure` toggle + `Max-Age`, clearing cookie, cookie parsing tolerance, IP pepper hashing, 90-day cap constant.
- `apps/web/src/server/rate-limit.test.ts` (3): fixed window block/reset with `Retry-After`, IP+username checks (case-insensitive username), Redis limiter + fallback on Redis failure.
- `apps/web/src/server/http.test.ts` (7): CSRF Origin accept/reject/forwarded host, IP extraction, JSON envelopes, Turnstile bypass rules/test secret/siteverify + fail-closed.
- `apps/web/src/server/auth-service.integration.test.ts` (5, 4 run only with `DATABASE_URL`): register without email + hashed session + audit; duplicate username case-insensitive 409; wrong/unknown login generic 401; rotation revokes old token; idempotent logout and logout-all; age gate/reserved/profanity/malformed/breached/contains-username/bad-email/Turnstile failures; email normalization + locale; IP and username rate limits with 60s window; sliding expiry at 10/39/68/89/90 days.
- `apps/web/src/lib/onboarding.test.ts` (2): maps `age_gate`/`account` sessions to `/account` (no public onboarding redirect loop) and later steps to `/onboarding/character`.

## 3. Database pipeline (temp Postgres 16, port 55433)

| Step | Observed |
|------|----------|
| `pnpm db:bootstrap` | Created roles `sl_migrator`/`sl_app`, database `stockholm_life` owned by `sl_migrator`, DML-only privileges + default privileges for future tables. Exit 0. |
| `pnpm db:migrate` (first) | Applied `0000_lively_vermin.sql` and `0001_complete_trauma.sql` (including `CREATE EXTENSION IF NOT EXISTS citext`) as `sl_migrator`. Exit 0. |
| `pnpm db:migrate` (rerun) | `Database migrations applied successfully.` no pending migrations, exit 0 (idempotent). |
| DB role integration tests | `sl_app` can use new tables (registration/login integration tests pass as `sl_app`); `sl_app` denied DDL on `job_runs` (42501) still passes. |

## 4. Production-build HTTP smoke (34/34 checks)

Started `pnpm --filter @stockholmlife/web start` with `NODE_ENV=production`, `APP_VERSION=m1-smoke`, `DATABASE_URL` (`sl_app`), `TURNSTILE_SECRET_KEY` set to Cloudflare's published test secret plus `TURNSTILE_ALLOW_TEST_SECRET=true` (explicit staging/smoke opt-in; production rejects the test secret by default), `IP_HASH_PEPPER`, `APP_ORIGIN=http://127.0.0.1:3000`; ran a Node fetch script (kept outside the repo in the temp directory).

Verified:
- Public pages: landing SV (`Skapa ditt konto`, `/onboarding`, legal links) and EN (`Create your account`, `/login`), `/onboarding` age gate, `/login`, `/legal/terms` draft, `/legal/nope` 404.
- Protected pages: `/account` and `/onboarding/character` redirect (307) to `/login` without a session.
- CSRF: register rejects missing `Origin` and foreign `Origin` with 403 `CSRF_ORIGIN`.
- Validation: age gate false → 400 `VALIDATION_ERROR` field `ageGateAccepted`; breached password → 422 `PASSWORD_BREACHED`.
- Registration: 201 without email, username lowercased, `email: null`, `onboardingStep: "character"`, response contains no password/secret; duplicate username (uppercase) → 409 `USERNAME_TAKEN`.
- Cookie: `sl_session=…; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000; Secure`.
- Session: `/api/me` 401 without cookie, 200 with cookie + `cache-control: no-store`; `/account` renders username; `/onboarding` with session redirects to `/onboarding/character`.
- Login: wrong password and unknown username both 401 `INVALID_CREDENTIALS` with identical message; correct login 200 and issues a new token; old token rejected (401); new token accepted; login with cookie rotates (old revoked).
- Logout: 200 with `Max-Age=0` clear cookie; token rejected afterwards. Logout-all: 200 `revokedSessions: 2`; both sessions rejected.
- PWA intact: `/manifest.webmanifest` 200; `/sw.js` 200 with `const VERSION = "m1-smoke"`.
- Analytics log lines observed in server stdout: `landing_viewed` (sv and en), `signup_started`, `age_gate_passed`, `account_created` with `has_email: false`; no username/email/IP in payloads.
- Server stderr only showed the expected warning: `[rate-limit] REDIS_URL not set; using in-process rate limiter (single instance only)`.

## 5. PWA / mobile notes for new screens

- All new pages use mobile-first Tailwind classes (`px-5`, `max-w-md`/`max-w-xl`, full-width buttons, `text-base` inputs on 375 px viewports, checkbox rows with `min-h` touch targets); the PWA shell, offline fallback and viewport safe-area rules are unchanged.
- Not yet verified: real-device/375 px browser screenshot pass and the staging Playwright account E2E (blocked on Fly/DNS provisioning). Manual mobile visual check is listed as a follow-up.

## 6. Pending / blocked (not M1 code blockers)

| Item | Status | Reason |
|------|--------|--------|
| GitHub Actions CI run | **Passed** | Run `49679769420` on `winmican26-cmyk/stockholm-life` `main` (`55bc0b9`): all steps green in 41s — install, bootstrap (incl. citext precreate), migrate as `sl_migrator`, lint/check-rules/typecheck/tests with Postgres 16 service (incl. web auth integration tests), build. URL: https://github.com/winmican26-cmyk/stockholm-life/actions/runs/49679769420 |
| Staging Playwright test (create email-less account, log back in, mobile viewport) | **Blocked** | No Fly auth token / DNS yet. Local production-build HTTP smoke covers the same flows without a browser. |
| Fly secrets for M1 (`IP_HASH_PEPPER`, Turnstile real keys, `REDIS_URL`, `APP_ORIGIN`, `HIBP_ENABLED`) | **Blocked** | Same provisioning blocker; runbook updated. |
| Real Turnstile widget rendering with a site key | **Not exercised** | Server verification path unit-tested with siteverify mock + test secret; browser widget requires a site key/network. |
| Email verification / recovery | **Deferred** | Email is optional and only stored unverified for future recovery; no reset flow in M1 (matches plan + ASVS note). |
| Manual 375 px visual pass on new screens | **Pending** | Needs a browser session; layout classes reviewed only. |
| Legal entity details (ADR-012/Q1) | **Open** | Legal pages are localized drafts with placeholders; hard blocker at M7. |

## 7. Temp cluster cleanup

The temporary PostgreSQL cluster at `C:\Users\mican\AppData\Local\Temp\opencode\sl-pgtest` was stopped with `pg_ctl stop` and deleted after validation; no system PostgreSQL service (port 5432) was modified.

## 8. Independent review and fixes

An independent read-only security reviewer inspected the M1 working tree and returned **REQUEST-CHANGES** with no blockers, one major, three minor and three nit findings. All were addressed before commit:

| Finding | Severity | Fix |
|---------|----------|-----|
| Redis fixed-window limiter did `INCR` then `EXPIRE` non-atomically; a lost `EXPIRE` could leave a bucket without TTL and rate-limit it forever | Major | Replaced with a single atomic Lua `EVAL` (`FIXED_WINDOW_SCRIPT`) that increments, sets the TTL on first hit and re-arms a missing TTL (`TTL < 0`); unit test covers `EVAL` args, missing-TTL repair and malformed-response fallback. |
| Latent onboarding redirect loop for DB states `age_gate`/`account` | Minor | Shared pure `onboardingPathForStep` maps those steps to `/account`; `/onboarding` renders a terminal "account ready" card for such sessions instead of self-redirecting; `/account` resume link points to `/onboarding` for those steps; guard tests added. |
| `citext` extension creation relied on migrator privileges | Minor | `pnpm db:bootstrap` now precreates `CREATE EXTENSION IF NOT EXISTS citext` as admin before migration; managed-Postgres requirement documented in provisioning runbook. |
| Post-auth client redirects were hardcoded to `/onboarding/character` | Minor | Register and login forms now redirect via `onboardingPathForStep(account.onboardingStep)` from the API response. |
| Logout read session then revoked in two queries (TOCTOU) | Nit | `logoutSession` now uses one `UPDATE ... WHERE revoked_at IS NULL RETURNING account_id` for atomic revoke + audit decision; second call verified as a no-op. |
| Cloudflare test secret could be used in a production build | Nit | Production builds reject the test secret unless `TURNSTILE_ALLOW_TEST_SECRET=true` is explicitly set (documented staging/smoke only); unit tests cover rejected/allowed cases; `.env.example` + runbook updated. |
| Logout routes built full auth deps (Turnstile/pepper) they don't use | Nit | `logoutSession(pool, token, now)` / `logoutAllSessions(pool, account, now)` called directly with pool + `new Date()`; routes no longer call `buildAuthDeps`. |

Post-fix re-validation: `pnpm lint`, `pnpm check:rules`, `pnpm typecheck`, full `pnpm test` with Postgres, `NODE_ENV=production pnpm --filter @stockholmlife/web build`, and the 34/34 production-build HTTP smoke (with `TURNSTILE_ALLOW_TEST_SECRET=true`) all repeated green. Running the same smoke without the opt-in scored 21/34, confirming production rejects the Cloudflare test secret by default. The independent reviewer re-checked every finding and returned **ACCEPT** with no remaining code/security issues (one stale doc wording fixed).
