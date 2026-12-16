# Analytics — Event Schema v1

ADR-014: cookieless EU analytics (Plausible or equivalent) plus Sentry EU. No cross-site tracking, no ad tech, no session replay, no cookies for analytics. Event names are defined once in `packages/shared/src/analytics.ts` (`FUNNEL_EVENTS`); keep that file and this document in sync.

## Conventions

- **Transport (MVP):** server-side custom event calls to Plausible (or equivalent) from the API route that owns the state change; `landing_viewed` / `play_clicked` may be sent client-side without cookies.
- **Identity:** pseudonymous only. Never send username, email, IP, or message content. Properties use internal IDs or coarse buckets (e.g., `tier`), not PII.
- **Common properties:** `event_version = 1`, `locale` (`sv` or `en`), `surface` (`landing`, `onboarding` or `phone`), `config_version`.
- **No PII:** no raw IP in analytics; Sentry scrubs cookies/passwords; IP hashing is only for security logs (`docs/02` §11).
- **Deduplication:** each event fires at most once per account/character where marked *once*, enforced server-side (same transaction as the state change).

## Funnel events

| Event | Trigger | Fired where | Once? | Extra properties (non-PII) | Target (`docs/03` §7) |
|-------|---------|-------------|-------|----------------------------|-----------------------|
| `landing_viewed` | Landing page rendered | Web client | per page view | `referrer_bucket` | baseline |
| `play_clicked` | Visitor taps Play / install CTA | Web client | per session | `cta` | ≥ 45% CTOR in beta context |
| `age_gate_passed` | 18+ confirmation accepted | Server/client | once per visitor session | — | ≥ 90% of play clicks |
| `signup_started` | Account form opened/submitted first time | Server | once per visitor session | — | — |
| `account_created` | Account + session created | Server | once per account | `has_email` (boolean) | ≥ 60% of age-gate passes |
| `character_created` | Character draft saved (traits + dream valid) | Server | once per account | `trait_count` | ≥ 85% of accounts |
| `birth_rolled` | Birth lottery result persisted | Server | once per character | `outcome` (`privileged` or `hustle`) | ≥ 98% of characters |
| `home_selected` | Lease created | Server | once per character | `tier`, `first_rent_days` | ≥ 90% of rolls |
| `world_entered` | First entry after onboarding complete | Server | once per character | `seconds_since_signup` (bucketed) | ≥ 95% of housed |
| `tutorial_completed` | Tutorial checklist completed | Server | once per character | `seconds_since_world_entered` (bucketed) | ≥ 60% within session |
| `first_shift_completed` | First shift completed (not abandoned) | Server | once per character | `job_slug`, `hours_since_world_entered` (bucketed) | ≥ 50% within 48h |
| `first_rent_invoice_seen` | Housing screen shows first invoice | Server | once per character | — | — |
| `first_rent_paid` | First rent invoice marked paid | Server | once per character | `days_after_move_in` | ≥ 40% within 10 days (directional) |
| `session_return_d1` | First authenticated request on a later Europe/Stockholm calendar day | Server | once per account/day | — | ≥ 25% |

## Operational metrics (not funnel events)

- Time per onboarding step (server timestamps between events).
- Error codes by endpoint (structured logs + Sentry, no PII).
- Socket connect/disconnect rate and Redis errors (realtime logs).
- Median time to first shift, eviction rate in week 1 (target < 15%; tune if > 25%).
- Daily ledger invariant job status (alert on failure).

## Dashboards and alerts (M6–M7)

- Funnel: counts and conversion between each step above, daily and 7-day rolling.
- Alert: `account_created` > 0 while `world_entered` = 0 for 24h → broken onboarding.
- Alert: `error_rate` > 1% of requests over 5 minutes (Sentry).
- Daily digest to founder: funnel counts, activation rate, evictions, open reports.

## Implementation status (M1)

- Events are emitted by `apps/web/src/server/analytics.ts` (`trackFunnelEvent`): always a structured `[analytics]` log line with `event` + `event_version: 1` + non-PII properties, and optionally forwarded server-side to Plausible when `PLAUSIBLE_API_HOST`/`PLAUSIBLE_DOMAIN` are set.
- M1 emits: `landing_viewed` (SSR landing render, `locale`), `signup_started`, `age_gate_passed` and `account_created` (`has_email`) from the successful registration route. Nothing containing username, email, IP or credentials is sent.
- `age_gate_passed` and `signup_started` currently fire together with `account_created` on successful registration; splitting them to the exact client interaction can be refined when the analytics script is wired in M6/M7.

## Change control

Adding/renaming an event requires updating `packages/shared/src/analytics.ts` and this document in the same change. Breaking changes bump `event_version`.
