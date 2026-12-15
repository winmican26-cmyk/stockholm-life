# 02 — Technical Foundation

> Status: Proposed baseline (confirm in [04-decisions-and-open-questions.md](04-decisions-and-open-questions.md)). Scope: everything needed to reach and safely run the first-anonymous-player milestone.

---

## 1. Goals and constraints

| Goal | Consequence |
|------|-------------|
| Server-authoritative world | All economic, time, need, shift, rent, and presence decisions run on the server. Client sends intent only. |
| Small team can build and operate it | Boring, well-documented stack; modular monolith + one realtime process; managed services in the EU; no microservice sprawl. |
| Solo-viable gameplay | No feature may require another player online to function. |
| EU data residency and GDPR | EU hosting, EU observability/analytics, data minimization, export/delete from day one. |
| Cheap before traction | Target < €100/month infrastructure until the first players arrive. |
| Deterministic testability | Domain logic is pure functions with injected `Clock` and `Random`; rent and needs can be time-tested without waiting a week. |
| Safe to grow into phases 2–4 | World instance ID and location-scoped rooms from day one; no second city yet. |

---

## 2. Architecture at a glance

```
                    ┌──────────────────────────────────────────┐
  Phone / Desktop   │  Browser (PWA)                           │
  ────────────────► │  Next.js App Router + React              │
                    │  Server Components (reads) / Route       │
                    │  Handlers (commands) · TanStack Query    │
                    │  Service worker · Manifest               │
                    └───────────────┬──────────────┬───────────┘
                                    │ HTTPS/JSON   │ WSS (Socket.IO)
                                    ▼              ▼
                    ┌───────────────────────┐  ┌──────────────────────────┐
                    │ apps/web              │  │ apps/realtime            │
                    │ Fly.io arn (Stockholm)│  │ Fly.io arn               │
                    │ - landing/onboarding  │  │ - presence rooms         │
                    │ - REST API commands   │  │ - location chat          │
                    │ - admin console       │  │ - notifications          │
                    └───────┬───────┬───────┘  └────────────┬─────────────┘
                            │       │  shared packages      │
                            │       ▼                       ▼
                    ┌───────▼──────────────────────────────────────────────┐
                    │ packages/game-core  (pure domain: needs, economy,     │
                    │ shifts, rent, travel, RNG, clock interfaces)          │
                    │ packages/db (Drizzle schema, migrations, repositories)│
                    └───────┬───────────────────────────┬──────────────────┘
                            ▼                           ▼
                    ┌──────────────────┐        ┌──────────────────┐
                    │ PostgreSQL 16    │        │ Redis 7          │
                    │ managed, EU      │        │ rate limits,     │
                    │ (source of truth)│        │ socket adapter   │
                    └────────┬─────────┘        └──────────────────┘
                             │
                    ┌────────▼─────────┐
                    │ apps/worker      │  rent invoice scheduler, needs/reliability
                    │ Fly.io arn       │  jobs, cleanup, anomaly checks (cron)
                    └──────────────────┘
```

Everything in the diagram can initially run as **three processes** (`web`, `realtime`, `worker`) from one repository with one CI pipeline. `worker` can be a cron-scheduled machine or an in-process scheduled job guarded by a Postgres advisory lock — whichever is simpler to operate.

---

## 3. Stack decisions

| Layer | Choice | Why | Alternative considered |
|-------|--------|-----|------------------------|
| Language | TypeScript (strict) everywhere | Shared domain types across web, realtime, worker, tests | Go backend (more ops overhead for a small team) |
| Web app | Next.js (App Router) + React + Tailwind + accessible component primitives | SSR landing for speed/SEO, mature PWA support, fast UI iteration | Vite SPA (worse landing SEO, no server rendering) |
| API style | REST Route Handlers validated with Zod; typed client generated from schemas | Simple, debuggable, testable; no extra RPC layer | tRPC (fine, but REST is easier for admin tools and future clients) |
| Realtime | Socket.IO (WebSocket with fallback), Redis adapter, cookie-authenticated | Rooms per location, reconnection built in, fallback on restrictive networks | Raw ws (more code), managed service (vendor lock-in, cost) |
| Database | PostgreSQL 16, Drizzle ORM + SQL migrations | Relational integrity for ledger/leases, strong constraints, easy reporting | Prisma (fine; Drizzle chosen for SQL transparency) |
| Cache/rate limit | Redis 7 (EU region) | Socket.IO adapter, token-bucket rate limits, idempotency cache | Postgres-only (simpler but slower under socket load) |
| Auth | First-party email-less sessions: Argon2id password hash, opaque session cookie, server-side session table | Anonymous-first requirement; no vendor dependency; full control | Clerk/Auth0 (cost, mandatory email/phone), Lucia-style library (acceptable if maintained) |
| Worker/cron | Node worker on Fly.io machine, Postgres advisory locks + `job_runs` table for idempotency | One codebase; explicit, restart-safe jobs | Fly scheduled machines / external cron |
| Hosting | Fly.io region `arn` (Stockholm) for web/realtime/worker | Lowest latency to target users, EU, simple deploys, cheap machines | Vercel (EU regions; fine but pricier at scale), Hetzner VPS (more ops) |
| Managed Postgres | EU region (Stockholm or Frankfurt) | Managed backups, PITR, EU residency | Fly Postgres (backup responsibility on us) |
| Object storage | Cloudflare R2 (EU jurisdiction setting) | Cheap original art/audio, no egress fees | S3 Stockholm |
| Email (optional) | Resend or Postmark via EU-compatible setup; sender domain e.g. `no-reply@stockholmlife.app` | Recovery email only in MVP | None (but recovery warning required) |
| Bot protection | Cloudflare Turnstile (also Cloudflare in front of the domain for DNS/WAF) | Free, privacy-friendly, low friction | hCaptcha |
| Error tracking | Sentry (EU data region) | Stack traces, release tagging, alerting | GlitchTip self-hosted |
| Analytics | Plausible (EU-hosted or self-hosted) — cookieless, no banner required for basic stats; custom funnel events | GDPR-simple, low cost, enough for funnel | PostHog EU (richer but heavier and cookie/consent implications) |
| Uptime & logs | Better Stack / Grafana Cloud free tier + structured `pino` logs | Alerts on health checks and error spikes | Fly logs alone (short retention) |
| Tests | Vitest (unit/integration, Testcontainers for Postgres/Redis), Playwright (E2E), k6 (load) | Deterministic, fast enough for CI | — |
| CI/CD | GitHub Actions: lint → typecheck → unit/integration → build → E2E (ephemeral env or docker-compose) → deploy staging → manual promote production | One pipeline, one source of truth | — |

**Monorepo layout**

```
stockholmlife/
  apps/
    web/          # Next.js PWA: landing, onboarding, phone UI, admin (manifest + sw.js + offline shell)
    realtime/     # Socket.IO server: presence, location chat, notifications
    worker/       # Scheduled jobs: rent invoices, grace/eviction, cleanups
  packages/
    game-core/    # Pure domain: needs, economy, shifts, rent, travel, RNG/clock
    db/           # Drizzle schema, migrations, repositories, seed catalogs
    ui/           # Design tokens, phone shell, shared components
    shared/       # Zod contracts, constants, i18n key types, shared health server
  content/
    catalog/      # MVP seed CSVs (locations, edges, housing, jobs, traits, dreams, config)
  scripts/        # check-rules.mjs architecture guard
  docs/           # These documents + ADRs + runbooks + legal drafts + wireframes
  infra/          # Docker compose, Dockerfile, Fly configs
  .github/        # CI workflow
```

Shared tooling (tsconfig base, Biome, workspace yaml) lives at the repository root instead of a separate `packages/config`; UI design tokens live in `packages/ui`.

---

## 4. Domain engine (`packages/game-core`)

The domain package contains **no I/O**. Every function is deterministic given inputs, `Clock`, and `RandomSource`.

```ts
interface Clock { now(): Date; timeZone: string }
interface RandomSource { nextInt(maxExclusive: number): number } // crypto-backed in prod, seeded in tests
```

Core pure modules:

- `needs.ts` — `applyDrain(state, now, modifiers)`, offline floor, thresholds, sickness trigger, restore actions.
- `economy.ts` — ledger transaction builders (`buildTransaction(kind, legs)`), balance invariants, shift pay with modifiers and loan garnishment.
- `housing.ts` — rent schedule computation (`firstRentDue`, `nextRentDue`), late fee, delinquency, eviction transitions.
- `jobs.ts` — eligibility, rank/promotion, roster rules, one-shift-per-day invariant, shift outcome calculation.
- `travel.ts` — route validation, fare, arrival timing.
- `birth.ts` — weighted lottery (`25/75` from config), starting package application.
- `time.ts` — Europe/Stockholm helpers (DST-safe via `Temporal`/Luxon or `date-fns-tz`).

Every module is unit-tested with fake clocks. **No file in `apps/*` may call `Date.now()` or `Math.random()` directly** — enforced by lint rule.

---

## 5. Time, scheduling, and idempotency

### 5.1 Time handling

- All DB timestamps are `timestamptz` in UTC; the UI renders `Europe/Stockholm`.
- "Game day" = local calendar day in `Europe/Stockholm` (handles CET/CEST automatically).
- Needs are materialized lazily: a row stores values + `updated_at`; on any read or mutation the server computes drain from `updated_at` to `now`, clamping at the offline floor when the player has no active session. Mutations run inside a transaction with `SELECT ... FOR UPDATE` on the needs row.
- Staging/tests can set `TIME_SCALE` (e.g., 60× for worker/scheduler testing). The scale is applied inside the injected `Clock` only and is **disabled in production**.

### 5.2 Scheduler and jobs (`apps/worker`)

The worker runs every minute; each job takes a Postgres advisory lock and records a run in `job_runs(job_name, run_key UNIQUE)` so retries are safe.

| Job | Schedule | Behaviour |
|-----|----------|-----------|
| `rent_invoices` | every 10 min | For each active lease, if next due date is within 72h and no invoice exists, create it; advance `next_rent_due_at`. |
| `rent_reminders` | every 10 min | Emit in-app notifications at T−48h and T−2h if invoice unpaid. |
| `rent_delinquency` | every 5 min | At due + 48h mark overdue, add 300 SEK late fee (once), set lease `delinquent`. At due + 72h: evict — end lease, move character to Tier 0, set `eviction_flag_until`, notify. |
| `needs_sickness` | every 5 min | Mark characters sick whose critical need has been at 0 for ≥ 2h (computed from materialized needs), notify. |
| `roster_lock` | 20:00 daily | Lock next day's rosters; generate shift records for rostered days; mark missed shifts after the day ends. |
| `session_cleanup` | hourly | Revoke expired sessions; delete incomplete onboarding accounts older than 30 days; purge expired idempotency keys. |
| `chat_retention` | daily | Delete chat messages older than 30 days (or soft-delete per policy). |
| `ledger_invariants` | daily | Assert ledger invariants; page on-call via Sentry/metric if any fails. |

All jobs are idempotent by primary key/unique constraint, never by "hope the cron runs once".

### 5.3 Idempotency of player actions

Every mutating POST accepts an `Idempotency-Key` header (client generates UUID per user intent). The server stores `(account_id, key, endpoint, response_hash)` for 24h in Redis with a DB fallback table for financial commands. A replay returns the original response; a different body with the same key is rejected (409).

---

## 6. Data model

Core tables (columns abbreviated; all have `id uuid PK`, `created_at`, `updated_at` unless obvious).

**Identity & onboarding**

| Table | Key columns / constraints |
|-------|---------------------------|
| `accounts` | `username` (citext unique), `password_hash`, `email` nullable, `email_verified_at`, `age_gate_passed_at` not null, `policy_version`, `status` (`active`/`suspended`/`deleted`), `last_login_at` |
| `sessions` | `account_id FK`, `token_hash` unique, `expires_at`, `revoked_at`, `ip_hash`, `user_agent`, `last_seen_at` |
| `characters` | `account_id` unique FK, `display_name`, `appearance jsonb`, `dream_id`, `birth_tier` (`privileged`/`hustle`), `birth_rolled_at` unique-once flag, `onboarding_step`, `world_entered_at`, `home_lease_id` nullable |
| `character_traits` | `(character_id, trait_id)` PK, check count 1–2 (enforced in service + deferred trigger) |
| `character_needs` | `character_id PK`, six values `smallint 0–100`, `updated_at`, `sick_since`, `sick_until`, `last_sleep_day date`, `last_nap_day date`, `last_shower_at` |
| `character_skills` | `(character_id, skill_id)` PK, `xp int`, `level smallint` |
| `character_state` | `character_id PK`, `current_location_id`, `energy` is in needs, `tutorial_step`, `tutorial_completed_at` |
| `invite_codes` | `code` unique, `max_uses`, `uses`, `expires_at`, `active` |

**World catalog (seeded configuration, versioned in code)**

| Table | Key columns |
|-------|-------------|
| `districts` | `slug`, `name_en`, `name_sv`, `tier_rank` |
| `locations` | `slug`, `district_id`, `name_en`, `name_sv`, `kind`, `x`, `y`, `is_workplace`, `active` |
| `travel_edges` | `from_location_id`, `to_location_id`, `mode` (`walk`/`bike`/`sl`/`taxi`), `duration_seconds`, `fare_sek` |
| `housing_tiers` | `slug`, `name_en`, `name_sv`, `district_id`, `location_id`, `weekly_rent_sek`, `move_in_multiplier`, `income_requirement_mult`, `capacity`, `tier_rank`, `start_eligible`, `active` |
| `jobs` | `slug`, `employer_location_id`, `title_en`, `title_sv`, `skill_id`, `base_pay_sek`, `shift_energy_cost`, `ranks jsonb`, `promotion_rules jsonb`, `open_slots`, `active` |
| `skills` | `slug`, `name_en`, `name_sv` |
| `traits` | `slug`, `name_en`, `name_sv`, `effect jsonb` |
| `dreams` | `slug`, `name_en`, `name_sv`, `milestones jsonb` |
| `game_config` | `key`, `value jsonb`, `version` — all calibration numbers with a `config_version` stamped on characters created under it |

**Housing & rent**

| Table | Key columns |
|-------|-------------|
| `leases` | `character_id FK`, `tier_id FK`, `location_id FK`, `weekly_rent_sek` snapshot, `started_at`, `ended_at`, `status` (`active`/`delinquent`/`ended`/`evicted`), `first_rent_due_at`, `next_rent_due_at` |
| `rent_invoices` | `lease_id`, `due_at`, `amount_sek`, `late_fee_sek`, `status` (`pending`/`paid`/`overdue`/`void`), `paid_at`, `ledger_txn_id`, unique `(lease_id, due_at)` |

**Jobs & shifts**

| Table | Key columns |
|-------|-------------|
| `employments` | `character_id`, `job_id`, `rank`, `reliability int 0–100`, `status` (`active`/`quit`/`fired`), `hired_at`, `family_lead_used bool`; unique active employment per character |
| `shift_rosters` | `employment_id`, `work_date`, `status` (`scheduled`/`in_progress`/`completed`/`missed`/`abandoned`), `started_at`, `completed_at`, `pay_sek`, `xp_awarded`; unique `(employment_id, work_date)` and one roster row per character per date |
| `job_applications` | `character_id`, `job_id`, `status`; limit 3 open per character |

**Economy (append-only)**

| Table | Key columns |
|-------|-------------|
| `ledger_accounts` | `owner_type` (`system`/`character`), `owner_id` nullable, `code` (e.g. `player_cash`, `player_loan`, `city_treasury`, `landlord`, `employer`, `shop`, `transport`, `clinic`), `name`; unique `(owner_type, owner_id, code)` |
| `ledger_transactions` | `kind` (`starting_grant`, `move_in`, `rent_payment`, `shift_pay`, `purchase`, `fare`, `loan_repayment`, `late_fee`, `tutorial_reward`), `idempotency_key` unique nullable, `metadata jsonb`, `created_at` |
| `ledger_entries` | `transaction_id`, `account_id`, `amount_ore bigint` (signed), index on `account_id, created_at`; sum per transaction must be 0 |

**Social & safety**

| Table | Key columns |
|-------|-------------|
| `blocks` | `(blocker_character_id, blocked_character_id)` PK |
| `reports` | `reporter_character_id`, `target_character_id`, `message_id` nullable, `reason`, `status` (`open`/`actioned`/`dismissed`), `resolved_by`, `resolved_at` |
| `moderation_actions` | `moderator_account_id`, `target_account_id`, `action` (`mute`/`ban`/`warn`/`unban`), `reason`, `expires_at` |
| `chat_messages` | `room_key` (`location:<slug>` or `dm:<sorted ids>`), `sender_character_id`, `body`, `created_at`, `deleted_at` |
| `notifications` | `account_id`, `kind`, `payload jsonb`, `read_at` |
| `audit_log` | `actor_account_id`, `action`, `entity_type`, `entity_id`, `before jsonb`, `after jsonb`, `created_at` — every admin/mod action and every financial adjustment |
| `job_runs` | `job_name`, `run_key` unique, `started_at`, `finished_at`, `status` |
| `rate_limit_events` (optional DB audit) | for abuse forensics |

**Invariants (enforced in code + tested + nightly job)**

1. Every `ledger_transactions` has ≥ 2 entries summing to 0.
2. Player `player_cash` account balance never < 0. Loan liability is a separate signed account.
3. Sum of all ledger entry amounts across all accounts = 0.
4. At most one active lease per character; at most one active employment per character; at most one shift roster per character per work date.
5. A character cannot complete more than one paid shift per game day.
6. `first_rent_due_at` is at least 7 days after lease `started_at`.
7. Birth package applied exactly once per character (unique constraint on `ledger_transactions(character_id, kind)` via a partial unique index on metadata or dedicated column).

---

## 7. Server-authoritative rules and anti-cheat

**Trust boundary rules**

- Client payloads contain only intent IDs and choices (e.g., `{ "tierId": "tier_1" }`, `{ "mode": "sl" }`). Never amounts, prices, timestamps, outcomes, or balances.
- Server clock decides eligibility windows, cooldowns, daily caps, rent dates, and shift durations. Client clocks are never trusted.
- Server cryptographic RNG (`crypto.randomInt`) decides the birth lottery and any random outcomes; tests inject a seeded RNG.
- Every action checks the character's current location, status (sick, evicted), and prerequisites.
- Hard-coded minimum elapsed times protect against instant-completion scripts: travel cannot complete faster than `duration_seconds − 1`; a shift cannot complete faster than 90 seconds and cannot be started unless the roster row exists for today.
- Server-side cooldowns (Postgres timestamps or Redis counters) for toilet, shower, nap, sleep, eating, applications, chat.

**Economy abuse controls (MVP)**

- No P2P transfers, no top-ups, no referral rewards, no tradable items → the incentive to bot/multi-box is low.
- Bot signups mitigated by Turnstile + IP/ASN rate limits + email-less but password-gated accounts.
- Anomaly checks: impossible income velocity, repeated failed actions, multiple characters from one IP hashed fingerprint → flag in admin console, freeze ledger withdrawals (none in MVP) or suspend.
- All economy mutations audited with idempotency keys; admin adjustments are ledger transactions with a reason, never direct balance edits.
- Admin console is authenticated with separate role, IP allowlist optional, and 100% audited.

---

## 8. API surface (MVP)

All commands are `POST` JSON, Zod-validated, session-cookie authenticated except the public onboarding steps, rate-limited, and idempotent where they change state. Success and error shapes are stable:

```json
{ "ok": true, "data": { ... } }
{ "ok": false, "error": { "code": "USERNAME_TAKEN", "message": "...", "field": "username" } }
```

**Auth & onboarding**

| Method & path | Purpose |
|---------------|---------|
| `POST /api/auth/register` | `{username, password, email?, turnstileToken, ageGateAccepted, locale}` → creates account + session; sets `HttpOnly; Secure; SameSite=Lax` cookie |
| `POST /api/auth/login` | `{username, password, turnstileToken?}` → session (rotate session ID) |
| `POST /api/auth/logout` | Revoke session |
| `GET /api/me` | Account, character summary, onboarding step, feature flags, unread notifications |
| `POST /api/onboarding/character` | Create or update character draft (appearance preset IDs, display name, 1–2 trait IDs, dream ID) |
| `POST /api/onboarding/birth-roll` | One-time server roll; returns tier + starting package |
| `GET /api/housing/offers` | Eligible tiers with rent, move-in, cash after move-in, first rent due date |
| `POST /api/housing/lease` | `{tierId}` — creates lease, invoices, ledger txns, completes onboarding |
| `POST /api/onboarding/complete` | Mark tutorial/enter world; spawns at home |

**World & actions**

| Method & path | Purpose |
|---------------|---------|
| `GET /api/state` | Needs, location, cash/loan, active lease, rent due, active employment, tutorial state |
| `POST /api/actions/home` | `{action: eat_home|eat_delivery|fika|sleep|nap|shower|toilet|relax}` — validates, charges, updates needs |
| `GET /api/map` | Locations, edges, presence counts, player location |
| `POST /api/travel` | `{toLocationId, mode}` — validates edge, charges fare, moves character |
| `GET /api/locations/:slug` | Location detail + nearby players + recent room messages |
| `POST /api/jobs/:slug/apply` | Application (auto-hire if open slot) |
| `POST /api/employments/:id/roster` | Set next week's roster dates (≤5, lock rule) |
| `POST /api/shifts/:id/start` | Starts today's rostered shift (location auto-travel with fare) |
| `POST /api/shifts/:id/complete` | Completes shift; server computes pay/XP/reliability |
| `POST /api/shifts/:id/abandon` | Abandon in-progress shift (50% pay, full energy) |
| `GET /api/bank` | Balance, loan, upcoming invoice, paginated ledger statement |
| `POST /api/rent/:invoiceId/pay` | Pay invoice from cash balance |
| `GET /api/housing` | Lease details, tier info, invoices |
| `GET /api/notifications` · `POST /api/notifications/:id/read` | In-app notifications |
| `GET /api/chat/dm/:characterId` · `POST /api/chat/dm/:characterId` | DM history/send (also via socket) |
| `POST /api/moderation/report` · `POST /api/moderation/block` | Safety controls |
| `POST /api/account/export` · `POST /api/account/delete` | GDPR self-service (async export link, soft-delete with 30-day purge) |
| `GET /api/healthz` · `GET /api/readyz` | Liveness/readiness for Fly checks |

Rate-limit tiers (Redis token bucket, per account and per IP): auth 10/min/IP and 5/min/account; actions 30/min/account; travel 20/min; chat 1 msg/2s and 20/min; reports 10/hour; exports 3/day.

---

## 9. Realtime and chat

- **Transport:** Socket.IO on `wss://<domain>/socket` (path `/socket.io`), credentials sent via same-site cookie; handshake validates the session against the DB and attaches `accountId` and `characterId`.
- **Namespaces/rooms:** single world instance `world:stockholm-1`; socket auto-joins `character:<id>` (personal notifications) and `location:<locationId>` (presence/chat). Switching location leaves/joins rooms.
- **Events (server → client):** `presence:snapshot`, `presence:update`, `chat:message`, `notification:new`, `state:invalidate` (hint to refetch `GET /api/state` after server-side mutations like rent or sickness).
- **Events (client → server):** `chat:send` (validated, rate-limited, filtered; persisted before broadcast), `presence:ping` (heartbeat optional).
- **Presence state:** Redis `SETEX presence:<location>:<character> <connId> 60s` refreshed by heartbeat; counts derived from set cardinality. Stale entries expire. DB `character_state.current_location_id` remains the source of truth for actions (presence is cosmetic).
- **Chat pipeline:** length/encoding check → rate limit → block list (room participants, DM blocks) → profanity/link filters → persist → broadcast to room (DM only to both participants' personal rooms). New accounts (< 24h) have links stripped.
- **Failure modes:** if Redis is unavailable, presence and chat degrade (socket returns `unavailable`, UI shows "Live chat temporarily unavailable") while core gameplay continues via HTTP API. Web app never crashes because realtime is down.
- **Scaling:** horizontal realtime machines with Redis adapter; single world; location-scoped broadcasts keep fan-out tiny at MVP scale; shard by world instance later.

---

## 10. Security baseline

| Area | Controls (MVP) |
|------|----------------|
| Passwords | Argon2id (19 MiB memory, t=2, p=1 or OWASP-equivalent tuned), minimum 10 chars, breached-list check, never logged |
| Sessions | Opaque 256-bit random token stored hashed in DB; cookie `HttpOnly; Secure; SameSite=Lax; Path=/`; sliding 30-day expiry with absolute cap 90 days; rotate on login; revoke all on password/email change; "log out everywhere" |
| CSRF | SameSite=Lax plus Origin/Host check on all mutating requests; JSON-only bodies |
| Authorization | Every resource access scoped by session account; no client-supplied character IDs for self actions; admin role via separate `admin_members` table with RBAC and audit |
| Input validation | Zod schemas on every route/socket handler; max sizes; strict enum/ID catalogs; output encoding by React |
| XSS | No `dangerouslySetInnerHTML` on user content; CSP: `default-src 'self'`, restricted `connect-src` for socket/Sentry/analytics, nonces for scripts |
| Rate limiting & bots | Redis token buckets; Turnstile on register/login bursts; Cloudflare WAF/DDoS in front |
| Account enumeration | Generic login errors; registration username check is debounced and rate-limited (accepted minimal leak for UX) |
| Secrets | Fly secrets / GitHub environment secrets only; no `.env` committed; separate staging/prod credentials; least-privilege DB roles (`app_rw`, `migrator`, `readonly`) |
| Dependencies | Lockfile, `pnpm audit` + Dependabot in CI, pinned base images |
| Headers | HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, frame-ancestors none |
| Logging | Pino structured logs with redaction of cookies, auth headers, passwords, emails; `ip_hash` = HMAC-SHA256(IP, server pepper) for abuse forensics only |
| Backups | Daily automated Postgres backups + PITR if available; quarterly restore drill; backups stored in EU; tested before M7 |
| Admin | Separate routes under `/admin`, role-checked server-side, 100% audited, no direct balance edits |

**Threat model highlights (to be revisited at M7 security review)**

1. Credential stuffing/brute force on username+password accounts → rate limits, Turnstile, breached-password check.
2. Economy exploit via replayed or concurrent requests → transactions + row locks + idempotency keys + server-only pricing.
3. Chat abuse/harassment → text-only, filters, rate limits, block/report, fast admin response, retention limits.
4. IDOR on character/lease/shift endpoints → ownership checks in every repository method, authorization integration tests.
5. Bot account farms → Turnstile, IP limits, low value of fresh accounts pre-transfers.
6. Data scraping of player lists → only presence at shared locations is exposed; no bulk endpoints.

---

## 11. Privacy, GDPR, and legal readiness

**Data inventory (MVP)**

| Data | Purpose | Lawful basis | Retention |
|------|---------|--------------|-----------|
| Username, password hash, age-gate timestamp, policy version | Account, 18+ gate, contract | Contract / legal obligation (age) | Life of account; deleted on request |
| Optional email | Recovery only | Consent/contract | Life of account; unverified email deleted after 30 days |
| Character appearance, traits, dream, progress | Gameplay | Contract | Life of account |
| Ledger/transactions | Gameplay economy, integrity, fraud prevention | Contract / legitimate interest | Life of account; aggregated/anonymized after deletion |
| Chat messages | Multiplayer chat | Contract | 30 days (hard delete or anonymize) |
| Session records + hashed IP + user agent | Security, session management | Legitimate interest | 90 days |
| Raw IP in web server logs | Security/DDoS | Legitimate interest | ≤ 30 days |
| Analytics events (cookieless, pseudonymous) | Product improvement | Legitimate interest (no cross-site tracking, no ad tech) | ≤ 13 months aggregated |
| Moderation records, reports, bans | Safety, legal defense | Legitimate interest / legal obligation | 1 year after case closure |

**Controls**

- Self-service **export** (JSON archive of account, character, bank statement, leases, chat) and **delete** (immediate account disable, PII removal, 30-day grace before irreversible purge; ledger entries anonymized but balanced).
- Privacy Policy, Terms of Service, Community Guidelines, Cookie Notice (essential cookies only; analytics cookieless) in EN + SV, versioned; acceptance recorded on account.
- Vendors: EU region + DPA register (Fly.io, managed Postgres provider, Cloudflare, Sentry EU, Plausible, Resend). No US-only processors without safeguards.
- **Not legal advice:** before public launch the founder must have the policy set reviewed by someone qualified in Swedish/EU consumer & privacy law, and fill in the controller's legal identity.
- DSA readiness: abuse contact, notice-and-action process, statement of reasons for restrictions, complaint path via email, log of moderation decisions.
- Terms state clearly: fictional SEK, no cash-out, no real-world affiliation with named employers/landlords/politicians, 18+, Swedish governing law (pending entity).

---

## 12. Observability and analytics

**Funnel events (sent to Plausible custom events or equivalent):**

`landing_viewed` → `play_clicked` → `age_gate_passed` → `signup_started` → `account_created` → `character_created` → `birth_rolled` → `home_selected` → `world_entered` → `tutorial_completed` → `first_shift_completed` → `first_rent_invoice_seen` → `first_rent_paid` → `session_return_d1`.

**Operational dashboards/alerts:**

- Errors: Sentry alert on any new issue type and on error rate > 1% of requests (5-min window).
- Health: external uptime check on `/api/healthz` every 60s → email/Telegram/Slack.
- Realtime: Socket.IO connection count, disconnect rate, Redis errors.
- Economy: daily ledger invariant job (pages immediately on failure), anomaly flags (negative attempt, sudden balance jumps).
- Funnel: daily digest of onboarding counts and conversion, plus an alert if `account_created` happens but `world_entered` is 0 for 24h (broken onboarding).
- DB: connection saturation, slow queries > 500 ms, disk usage (managed alerts).
- Backups: confirmation of completed backup + monthly restore reminder.

**Admin console (minimal, MVP):** user lookup (by username/character), account status (mute/ban/unban with reason), report queue, recent ledger transactions and invariant report, lease/invoice view, feature flags, invite codes, chat message lookup (for reports only, audited).

---

## 13. Testing and release engineering

| Layer | What is tested | Tooling | Gate |
|-------|----------------|---------|------|
| Unit | `game-core` pure functions (needs, rent dates incl. DST, birth odds distribution, pay/loan math, promotion rules) | Vitest, seeded RNG, fake clock | 90%+ line coverage on `game-core` |
| Integration | Repositories + transactions against real Postgres/Redis; concurrency on pay/rent/shift actions | Vitest + Testcontainers | Every PR |
| Invariants | Ledger sums, no negative cash, one active lease/employment, one shift/day, first rent ≥ 7 days | Property/fuzz tests + nightly job | Every PR + prod nightly |
| E2E | Full onboarding → home → tutorial → shift → rent payment → eviction path (with fake clock in staging) | Playwright on Chromium + WebKit mobile viewports | Every PR to main |
| Load | 100–500 concurrent sockets, chat broadcast latency, onboarding burst | k6 | Before M7 exit |
| Security | Authz matrix tests, dependency audit, secret scan, manual OWASP checklist | CI + checklist | M7 go/no-go |
| UAT | Unmoderated humans complete onboarding and core loop on real phones | Script in plan doc | M7 exit |

**Release process**

- Trunk-based on `main`; short-lived branches; PR requires green CI + review (or self-review checklist for solo builder with CI gates).
- Migrations are expand/contract and run by the `migrator` role before deploy; never destructive in the same release as code that still writes old columns.
- Deploy to staging automatically on merge; production promotion is a manual `fly deploy` (or GitHub environment approval) with a release tag and Sentry release.
- Rollback = redeploy previous Fly release; migrations designed to be backward compatible for one release.
- Feature flags in `game_config`/`feature_flags` table gate beta invite codes, chat, and unfinished features; kill switch for chat and registration.

---

## 14. Environments and configuration

| Environment | Purpose | Key differences |
|-------------|---------|-----------------|
| Local | Developer machines | Docker Compose (Postgres, Redis, Mailpit), seeded catalog, `TIME_SCALE` available, `.env.local` |
| Staging | Tests, UAT, rehearsals | Same topology as prod, separate DB, `noindex` + basic auth for public routes, `TIME_SCALE` allowed via env, Turnstile test keys, sandbox analytics, fake-clock admin tool |
| Production | Real players | `TIME_SCALE=1` locked, real secrets, real Turnstile keys, WAF, backups, alerts, invite gate toggle |

All tunables (rent day, grace hours, drain rates, odds, pay, prices, caps) live in `game_config` keyed by `config_version`, editable only by migrations/admin with audit. Code reads config via a cached typed accessor and never hard-codes SEK amounts.

---

## 15. Cost estimate and scaling path

| Item | Pre-launch / first players (est.) |
|------|-----------------------------------|
| Domain | ~€15/year |
| Fly.io web + realtime + worker (shared-cpu-1x, 2–3 machines, arn) | €15–35/month |
| Managed Postgres (EU, smallest HA-less tier) | €0–25/month |
| Redis (small EU instance/Upstash) | €0–10/month |
| Sentry / analytics / uptime (free tiers) | €0–15/month |
| Email (optional) | €0 |
| Cloudflare / Turnstile | €0 |
| **Total** | **≈ €30–85/month** |

Scaling path when concurrent players grow: vertical-size realtime machines → horizontal realtime behind a load balancer with Redis adapter → read replicas for reporting → partition chat/ledger by time → second world instances (multiple city shards) only when one Stockholm world is consistently full, with an explicit "instance per city" join screen. No premature scaling work before the first player.

---

## 16. Definition of "technically ready for the first anonymous player"

1. Staging and production run the same code; production has no time acceleration.
2. Health checks, error tracking, uptime alerts, and the funnel dashboard are live and tested with a synthetic alert.
3. Backups have been restored successfully into a scratch database at least once.
4. The onboarding and core-loop E2E suite is green against staging, including rent rollover and eviction tests with a fake clock.
5. Security checklist and authorization matrix tests pass; no P0/P1 findings open.
6. Legal pages are published, linked, versioned, and accepted at registration.
7. An incident runbook exists (site down, DB down, Redis down, abuse report, data leak, rollback).
