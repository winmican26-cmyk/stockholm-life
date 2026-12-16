# 03 — Plan: From Zero to the First Anonymous Player

> **This plan starts from an empty workspace with no code.** It ends when the first non-team anonymous visitor has registered on the production site and played, with the operational, legal, and safety basics live.

---

## 1. Destination and Definition of Done

### 1.1 The milestone

**Codename: "Open Door" (M8).**

> A non-team visitor, on their own phone, reaches the public production URL, passes the 18+ gate, creates an account with only a username and password, builds a character, rolls the birth lottery, moves into a first home, completes the tutorial and a paid shift, restores needs, sees their rent due date and pays it, and returns later to find their character and world intact — with no help from the team.

### 1.2 Hard exit criteria (all required)

| # | Criterion | Evidence |
|---|-----------|----------|
| 1 | Anonymous registration works end-to-end on iOS Safari and Android Chrome | Recorded E2E runs + first-player session telemetry |
| 2 | No mandatory email or personal identity to play | Registration API schema + UAT |
| 3 | Player persists across logout/login and device reload | UAT + E2E test |
| 4 | Second account sees first account present at the same location and can exchange a chat message | Presence/chat E2E with two sessions |
| 5 | Full core loop works: needs → home actions → travel → apply → shift → pay → rent invoice → rent payment → eviction fallback (tested with fake clock) | Automated E2E + staging rehearsal |
| 6 | Legal pages live (Terms, Privacy, Community Guidelines, Cookie Notice, EN + SV), versioned, accepted at signup | URLs + acceptance recorded in DB |
| 7 | Moderation live: report, block, admin mute/ban with audit, abuse contact inbox monitored | Admin walkthrough + test report |
| 8 | Ledger invariants verified in production after launch | Nightly job green + manual check |
| 9 | Observability live: Sentry, uptime alert, funnel dashboard, DB alerts; alerts tested | Screenshot/log of test alert |
| 10 | Backup restored successfully into scratch DB | Restore drill record |
| 11 | No open P0 bugs; P1s have an explicit waiver with rationale | Bug board + go/no-go sign-off |
| 12 | 5+ external testers completed onboarding unaided during private beta | UAT notes |
| 13 | First real anonymous player completes activation (world entered + first shift + need restored + rent invoice visible) | Funnel event trace + feedback note |
| 14 | 72-hour post-launch watch completed with no unresolved incident | Post-launch report |

### 1.3 What "anonymous player" means here

An account created with **username + password only** — no email, no phone, no social login, no real name. Email remains optional for recovery. The account is still persistent and governed by the Terms; "anonymous" describes the registration path, not a throwaway guest that loses progress.

---

## 2. Assumptions and timeline scenarios

| Assumption | Value used in this plan |
|------------|-------------------------|
| Team | 1–3 focused builders; at least one full-stack engineer; AI coding agents can accelerate | 
| Stack | Confirmed or defaulted per ADR-002 (TypeScript, Next.js, Socket.IO, Postgres, Fly.io Stockholm) |
| Scope | Strictly the MVP boundary in `01-product-summary.md` §21 |
| Payment | No real-money payments before first player |
| Legal review | Founder arranges review of policies; drafting is in scope for the team |

**Schedule scenarios**

| Scenario | Working days to M8 | Calendar time |
|----------|--------------------|---------------|
| 2–3 focused builders full-time | 32–41 dev-days (parallel tracks) | **7–8 weeks** |
| Solo builder full-time with agents | 55–70 dev-days | **11–14 weeks** |
| Solo builder part-time (~20 h/week) | 55–70 dev-days | **16–22 weeks** |

If the date is fixed, cut scope in this order (never cut legal, security, ledger integrity, or backups): Tier 0 eviction UI polish → invite rewards (already out) → City Feed richness → Tier 6 housing → Swedish first-pass copy (ship EN with SV marked "beta" only with explicit acceptance) → non-essential animations.

---

## 3. Workstreams

| Workstream | Scope | Primary owner |
|------------|-------|---------------|
| Product & UX | Wireframes, onboarding flow, phone UI, copy decks EN/SV, UAT script | Product/design |
| Engineering — Platform | Repo, CI/CD, envs, DB, auth, ledger, domain engine, worker | Backend/full-stack |
| Engineering — Client | Landing, onboarding, phone shell, map, realtime UI, PWA | Frontend/full-stack |
| Content & Data | 12 locations, 4 jobs, 6 housing tiers (0–6), traits, dreams, copy, 2D map illustration | Design + writer |
| Trust, Safety & Legal | Terms, Privacy, Guidelines, age gate, moderation workflow, DSA contact, DPAs | Founder + reviewer |
| Ops & Launch | Hosting, monitoring, backups, runbook, beta recruiting, launch channels | Founder + engineer |
| Analytics | Event schema, funnel dashboard, alerts | Engineer |

**RACI for go/no-go:** founder owns legal/launch decisions; tech lead owns security/ops/ledger sign-off; product owns UAT sign-off. With a solo founder, all three hats are documented as an explicit checklist sign-off so nothing is waived silently.

---

## 4. Milestones

Each milestone has a single objective and testable exit gate. **Do not start the next milestone before the gate passes**; carry-over is allowed only for cosmetics explicitly listed.

### M0 — Foundations and decisions (2–3 days)

**Objective:** A building, deployable skeleton and settled decisions.

- [x] Confirm ADRs in `04-decisions-and-open-questions.md` (founder: "Proceed with default", 2026-12-15; ADR-012 legal entity remains open).
- [x] Create repository, monorepo layout, lint/typecheck/test CI (pushed to `winmican26-cmyk/stockholm-life`; GitHub Actions run `49673541709` green).
- [ ] Provision Fly.io (Stockholm), managed Postgres (EU), Redis (EU), Cloudflare DNS, staging + production apps. **(blocked: no Fly auth, no Docker daemon, domain/DNS unconfirmed — see `docs/runbooks/provisioning.md`)**
- [ ] `GET /api/healthz` deployed on staging and production placeholder. **(local verified on web/realtime/worker; staging/prod pending provisioning)**
- [x] DB migration pipeline works with separate migrator role (verified against Postgres 16: bootstrap idempotent, migrate idempotent, app role DDL denied, integration tests green).
- [x] Secret management, branch protection (or CI-only gating for solo), conventional commits (secrets via env/Fly secrets; CI workflow; remote push at close).
- [x] Write ADR-013 (beta gating) and ADR-014 (analytics) as implemented (accepted; analytics in `docs/analytics.md`).
- [x] Draft data inventory and cookie policy; open legal entity question with founder (`docs/legal/`).
- [x] Event schema v1 and funnel definitions documented in repo (`docs/analytics.md`, `packages/shared/src/analytics.ts`).
- [x] Low-fidelity wireframes for landing, age gate, account, character creator, birth roll, home choice, phone home, map, chat (`docs/design/wireframes.md`).
- [x] Content catalog spreadsheet: 12 locations, travel edges, 4 jobs (x3 ranks), 7 housing tiers, 10 traits, 5 dreams (`content/catalog/`; product review pending, draft = config_version 1).
- [x] PWA baseline added (manifest, icons, service worker offline shell, install button, mobile safe-area/viewport) ahead of M6, per founder requirement that Stockholm Life is a PWA playable on mobile.
- [x] Lagos Life/Vatar public reference study and parity checklist (`docs/05-reference-lagos-life.md`).

**Exit gate:** CI green on an empty app; staging health check returns 200; founder has confirmed or defaulted every open decision that blocks M1; catalog reviewed by product. *Local portion passed (see `docs/m0-evidence.md`); external provisioning items remain open as listed above.*

**Est:** 2–3 days.

---

### M1 — Anonymous account and onboarding shell (4–5 days)

**Objective:** A real person can pass the age gate and create/log into an email-less account on staging, safely.

- [x] Postgres schema for `accounts`, `sessions`, `audit_log`, `job_runs`; migrations applied (`0001_complete_trauma.sql`, includes `CREATE EXTENSION IF NOT EXISTS citext`).
- [x] `POST /api/auth/register` with Zod validation, Argon2id (Node `crypto.argon2`, m=19456, t=2, p=1), username uniqueness (citext), reserved names, profanity filter, password policy, breached-password check (bundled list + optional HIBP k-anonymity), optional email validation.
- [x] Cloudflare Turnstile on registration and login (implicit widget; server `siteverify`; fails closed in prod without secret; published test keys accepted).
- [x] Session cookie (`HttpOnly`, `Secure` in prod, `SameSite=Lax`), session table (SHA-256 token hashes, sliding 30d + 90d absolute cap), login/logout, session rotation, logout-all.
- [x] Auth rate limits in Redis (per IP and per username, fixed window, `Retry-After`); in-process fallback when Redis is unavailable; generic login error messages and dummy Argon2 verify for unknown users.
- [x] `GET /api/me`; protected pages guarded server-side (`requirePageSession`, redirects to `/login`); CSRF Origin check on all auth mutations; 16 KB JSON body cap.
- [x] Landing page v1 (SSR, EN/SV strings, links to legal placeholders `/legal/terms|privacy|cookies`, install button; `landing_viewed` emitted).
- [x] Age gate → account form → resume logic (`onboarding_step`); `/onboarding`, `/login`, `/account`, `/onboarding/character` shell.
- [x] Turnstile test keys documented for local/staging in `.env.example` and runbook; production fails closed without a secret.

**Exit gate:** Integration tests for register/login/logout/rate-limit/password policy/duplicate username pass; Playwright test on staging creates an account with no email and logs back in on a mobile viewport; auth security checklist (OWASP ASVS L1 subset) reviewed; `landing_viewed`, `age_gate_passed`, `account_created` events visible in analytics.

*Status at 2026-12-16: integration/unit tests, production-build HTTP smoke (34/34 checks) and analytics log verification pass locally; OWASP ASVS L1 checklist reviewed by independent security reviewer (see `docs/m1-evidence.md` and `docs/security/auth-checklist.md`). Staging Playwright test remains blocked on Fly provisioning/DNS.*

**Est:** 4–5 days.

---

### M2 — Character, birth lottery, first home, and the ledger (4–5 days)

**Objective:** A new account becomes a housed character with a consistent, auditable starting economy.

- [ ] Schema: `characters`, `character_traits`, `character_needs`, `character_skills`, `character_state`, `housing_tiers`, `leases`, `rent_invoices`, ledger tables, catalog tables.
- [ ] `packages/game-core`: ledger transaction builders, starting package application, first-rent-due computation (timezone/DST-safe), move-in cost, Privileged discount, Hustle loan.
- [ ] Seed catalogs: housing tiers 0–6, traits, dreams, skills, config v1.
- [ ] Character creator UI: appearance presets (gender, skin tone, hair style, hair colour, body preset, outfit), display name, 1–2 traits, dream; live preview; validation.
- [ ] `POST /api/onboarding/birth-roll`: server crypto RNG weighted 25/75 from config, exactly-once, reveal UI with odds disclosed before rolling.
- [ ] `GET /api/housing/offers`: eligibility, rent, move-in, cash after move-in, first rent due date, Privileged edge.
- [ ] `POST /api/housing/lease`: one DB transaction creating lease + invoice + move-in ledger txn + starting grant + optional loan; row locks; idempotency key.
- [ ] Double-entry ledger implemented; player cash account created; invariants test suite.
- [ ] Account deletion/export endpoints stubbed and working for pre-world accounts (completes in M7 UI polish).

**Exit gate:** E2E staging test: register → age gate → character → birth roll → choose Tier 1 (Hustle) or Tier 4 (Privileged) → housed with correct balances and first rent date ≥ 7 days away; property test confirms 25/75 odds within tolerance over 10k seeded rolls; ledger invariant tests green; concurrent double-submit of lease/roll cannot double-charge (integration test); 3 internal testers complete it in < 3 minutes without guidance.

**Est:** 4–5 days.

---

### M3 — Living world slice: clock, needs, map, travel, presence (6–8 days)

**Objective:** A housed character can exist in the shared city, care for needs, move around, and see other players.

- [ ] `packages/game-core/needs.ts`: lazy drain, offline floor, thresholds, sickness, restore actions, cooldowns, config-driven rates.
- [ ] `POST /api/actions/home`, `GET /api/state` with `SELECT ... FOR UPDATE` materialization; tutorial step tracking.
- [ ] Injected `Clock`; staging `TIME_SCALE`; fake-clock test harness.
- [ ] World catalog + seed: 5 districts, 12 locations, travel edges (walk/bike/SL/taxi) with fares and durations; home as typed location per lease.
- [ ] `GET /api/map`, `POST /api/travel` with edge validation, fare ledger txn, minimum elapsed-time check, location update.
- [ ] Map screen v1: original 2D stylized map, pins, player location, presence count badges, location panel with travel buttons.
- [ ] `apps/realtime`: Socket.IO server on Fly `arn`, session-cookie auth, rooms by location, presence snapshot/update via Redis with TTL, graceful degradation when Redis/socket down.
- [ ] Location chat room: socket send → validate/rate-limit/filter → persist → broadcast; last 50 messages endpoint; in-app notifications table + `notification:new`.
- [ ] Phone shell UI: Home/Needs, Map, Messages, City Feed (static + system notices), Profile & Settings shell.
- [ ] Home actions UI: eat (home/delivery/fika with costs), sleep/nap (night window, daily caps), shower, toilet, relax; live needs bars with warning states.

**Exit gate:** Two browser sessions on staging see each other at T-Centralen in real time; chat and blocks work; needs drain correctly under a fake clock incl. offline floor and sickness; travel charges correct fares and rejects impossible routes/concurrent spam; UI usable on a 375 px phone viewport; realtime-down test shows the HTTP app still usable with a clear banner.

**Est:** 6–8 days.

---

### M4 — Jobs, shifts, pay, and skills (4–5 days)

**Objective:** A player can earn money through the complete starter-job loop.

- [ ] Schema + seed: 4 jobs × 3 ranks, employment, roster, shift rows, applications; `job_applications` cap 3.
- [ ] `POST /api/jobs/:slug/apply` auto-hire logic; family lead (Privileged, once); one active employment rule.
- [ ] Roster UI and endpoint: choose ≤ 5 days for next week, lock at 20:00 the evening before; worker generates shift rows.
- [ ] Shift flow: "Go to work" on rostered day (auto-travel fare), start → 2–4 min interactive sequence (3 task prompts) → complete/abandon; server-enforced min 90 s elapsed; one shift per game day; energy cost; missed-shift reliability rule.
- [ ] Pay calculation with trait/modifier multipliers, Hustle 10% loan garnishment, double-entry ledger posting, bank statement entries.
- [ ] Skill XP awards, level-ups, promotion checks (rank 2/3 thresholds), notifications.
- [ ] Jobs app UI: job list, detail, apply, roster calendar, shift screen, rank/pay display.
- [ ] Sick status blocks starting shifts (from M3) verified in tests.

**Exit gate:** E2E: apply → roster today → go to work → complete shift → pay and XP appear in bank/profile; completing twice in one day or faster than minimum is rejected server-side; abandoning pays 50%; missed shift reduces reliability; loan garnishment math verified; concurrent complete requests pay once.

**Est:** 4–5 days.

---

### M5 — Rent cycle, bank, and housing management (3–4 days)

**Objective:** The central pressure of the game — weekly rent — works end to end, including failure recovery.

- [ ] Worker jobs: `rent_invoices` (72h ahead), `rent_reminders` (T−48h, T−2h), `rent_delinquency` (grace 48h → late fee + delinquent; +24h → evict to Tier 0, eviction flag 3 days), all idempotent with advisory locks + `job_runs`.
- [ ] `POST /api/rent/:invoiceId/pay` with balance check, ledger txn, invoice status update, notifications.
- [ ] Housing app UI: lease card, rent due countdown, invoice list, pay button, "Move home" flow (eligible tiers, income reference, move-in cost; blocked while delinquent), emergency housing explanation.
- [ ] Bank app UI: balance, loan balance + auto-repayment history, upcoming rent, paginated statement with plain-language descriptions.
- [ ] Notification center screen (rent reminders, pay, level-up, sick, eviction warnings).
- [ ] Health recovery flow: medicine (150 SEK) and clinic visit (500 SEK) from Home/Map; sickness timer; UI states.
- [ ] Nightly ledger invariants job + Sentry alert on failure.

**Exit gate:** Staging rehearsal with fake clock: lease → invoice generated 72h ahead → reminders → pay on time; second character goes delinquent → late fee once → eviction → emergency housing; re-lease after clearing fee; `first_rent_due_at ≥ started_at + 7 days` across DST boundary; worker restart mid-run does not duplicate invoices/fees; invariants green.

**Est:** 3–4 days.

---

### M6 — Phone polish, safety, PWA, and admin (4–5 days)

**Objective:** The product feels complete enough for strangers and is operable by the team.

- [ ] Tutorial checklist UI with 5 guided steps and 500 SEK completion reward (server-awarded once).
- [ ] Messages: DMs (history + send via socket, blocked-pair enforcement), report message/player with reason, block/unblock list.
- [ ] Community Guidelines screen; moderation reason codes.
- [ ] Admin console: user lookup, account status, mute/ban/unban with reason + audit, report queue, ledger/invoice viewer, invite invite-code manager, feature flags, chat lookup (audited).
- [ ] Invite-code gate for private beta (toggleable feature flag).
- [ ] PWA: manifest, icons, install prompt, service worker app-shell caching with network-first for API, offline fallback page, standalone display; `beforeinstallprompt` handling.
- [ ] Landing page final: EN + SV copy, screenshots, FAQ, legal links, age notice, install button.
- [ ] Swedish translation pass complete for all MVP strings; locale switch persisted.
- [ ] Accessibility pass: contrast, focus, 44 px targets, reduced motion, keyboard navigation on desktop.
- [ ] Performance pass: landing LCP < 2.5 s on simulated 4G, JS budget for phone shell, image optimization for map.
- [ ] Empty-state and error-state copy (socket down, offline, rate-limited, session expired).

**Exit gate:** Report → admin action → target muted/banned path tested end to end; blocked player cannot DM; Lighthouse PWA installable; EN/SV toggle verified; accessibility checklist passed; no dead links.

**Est:** 4–5 days.

---

### M7 — Hardening, legal, beta, and go/no-go (5–6 days)

**Objective:** Turn a working game into something safe to put in front of strangers.

- [ ] Security review against `02-technical-foundation.md` §10: authz matrix tests (IDOR), rate limits, headers/CSP, dependency audit, secrets scan, admin RBAC, session revocation.
- [ ] Load test k6: 200 concurrent sockets + onboarding burst on staging; fix bottlenecks or document limits.
- [ ] Invariant and concurrency suite re-run; worker failure/restart drills; Redis-down and DB-restart drills on staging.
- [ ] Backup restore drill into scratch DB; record RTO/RPO and steps in runbook.
- [ ] Legal pages finalized with founder-provided entity details: Terms, Privacy, Cookie Notice, Community Guidelines, abuse contact; versioned; acceptance recorded.
- [ ] DPA/processor register completed; data deletion/export verified on a test account (export file reviewed for completeness, deletion purges PII).
- [ ] Runbooks written: site down, DB down, Redis/socket down, economy anomaly/freeze, abuse report, data breach (72h GDPR clock), rollback, first-player day.
- [ ] Sentry alert test, uptime alert test, funnel dashboard live, daily digest configured.
- [ ] **Private beta:** recruit 10–20 testers via invite code; give them the zero-help rule; collect telemetry + 3-question survey; fix top 5 friction points.
- [ ] Go/No-Go review using §5 checklist; record decision and any waivers.

**Exit gate:** All hard exit criteria except #13–14 demonstrated in staging/beta; ≥ 5 external testers completed onboarding unaided; top 5 friction fixes shipped; no P0/P1 open without signed waiver.

**Est:** 5–6 days.

---

### M8 — Open Door: first anonymous player (launch + 72 h)

**Objective:** Remove the invite gate, invite the public in a limited way, and support the first real anonymous players.

- [ ] Final production smoke test: register a test account, complete tutorial, shift, pay rent, delete test account (or mark internal).
- [ ] Flip invite-gate flag off; verify landing → registration works from a real mobile network.
- [ ] Announce in 2–4 chosen channels only (e.g., local founder communities, friends-of-network, relevant subreddits/Discords where self-promo is allowed, LinkedIn/X posts) — avoid paid spend until retention is observed.
- [ ] Publish a short "how to play" post with direct link and clear "free, 18+, browser" framing.
- [ ] 72-hour watch: check Sentry, funnel, uptime, DB, ledger invariants twice daily; respond to reports within hours.
- [ ] Trigger: when `account_created` occurs, watch for `world_entered` and `first_shift_completed` in real time.
- [ ] Personal welcome notification in-app to the first 10 players + link to a 60-second feedback form.
- [ ] Daily triage; hotfix lane; if registration or onboarding breaks, use registration kill switch or roll back.
- [ ] Post-launch report: funnel numbers, incidents, feedback themes, top 10 fixes, decision on next phase.

**Exit gate:** First non-team anonymous player completes activation without assistance; 72 hours completed with uptime ≥ 99.5% and no unresolved P0; report published in `docs/launch-report.md`.

**Est:** launch day + 3 days watch.

---

## 5. Launch Go/No-Go checklist

Every line must be checked or explicitly waived in writing with rationale.

**Product & content**
- [ ] Landing → activation E2E green on staging and production smoke test.
- [ ] EN and SV copy complete for MVP screens; no placeholder text.
- [ ] 12 locations, 4 jobs, housing tiers 0–6, traits, dreams all seeded from config with reviews.
- [ ] Tutorial completion reward works once.
- [ ] Rent, grace, late fee, eviction, recovery rehearsed with fake clock.
- [ ] Solo-play check: zero other players online → all core actions still work.

**Security & integrity**
- [ ] Authz matrix tests pass; no IDOR findings.
- [ ] Rate limits active on auth, actions, chat; Turnstile production keys active.
- [ ] Ledger invariants green in staging for 72h; nightly job alert tested.
- [ ] Admin console RBAC + full audit verified.
- [ ] Secrets rotated/separate for production; no secrets in repo history.
- [ ] Dependency audit clean of critical/high.

**Privacy & legal**
- [ ] Terms, Privacy, Cookie Notice, Community Guidelines live and linked; version recorded on new accounts.
- [ ] Age gate blocks under-18 confirmation; policy text live.
- [ ] Export and delete self-service verified on a real test account.
- [ ] Processor list and EU residency confirmed for all live vendors.
- [ ] Abuse/report inbox monitored; DSA notice-and-action path documented.
- [ ] Founder has completed Swedish/EU legal review or signed an explicit launch-at-risk waiver.

**Operations**
- [ ] Uptime check + alerts tested; Sentry alert tested; funnel dashboard live.
- [ ] Backup restore drill completed; runbook includes restore steps.
- [ ] Incident contacts and rollback procedure tested.
- [ ] Staging/production parity confirmed; `TIME_SCALE` locked at 1 in production.
- [ ] Registration and chat kill switches tested.

**Beta evidence**
- [ ] ≥ 5 external testers completed onboarding unaided.
- [ ] Top 5 friction points from beta fixed.
- [ ] P0 bugs: 0. P1 bugs: waived in writing or fixed.
- [ ] Cold-start channel ready (post drafted, community rules checked) and invite gate tested both off and on.

---

## 6. UAT script (operated by an external tester, zero help)

Device: tester's own phone. Timebox: 15 minutes. Observer notes only, never assists.

1. Open the production URL on a mobile connection. Does the pitch make sense in 10 seconds? Install or continue in browser.
2. Tap Play. Pass the 18+ gate.
3. Create an account with username + password, no email. Note any confusion about the recovery warning.
4. Create a character (appearance, 2 traits, dream).
5. Roll the birth lottery. Say aloud whether the outcome and odds felt clear and fair.
6. Choose a home using the rent/move-in/cash comparison. Confirm the lease.
7. Follow the tutorial: eat, open phone, travel, apply for a job, complete a shift.
8. Open Bank: verify pay appears and the statement makes sense. Check rent due date in Housing.
9. Log out, log back in, confirm the character is where they left it.
10. (Second tester) Confirm you can see the first tester at a shared location and exchange a message. Report and block a message.
11. Find Settings: switch language SV/EN, start an account export, do not delete (staging copy only for deletion test).
12. Answer the 3-question survey: what was confusing, what was fun, would you come back tomorrow?

**Pass bar:** steps 1–10 completed without assistance by at least 5 of 10 testers; median time to enter world ≤ 3 minutes; no tester stuck on the same step without a shipped fix.

---

## 7. Metrics and instrumentation

| Stage | Event | Target |
|-------|-------|--------|
| Landing | `landing_viewed` → `play_clicked` | ≥ 45% click-through in beta context |
| Age gate | `age_gate_passed` | ≥ 90% of play clicks |
| Account | `account_created` | ≥ 60% of age-gate passes |
| Character | `character_created` | ≥ 85% of accounts |
| Birth | `birth_rolled` | ≥ 98% of characters |
| Home | `home_selected` | ≥ 90% of rolls |
| World | `world_entered` | ≥ 95% of housed characters |
| Tutorial | `tutorial_completed` within session | ≥ 60% |
| Core loop | `first_shift_completed` within 48h | ≥ 50% of housed |
| Economy | `first_rent_paid` within 10 days | ≥ 40% (directional) |
| Retention | `session_return_d1` | ≥ 25% (directional) |

Also track: time per onboarding step, error codes by endpoint, socket disconnect rate, median time to first shift, eviction rate (should be < 15% in week 1; if higher, tune first-week economics).

---

## 8. Risk register

| # | Risk | Likelihood | Impact | Mitigation | Trigger to act |
|---|------|-----------|--------|------------|----------------|
| R1 | Scope creep pulls Phase 2 features into MVP | High | High | Hard MVP boundary; change control: any addition needs a removal or date change | Any new feature request in M1–M6 |
| R2 | Time/clock bugs (DST, grace windows, duplicate invoices) | Medium | High | Injected clock, DST unit tests, idempotent worker jobs, advisory locks, staging rehearsal | Any failing clock test or duplicate invoice in staging |
| R3 | Economy exploit / ledger inconsistency | Medium | High | Server-authoritative rules, row locks, idempotency, invariants job + alert, no P2P/top-ups | Invariant failure or anomaly flag |
| R4 | Chat abuse or harassment at launch | Medium | High | Text-only, filters, rate limits, report/block, fast ban workflow, small beta cohort first | First credible report or spike in reports |
| R5 | GDPR/legal gap (missing policy, non-EU vendor) | Medium | High | Data inventory + processor register in M0, policies before M7, EU vendors only, legal review or signed waiver | Vendor without EU/DPA; policy text incomplete |
| R6 | IP/trademark conflict or "clone" backlash | Low–Med | High | Original assets/copy/brands; no Lagos Life material; trademark check; Stockholm-first identity | Before public launch announcements |
| R7 | Cold start: first player arrives to an empty city | High | Medium | Solo-viable loop; tutorial; rich city feed and world copy; small beta cohort to create concurrent presence | Beta shows players leaving due to "empty" feel |
| R8 | Bot signups/spam | Medium | Medium | Turnstile, rate limits, low value of fresh accounts, kill switch | Signup spike with low activation |
| R9 | Realtime instability or cost | Low–Med | Medium | HTTP fallback, graceful degradation, scoped rooms, load test, Redis-down drill | Disconnect rate > 10% or Redis errors |
| R10 | Solo-founder bandwidth/burnout | Medium | High | Milestone gates, cut list pre-agreed, agents for parallelizable tasks, no polish before function | Any milestone slipping > 40% |
| R11 | First-week rent too punishing (mass eviction) | Medium | Medium | First rent ≥ 7 days, grace 48h, 50% pay abandon, tutorial reward, config-tunable numbers | Beta eviction rate > 25% or feedback says unfair |
| R12 | Missing legal entity/controller details blocks launch | Medium | High | Defaults documented; founder answers Q1 in `04-decisions`; placeholder never shipped | M6 starts without entity details |
| R13 | Payments accidentally creep in | Low | High | Out of scope; legal review gate before any payment work | Any mention of top-ups in MVP tickets |

---

## 9. First-player day runbook (summary)

**Before flipping the gate**
- Run production smoke test (register test account, complete loop, delete it).
- Confirm Sentry release, uptime monitor, funnel dashboard open on second screen.
- Confirm registration and chat kill switches work.
- Post drafted announcement with direct link.

**When the gate opens**
- Watch live events: `landing_viewed`, `age_gate_passed`, `account_created`, `world_entered`, `tutorial_completed`, `first_shift_completed`.
- If `account_created` spikes but `world_entered` stays 0 for 15 minutes → check Sentry, DB connections, realtime health; if onboarding broken, flip registration kill switch and fix forward or roll back.
- On first real `account_created`: confirm in admin that character creation proceeds; send in-app welcome notification with feedback link.
- Check hourly: error rate, socket connections, ledger invariants ad hoc query, reports inbox.

**Escalation**
- P0 (cannot register, cannot enter world, ledger invariant failure, data exposure): pause registration or roll back; communicate on status page/socials; fix; postmortem.
- P1 (one feature broken, core loop still works): hotfix within 24h; note in launch report.
- Abuse report: review within 2 hours during launch day; mute/ban with reason; reply to reporter if appropriate.

**After 72 hours**
- Publish `docs/launch-report.md`: funnel numbers, incidents, feedback themes, top 10 fixes, decision on next phase.

---

## 10. Immediately after the first player (first 30 days)

1. **Retention first.** Track D1/D7 return, first rent paid, second shift, second-week return. Fix the largest drop-off before adding features.
2. **Stability and moderation.** Keep P0 at zero; respond to every report; tune chat filters.
3. **Calibration.** Adjust pay, rent, drain rates, shift energy, and tutorial reward from observed data (config-only changes where possible).
4. **Beta loop.** Invite small waves (25 → 100 → wider) as stability allows; keep invite code available for events.
5. **Phase 2 decision.** Only after retention signal is understood, pick the next slice: P2P transfers with anti-abuse + more venues/fun/social depth + furniture/buy mode + more career ranks; payments/top-ups only with full legal review and stronger age assurance.

---

## 11. Budget (pre-launch through first month)

| Item | Estimate |
|------|----------|
| Domain (`.app`) | €12–20/year |
| Fly.io web + realtime + worker | €15–35/month |
| Managed Postgres EU | €0–25/month |
| Redis EU | €0–10/month |
| Sentry / Plausible / uptime (free–low tiers) | €0–15/month |
| Email (recovery only, optional) | €0–5/month |
| Cloudflare / Turnstile | €0 |
| Legal review (one-off, if outsourced) | €500–2,000 (founder decision; not a technical blocker if waived) |
| **Monthly running total** | **≈ €30–90/month** |

---

## 12. Progress tracker (update as work proceeds)

| Milestone | Status | Gate passed on | Notes |
|-----------|--------|----------------|-------|
| M0 Foundations | In progress — local scaffold, DB pipeline, PWA shell, docs/catalog done; external Fly/domain provisioning pending | — | Evidence: `docs/m0-evidence.md`; runbook: `docs/runbooks/provisioning.md` |
| M1 Anonymous account | In progress — local done (schema/auth API/UI/tests/smoke/security review, CI run `49679769420` green); staging Playwright blocked on Fly/domain provisioning | — | Evidence: `docs/m1-evidence.md`, `docs/security/auth-checklist.md` |
| M2 Character, birth, home, ledger | Not started | — | — |
| M3 World slice | Not started | — | — |
| M4 Jobs & shifts | Not started | — | — |
| M5 Rent & bank | Not started | — | — |
| M6 Phone, safety, PWA, admin | Not started | — | — |
| M7 Hardening, legal, beta | Not started | — | — |
| M8 Open Door | Not started | — | — |
