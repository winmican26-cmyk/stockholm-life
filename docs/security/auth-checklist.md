# Auth Security Checklist — OWASP ASVS L1 subset (M1)

Scope: anonymous-first account registration, login, sessions, logout, rate limits and protected pages in `apps/web`. Reviewed on 2026-12-16 against the M1 implementation; evidence is in code/tests and `docs/m1-evidence.md`.

| # | Control (ASVS L1 area) | Requirement | Implementation | Status |
|---|-------------------------|-------------|----------------|--------|
| 1 | V2.1 Password security | Passwords ≥ 12 chars (or ≥ 8 with controls); allow long passwords; no composition rules | Minimum 10 chars, maximum 128, no forced character classes; rejects passwords containing the username and common/breached passwords (`packages/shared/src/auth.ts`). | Pass (documented deviation: 10 chars) |
| 2 | V2.4 Password storage | Salted, slow adaptive hash | Argon2id via Node `crypto.argon2` (m=19456 KiB, t=2, p=1, 16-byte random salt, 32-byte tag, base64url encoded); constant-time verify; never logged or returned (`apps/web/src/server/password.ts`). | Pass |
| 3 | V2.5 Password recovery | No insecure recovery | No email-based reset in M1; optional email collected only for future recovery. Support-ticket recovery planned M7. | N/A (documented) |
| 4 | V2.7 / V3.3 Brute-force | Rate limit auth endpoints; generic errors | Redis fixed-window limiter per IP and per username with in-process fallback; 429 + `Retry-After`; invalid login always returns `INVALID_CREDENTIALS`; dummy Argon2 verify for unknown usernames reduces timing enumeration (`auth-service.ts`, `rate-limit*.ts`). | Pass |
| 5 | V2.10 Bot protection | Anti-automation | Cloudflare Turnstile on register + login; server-side `siteverify`; fails closed in production when secret missing; the published test secret is rejected in production builds unless `TURNSTILE_ALLOW_TEST_SECRET=true` is explicitly set (staging only) (`turnstile.ts`). | Pass |
| 6 | V3.1 Session tokens | High-entropy, unpredictable | 32 random bytes (base64url, 256 bits) via `crypto.randomBytes`; stored only as SHA-256 hex (`sessions.token_hash`, unique index); returned only in cookie. | Pass |
| 7 | V3.2 Session fixation | Rotate on login | Login revokes the presented session token (if any) and issues a new token; tests verify the old token is rejected after login. | Pass |
| 8 | V3.3 Session expiry | Idle + absolute timeout | Initial expiry 30 days; each authenticated request slides to `min(created_at + 90 days, now + 30 days)`; expired/revoked sessions rejected; verified by integration test across 10/39/68/89/90-day boundaries. | Pass |
| 9 | V3.4 Cookie attributes | HttpOnly, Secure, SameSite, Path, Max-Age | `sl_session`: `Path=/`, `HttpOnly`, `SameSite=Lax`, `Secure` when `NODE_ENV=production`, `Max-Age` = remaining session lifetime; cleared with `Max-Age=0` on logout. | Pass |
| 10 | V3.5 Logout | Invalidate server-side | `POST /api/auth/logout` revokes current session; `POST /api/auth/logout-all` revokes all active sessions for the account; both audited. | Pass |
| 11 | V3.7 Session metadata | Privacy of stored metadata | Client IP stored only as HMAC-SHA-256 with `IP_HASH_PEPPER` (required ≥16 chars in production); raw IP not stored; user agent truncated to 512 chars. | Pass |
| 12 | V4 Access control | Server-side protection | `/account` and `/onboarding/character` are server components guarded by `requirePageSession` (redirect to `/login`); `/api/me` requires valid session cookie; no client-trust decisions. | Pass |
| 13 | V5 Input validation | Validate untrusted input; bounded bodies | Zod 4 schemas for register/login with normalization (trim, lowercase username/email, empty email → absent); 16 KB JSON body cap in `readJson`; generic malformed-JSON error. | Pass |
| 14 | V7.1 CSRF | Same-origin check on mutations | `isSameOrigin` requires an `Origin` header whose host matches the request host, `x-forwarded-host` or `APP_ORIGIN`; all POST auth routes reject missing/foreign origins (403 `CSRF_ORIGIN`); SameSite=Lax cookie as defence in depth. | Pass |
| 15 | V7.2 Output encoding | No XSS via account fields | UI is React server/client components (auto-escaped); usernames restricted to `[A-Za-z0-9_]`; no `dangerouslySetInnerHTML`. | Pass |
| 16 | V7.4 Error handling | No secret leakage | API error envelopes expose only stable code, message and optional field; unexpected errors log server-side and return generic 503; session tokens and password hashes never appear in responses or analytics. | Pass |
| 17 | V8 Data protection | No sensitive data in logs/analytics | Funnel events carry only `surface`, `locale`, `has_email`; audit log stores username/locale/hasEmail for registration, not password; cookies not logged. | Pass |
| 18 | V9 Communications | TLS in transit | `Secure` cookie flag in production; managed Postgres/Redis require TLS (`sslmode=require`); Fly terminates TLS. | Prod-config dependent (documented) |
| 19 | V11 Business logic | Abuse controls on registration | Username reserved list + profanity filter (incl. leetspeak, Swedish/English terms updateable), duplicate username handling (citext unique, 409), no account enumeration on login. | Pass (note: register necessarily discloses taken usernames) |
| 20 | V13 API/Config | Fail closed; safe defaults | Production requires `TURNSTILE_SECRET_KEY` (else 403), `IP_HASH_PEPPER` (else 503), `DATABASE_URL` (else 503); no default credentials in code; `.env.example` has placeholders only; secrets excluded via `.gitignore`/`.dockerignore`. | Pass |
| 21 | Auditability | Security-relevant events recorded | `audit_log` rows for `account.registered`, `account.login`, `account.logout`, `account.logout_all` with actor, entity id and timestamp; registration audit is in the same DB transaction as account + session creation. | Pass |
| 22 | V2.2/2.3 Email handling | Optional email validated and normalized | Optional email trimmed/lowercased, validated with Zod `z.email()`, max 254 chars, stored as citext; blank string becomes NULL; no verification email in M1 (website displays "None" / actual value). | Pass (verification deferred) |

## Residual risks / follow-ups

- Password minimum is 10 rather than ASVS L1's 12; compensated by breached/common-password checks and username-inclusion check. Revisit at M6/M7 with NIST-aligned length (12–15) after UAT.
- Turnstile test secret is accepted in production builds only when `TURNSTILE_ALLOW_TEST_SECRET=true` is explicitly set (staging/smoke). Production secrets must use real keys and leave the flag unset; provision checklist in `docs/runbooks/provisioning.md` §4–§5.
- No password reset flow in M1; optional email exists only for future recovery. Support-ticket flow arrives M7 (matches Lagos Life/Vatar's login support ticket observation).
- Email verification is not implemented in M1; if email is used for account recovery later, verification must be added before recovery ships.
- Rate limiting relies on Redis in multi-instance deployments; increments run as one atomic Lua `EVAL` (create window + TTL + defensive TTL repair), and the in-process fallback is single-instance only and logs a warning. Fly web should run with `REDIS_URL` set.
- Frontend HTML lacks a Content-Security-Policy header beyond baseline security headers; plan CSP (including `challenges.cloudflare.com`) in M6 hardening.
- Staging Playwright mobile-viewport account E2E remains to be executed once Fly/DNS provisioning is unblocked.
