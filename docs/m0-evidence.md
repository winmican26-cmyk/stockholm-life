# M0 Evidence Record

Date: 2026-12-16 (Europe/Stockholm). Environment: Windows, Node v24.14.0, pnpm 11.22.0, PostgreSQL 16 binaries from `C:\Program Files\PostgreSQL\16\bin` (temporary local cluster on `127.0.0.1:55433`, trust auth, removed after validation). No production credentials were used or invented.

## 1. Local deterministic validation

All commands run from repository root unless noted.

| Check | Command | Result |
|-------|---------|--------|
| Install | `pnpm install` | Lockfile created; build scripts approved via `allowBuilds` in `pnpm-workspace.yaml`; esbuild postinstall completed. |
| Format/lint | `pnpm lint` (`biome check .`) | `Checked 69 files ... No fixes applied.` exit 0 |
| Architecture guard | `pnpm check:rules` | `check-rules: OK (no ambient Date.now/Math.random in apps/*)` exit 0 |
| Typecheck | `pnpm typecheck` (`tsc --noEmit` all packages/apps) | Done across 7 workspace projects, exit 0 |
| Unit + integration tests | `pnpm test` with `DATABASE_URL`/`MIGRATOR_DATABASE_URL` pointing at temp cluster | `game-core`: 3 files / 13 tests passed; `shared`: 1 file / 4 tests passed; `db`: 1 file / 3 tests passed (not skipped); `worker`: 1 test passed; `realtime`: 1 test passed. Exit 0. |
| Web production build | `NODE_ENV=production pnpm build` | Next.js 16.5.2 build succeeded; routes `/`, `/offline`, `/api/healthz`, `/api/readyz`, `/manifest.webmanifest`, `/icon.svg`, `/apple-icon.png`; realtime/worker `tsc --noEmit` passed. Exit 0. |

### Architecture guard note

Biome 2.6.11 config migrated with `biome migrate --write`; `Date.now()` lint rule initially flagged a test in `packages/game-core/src/clock.test.ts`; fixed to assert `clock.now()` returns a valid `Date` without ambient time usage.

## 2. Database role + migration pipeline (temp Postgres 16, port 55433)

| Step | Command | Observed result |
|------|---------|-----------------|
| Bootstrap (first) | `pnpm db:bootstrap` with `ADMIN_DATABASE_URL=postgresql://postgres@127.0.0.1:55433/postgres`, `APP_DB_NAME=stockholm_life`, test passwords | Created roles `sl_migrator`, `sl_app`; database `stockholm_life` owned by `sl_migrator`; privileges applied. Exit 0. |
| Migrate (first) | `pnpm db:migrate` as `sl_migrator` | `Database migrations applied successfully.` Generated migration: `packages/db/migrations/0000_lively_vermin.sql` creating `job_runs` with check constraint and unique `(job_name, run_key)` index. Exit 0. |
| Bootstrap (rerun) | `pnpm db:bootstrap` | Roles already exist; login settings refreshed; database exists; privileges reapplied. Exit 0 (idempotent). |
| Migrate (rerun) | `pnpm db:migrate` | Applied successfully with no pending migrations. Exit 0 (idempotent). |
| Integration tests | `pnpm --filter @stockholmlife/db test` | 3/3 passed: `sl_app` can INSERT/SELECT/UPDATE/DELETE `job_runs`; `sl_app` gets `42501` on `CREATE TABLE` and `DROP TABLE job_runs`; migrations recorded in `drizzle.__drizzle_migrations`; table owner is `sl_migrator`. |

Node `pg_try_advisory_lock`/unlock path exercised via worker heartbeat below.

## 3. Process smoke tests

| Process | How | Observed |
|---------|-----|----------|
| `apps/web` | `NODE_ENV=production pnpm --filter @stockholmlife/web start` with `DATABASE_URL` (sl_app) and `APP_VERSION=m0-smoke` | `GET /api/healthz` → 200; `GET /api/readyz` → 200 `{"ok":true,"data":{"status":"ok","service":"web","version":"m0-smoke",...}}`; `GET /` (SV) → 200 `lang=sv` title `Stockholm Life - En delad stad. Din historia.`; `GET /` (EN) → 200 `lang=en`, h1 `A shared Stockholm. Your story.` |
| `apps/web` PWA | same server | `/manifest.webmanifest` → 200 valid JSON: name `Stockholm Life`, display `standalone`, theme `#071b26`, 3 icons, start `/`; `/sw.js` → 200 `application/javascript; charset=utf-8`, `Cache-Control: no-cache, no-store, must-revalidate`; `/offline` (SV) → 200 `lang=sv` with heading `Du är offline`; `/icons/icon-maskable-512.png` → 200 `image/png` 19,655 bytes; landing HTML contains manifest link, `viewport-fit=cover`, theme-color. |
| `apps/realtime` | `pnpm exec tsx apps/realtime/src/index.ts` with `REALTIME_PORT=3098`, `APP_VERSION=m0-smoke` | `GET /healthz` → 200 `{"ok":true,"data":{"status":"ok","service":"realtime","version":"m0-smoke",...}}`; log `[realtime] listening on :3098`. |
| `apps/worker` | `pnpm exec tsx apps/worker/src/index.ts` with `WORKER_PORT=3099`, `DATABASE_URL` (sl_app), `APP_VERSION=m0-smoke` | `GET /healthz` → 200 service `worker`; log `[worker] heartbeat heartbeat:29956277 ok`; `SELECT job_name, status, count(*) FROM job_runs GROUP BY job_name, status` → `heartbeat|succeeded|1`. Process shut down cleanly via taskkill; no error output. |

## 4. PWA / mobile baseline (added per founder requirement)

- `apps/web/src/app/manifest.ts`: installable manifest, standalone portrait, theme `#071b26`, icons 192/512/maskable-512, start `/`.
- Generated icons from original SVG sources (`apps/web/assets/icon*.svg`) via `pnpm --filter @stockholmlife/web generate:icons` (`sharp`): `public/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `src/app/apple-icon.png`, `src/app/icon.svg`.
- `apps/web/public/sw.js`: service worker — caches offline shell and static assets; never caches `/api/*`, `/socket.io`, or non-GET; network-first navigations with `/offline` fallback.
- `apps/web/src/app/sw-register.tsx`: registers `/sw.js` on load in supporting browsers, failure-safe.
- `apps/web/src/app/install-button.tsx`: native install button when `beforeinstallprompt` fires (Android/Chromium); iOS uses Share → Add to Home Screen.
- `apps/web/src/app/offline/page.tsx`: localized offline fallback (EN/SV).
- `layout.tsx`: `viewport-fit=cover`, `themeColor`, `appleWebApp`, `formatDetection`; `globals.css`: safe-area insets, `100dvh`, tap highlight off, `touch-action: manipulation`.
- `next.config.ts`: `Service-Worker-Allowed: /` and no-store cache headers for `/sw.js`; baseline security headers.
- Full PWA polish (install prompt UI beyond native event, Lighthouse audit, caching budget) remains on the M6 checklist.

## 5. Documentation and artifacts produced in M0

- ADRs 001–011, 013–015 marked Accepted 2026-12-15 ("Proceed with default"); ADR-012 (legal entity) remains OPEN; ADR-005 notes once-per-account vs once-per-character parity with Lagos Life.
- `docs/05-reference-lagos-life.md` — reference study, parity checklist, consultation log (M0 entry).
- `docs/analytics.md` — event schema v1 matching `packages/shared/src/analytics.ts`.
- `docs/legal/data-inventory.md`, `docs/legal/cookie-policy.md` — drafts with `[CONTROLLER]` placeholders only.
- `docs/design/wireframes.md` — low-fi wireframes for landing, age gate, account, character creator, birth roll, home choice, phone home, map, chat.
- `content/catalog/` — districts (5), locations (12), travel edges (34), housing tiers (7: 0–6), jobs (12: 4×3 ranks), skills (5), traits (10), dreams (5), game_config (45 keys), config_version 1.
- `docs/runbooks/provisioning.md` — local + Fly/Cloudflare provisioning runbook and blocker list.
- `.github/workflows/ci.yml`, `infra/compose/docker-compose.yml`, `infra/docker/node.Dockerfile`, `infra/fly/{web,realtime,worker}.toml`.
- `README.md` updated: PWA/mobile ground rule, standing Lagos Life consultation rule, doc index, M0 status.

## 6. Items NOT verified / pending external action

| Item | Status | Why |
|------|--------|-----|
| GitHub Actions CI run | **Passed** | Run `49673541709` on `winmican26-cmyk/stockholm-life` `main` (`a820905`): all steps green in 54s — install, bootstrap, migrate as `sl_migrator`, lint/check-rules/typecheck/tests (with Postgres 16 service), web + services build. URL: https://github.com/winmican26-cmyk/stockholm-life/actions/runs/49673541709. Note: non-blocking annotation that v4 GitHub actions target Node 20 and are forced onto Node 24; bump action versions later. |
| Fly.io apps/Postgres/Redis provisioning | **Blocked** | `fly auth whoami` → no access token; no billing/domain control confirmed. |
| Docker image build / compose up | **Not run** | No Docker daemon on workstation. Dockerfile authored and syntax-reviewed only. |
| Staging + production `GET /api/healthz` 200 | **Blocked** | Depends on Fly provisioning and DNS. |
| Legal entity details (ADR-012/Q1) | **Open** | Placeholders in legal drafts; hard blocker at M7. |
| Product review of content catalog | **Pending** | Draft available in `content/catalog/`; review at start of M1/M2. |
| Lagos Life parity at M1+ | **Scheduled** | Standing rule; runbook in `docs/05-reference-lagos-life.md` §3. |

## 7. Local cluster cleanup

The temporary PostgreSQL cluster at `C:\Users\mican\AppData\Local\Temp\opencode\sl-pgtest` was stopped with `pg_ctl stop` and deleted after validation to free disk space; no system PostgreSQL service (port 5432) was modified.
