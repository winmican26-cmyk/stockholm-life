# Runbook: Provisioning (M0)

> Status at M0 close: **local validation complete, external provisioning blocked.** This runbook lists exactly what must be provisioned and the commands/configs prepared in the repo. Do not paste secrets into the repo; use Fly secrets and GitHub environment secrets.

## 1. What exists in the repo

| Artifact | Purpose |
|----------|---------|
| `.github/workflows/ci.yml` | CI: Postgres 16 service → bootstrap roles → migrate → `pnpm check` → `pnpm build` |
| `infra/compose/docker-compose.yml` | Local Postgres 16 + Redis 7 |
| `infra/docker/node.Dockerfile` | One image for `web`, `realtime`, `worker` (`--build-arg APP=...`) |
| `infra/fly/web.toml` | Fly app `stockholmlife-web`, region `arn`, health checks `/api/healthz` + `/api/readyz` |
| `infra/fly/realtime.toml` | Fly app `stockholmlife-realtime`, region `arn`, health check `/healthz` |
| `infra/fly/worker.toml` | Fly app `stockholmlife-worker`, region `arn`, single machine, health check `/healthz` |

## 2. Prerequisites (blocked on founder input)

1. **Fly.io auth:** run `fly auth login` or set `FLY_API_TOKEN` in the shell/CI. (At M0 the CLI reported *no access token available*.)
2. **Legal entity (ADR-012 / Q1):** name, address, org number, privacy/abuse contact emails — needed for legal drafts and launch, not for technical provisioning.
3. **Domain/DNS (Q2):** confirm `stockholmlife.app` (or chosen domain) and Cloudflare access.
4. **Managed Postgres + Redis (EU):** create via Fly Managed Postgres/Fly Redis or an EU provider; capture connection URLs.
5. **GitHub:** push to the agreed remote (given: `https://github.com/winmican26-cmyk/stockholm-life.git`, currently public and empty). Protect `main` (require CI green / PR for non-solo).

## 3. Local verification (works today)

```powershell
# 1. Install + checks
pnpm install --frozen-lockfile
pnpm check
pnpm build

# 2. Start Postgres/Redis (Docker) — or use an existing Postgres 16 on 5432
docker compose -f infra/compose/docker-compose.yml up -d

# 3. Bootstrap roles/database as admin, then migrate as sl_migrator
$env:ADMIN_DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/postgres"
$env:APP_DB_NAME="stockholm_life"
$env:MIGRATOR_PASSWORD="choose-a-local-password"
$env:APP_PASSWORD="choose-a-local-password"
pnpm db:bootstrap
$env:MIGRATOR_DATABASE_URL="postgresql://sl_migrator:choose-a-local-password@127.0.0.1:5432/stockholm_life"
$env:DATABASE_URL="postgresql://sl_app:choose-a-local-password@127.0.0.1:5432/stockholm_life"
pnpm db:migrate
pnpm test   # DB integration tests now run instead of skipping

# 4. Smoke the three processes
pnpm --filter @stockholmlife/web dev       # http://127.0.0.1:3000/api/healthz and /api/readyz
pnpm --filter @stockholmlife/realtime dev  # http://127.0.0.1:3001/healthz
pnpm --filter @stockholmlife/worker dev    # http://127.0.0.1:3002/healthz
```

## 4. Provision Fly.io (requires auth + billing)

Run from the repository root.

```powershell
# Create apps (names are examples; keep region arn = Stockholm)
fly apps create stockholmlife-web
fly apps create stockholmlife-realtime
fly apps create stockholmlife-worker

# Managed Postgres + Redis (EU) — note the resulting URLs
# (Use `fly postgres create --region arn ...` or your EU provider, then:)
fly secrets set -a stockholmlife-web `
  DATABASE_URL="postgresql://sl_app:<pw>@<host>:5432/<db>?sslmode=require" `
  APP_VERSION="<git-sha>" `
  APP_ORIGIN="https://<your-domain>" `
  REDIS_URL="redis://:<pw>@<redis-host>:6379" `
  IP_HASH_PEPPER="<at-least-32-random-chars>" `
  TURNSTILE_SECRET_KEY="<real-production-turnstile-secret>" `
  NEXT_PUBLIC_TURNSTILE_SITE_KEY="<real-production-turnstile-site-key>" `
  HIBP_ENABLED="true" `
  CORS_ORIGIN="https://<your-domain>"
fly secrets set -a stockholmlife-realtime `
  CORS_ORIGIN="https://<your-domain>" `
  REDIS_URL="redis://:<pw>@<redis-host>:6379" `
  APP_VERSION="<git-sha>"
fly secrets set -a stockholmlife-worker `
  DATABASE_URL="postgresql://sl_app:<pw>@<host>:5432/<db>?sslmode=require" `
  APP_VERSION="<git-sha>"

# One-time DB bootstrap + migrations against the managed DB (run from a trusted machine)
$env:ADMIN_DATABASE_URL="postgresql://<admin>@<host>:5432/postgres?sslmode=require"
$env:APP_DB_NAME="stockholm_life"
$env:MIGRATOR_PASSWORD="<strong-password>"
$env:APP_PASSWORD="<strong-password>"
pnpm db:bootstrap
$env:MIGRATOR_DATABASE_URL="postgresql://sl_migrator:<strong-password>@<host>:5432/stockholm_life?sslmode=require"
pnpm db:migrate

# Deploy
fly deploy . --config infra/fly/web.toml
fly deploy . --config infra/fly/realtime.toml
fly deploy . --config infra/fly/worker.toml
```

> The Docker image (`infra/docker/node.Dockerfile`) was authored in M0 but **not built locally** (no Docker daemon on the initial workstation). Expect to validate it on the first authenticated deploy; if `pnpm install --frozen-lockfile` inside Docker needs package build-script approvals, mirror the `allowBuilds` block from `pnpm-workspace.yaml`.

## 5. DNS and TLS (requires Cloudflare access)

- Point apex/`www` → `stockholmlife-web` Fly cert (`fly certs add <domain>`), enable Fly/Cloudflare proxy as appropriate.
- Point realtime host (e.g. `rt.<domain>`) → `stockholmlife-realtime`; set `CORS_ORIGIN` to the web origin.
- Optional staging host (e.g. `staging.<domain>`) → separate Fly apps/DB; add `noindex` (M1+).
- Turnstile site/secret keys: test site `1x00000000000000000000AA` + test secret `1x0000000000000000000000000000000AA` for local/staging (Cloudflare's published always-pass keys); **real production keys only** in the production Fly secrets. With no `TURNSTILE_SECRET_KEY` in production, registration/login fail closed. A production build rejects the test secret unless `TURNSTILE_ALLOW_TEST_SECRET=true` is explicitly set (use this only on staging; never on production).
- `citext` extension: `pnpm db:bootstrap` precreates `CREATE EXTENSION IF NOT EXISTS citext` using the admin connection before roles/privileges. On managed Postgres, the admin connection must be allowed to create trusted extensions (or the provider must precreate `citext` in the target database) before `pnpm db:migrate` runs.
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is inlined at build time, so it must be present as a build argument/env for the image build in production; staging can use the test site key.
- `IP_HASH_PEPPER` must be at least 16 characters; **never rotate it without a plan** because existing `sessions.ip_hash` values become unlinkable (acceptable for hashed security metadata, but document rotation).
- `REDIS_URL` should point at the EU Redis instance so auth rate limits are shared across web instances; without it the app falls back to a per-process limiter (single-instance only, logged as a warning).

## 6. Staging + production acceptance for M0 exit gate

- [x] CI green on the pushed repo — run `49673541709` (https://github.com/winmican26-cmyk/stockholm-life/actions/runs/49673541709).
- [ ] `https://<staging-host>/api/healthz` returns `{"ok":true,...}` with HTTP 200.
- [ ] `https://<staging-host>/api/readyz` returns 200 (DB reachable as `sl_app`).
- [ ] Production placeholder `GET /api/healthz` returns 200.
- [ ] Health checks green on all three Fly apps.

## 7. Current blockers (as of 2026-12-16)

| Blocker | Impact | Unblocks when |
|---------|--------|---------------|
| `fly auth whoami` → no access token | Cannot create Fly apps, Postgres, Redis, deploy staging/prod | Founder runs `fly auth login` / provides `FLY_API_TOKEN` |
| No Docker daemon | Could not build/test the Docker image locally; compose not started | Install/start Docker Desktop or rely on authenticated remote build |
| Domain/DNS control unconfirmed (Q2) | Cannot attach custom domain or Cloudflare | Confirm domain + Cloudflare access |
| GitHub remote | **Resolved at M0 close** — pushed `main` to `winmican26-cmyk/stockholm-life`; CI run `49673541709` green | — |
