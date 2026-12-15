# 04 — Decisions and Open Questions

> The decision log records what was decided for the MVP and why. "Proposed" decisions are defaults used by the plan until the founder confirms or overrides them. Update this file whenever a decision changes.

---

## 1. Decision log (ADRs)

### ADR-001 — Mechanics-inspired, original implementation
**Status:** Accepted principle
**Decision:** Stockholm Life takes genre structure and loop parallels from Lagos Life only. All code, art, audio, copy, names, data, and tuning are original. No assets or text from lagoslife.app or its owners are used.
**Consequences:** Slower content creation than copying, but legally defensible and brand-distinct. Trademark clearance for the name is still required before public launch.

### ADR-002 — Technology stack
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** TypeScript monorepo (pnpm): `apps/web` (Next.js App Router PWA, REST Route Handlers, Zod), `apps/realtime` (Socket.IO + Redis adapter), `apps/worker` (cron jobs), `packages/game-core` (pure domain), `packages/db` (Drizzle + Postgres 16), Redis 7. Hosted on Fly.io region `arn` (Stockholm) with managed Postgres and Redis in the EU; Cloudflare in front.
**Rationale:** One language, strong typing end to end, deterministic domain core, low ops burden, EU latency/data residency, predictable low cost.
**Revisit if:** Founder already has a preferred platform, or hosting cost/latency proves worse than expected at load test.

### ADR-003 — Time model
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Real Europe/Stockholm calendar (1 real day = 1 game day). Needs drain in real time with an offline floor of 15. Shifts resolve as 2–4 minute interactive sequences on a rostered day (one per day). Sleep fully restores only in the 22:00–08:00 window once per day. Tests and staging use an injected `Clock` with optional `TIME_SCALE`; production locks scale to 1.
**Rationale:** Asynchronous, timezone-friendly check-in gameplay; rent and routines map to real life; no waiting for artificial timers; testable without waiting days.
**Revisit if:** Beta feedback shows needs drain too fast/slow or shifts feel disconnected from the clock.

### ADR-004 — Anonymous-first accounts
**Status:** Accepted 2026-12-15 (founder: "Proceed with default"; revisit at milestone if needed)
**Decision:** Username + password only is required. Email is optional and used only for recovery; no social login, phone, or real identity at MVP. Turnstile + rate limits + Argon2id + breached-password check protect the flow. Recovery warning is shown before account creation.
**Rationale:** Lowest-friction registration; matches the milestone target; minimizes personal data under GDPR.
**Consequences:** Forgotten passwords without email are unrecoverable (accepted, clearly disclosed). Bot protection must be solid because barriers are low.

### ADR-005 — Birth lottery
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** One-time server-side roll with published odds of 25% Privileged / 75% Hustle, no reroll, no purchase. Starting packages are calibrated so both paths can house themselves on day one and reach break-even within 14 game days. Scope: once per character; because MVP has one character per account, this behaves identically to the Lagos Life reference's once-per-account roll (re-confirm at M2 and before multi-character support).
**Rationale:** Preserves the "birth lottery" tension while keeping outcomes transparent and non-pay-to-win.
**Revisit if:** Beta data shows one path is strictly worse at day 14.

### ADR-006 — Double-entry ledger, no P2P transfers or top-ups in MVP
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** All money moves through balanced double-entry ledger transactions in integer öre. No player-to-player transfers, no real-money top-ups, and no tradable items before the first player.
**Rationale:** Integrity, auditability, and low abuse surface. P2P and payments each need dedicated anti-fraud and legal work.
**Revisit:** Phase 2 decision after launch retention data.

### ADR-007 — Rent rules
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Rent due Sunday 20:00 Europe/Stockholm; first rent due no sooner than 7 days after move-in; invoices issued 72h ahead; reminders T−48h and T−2h; 48h grace; 300 SEK late fee; eviction to Tier 0 emergency housing 24h after grace ends; eviction flag blocks Tier 6+ for 3 game days; never deletes character or job.
**Rationale:** Strong weekly pressure with a humane, recoverable failure state.
**Revisit if:** Beta eviction rate exceeds 25% in week one.

### ADR-008 — 2D stylized map for MVP
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Original 2D stylized map (illustrated districts + pins) with 5 aggregated districts and 12 locations. No Three.js or 3D city in the MVP.
**Rationale:** Much faster to build and lighter on mobile; the shared-city feel comes primarily from presence, chat, and systems, not rendering tech.
**Revisit:** Phase 3/4 visual upgrade if retention justifies it.

### ADR-009 — Text-only social layer in MVP
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Presence, location chat rooms, and DMs are text-only (max 280 chars, rate-limited, filtered, 30-day retention) with report/block and admin moderation. No images, voice notes, streaming, or dating features before the first player.
**Rationale:** Moderation load and safety risk stay manageable at launch.

### ADR-010 — No monetization in MVP
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** No payments, top-ups, subscriptions, ads, or sponsored placements before the first anonymous player.
**Rationale:** Focus, legal simplicity, and player trust. Terms already state SEK is fictional and non-withdrawable.

### ADR-011 — Languages at launch
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** English and Swedish at public launch; default locale Swedish; all strings externalized from day one. If capacity slips, English may open first only with explicit founder acceptance and SV marked "beta".
**Rationale:** Local authenticity for Stockholm players plus accessibility for the wider audience.

### ADR-012 — Legal entity and data controller
**Status:** OPEN — founder input required
**Decision:** TBD. Terms/Privacy must name the legal entity, registered address, organisation number (if applicable), contact email, and governing law.
**Default if unanswered:** Placeholders in drafts only; production launch stays blocked on this item.

### ADR-013 — Private beta gating
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Invite code required during private beta, toggleable via feature flag; gate removed at M8. Invite codes are managed in admin console and tracked for funnel attribution.

### ADR-014 — Analytics and consent
**Status:** Accepted 2026-12-15 (founder: "Proceed with default")
**Decision:** Cookieless EU analytics (Plausible or equivalent) for page/funnel events + Sentry EU for errors. Only strictly necessary first-party cookies (session) → no cookie consent banner required at MVP; Cookie Notice still published. No ad tech, no cross-site tracking, no session replay in MVP.
**Rationale:** GDPR-simple, low cost, minimal consent friction. Revisit if richer product analytics become necessary (then add a consent banner).

### ADR-015 — Invite/account hardening of onboarding
**Status:** Accepted 2026-12-15 (founder: "Proceed with default"; revisit at milestone if needed)
**Decision:** Incomplete onboarding accounts are purged after 30 days. Account deletion is self-service with 30-day grace and anonymization of ledger/chat as described in the technical foundation.

---

## 2. Open questions for the founder

Each question lists why it matters, the default the plan uses if unanswered, and the milestone by which it is needed.

| # | Question | Why it matters | Default if unanswered | Needed by |
|---|----------|----------------|-----------------------|-----------|
| Q1 | What is the legal entity (name, org number, address, country), and who is the data controller? | Required in Terms, Privacy Policy, DSA contact, invoices later | Placeholders in drafts; launch blocked | M0 for drafts; **M7 hard** |
| Q2 | Does the founder control DNS/domain for `stockholmlife.app` (or preferred domain), and is the name final? | Hosting, email sender, branding, trademark check | Assume available and purchase/point DNS at M0 | M0 |
| Q3 | Team size, weekly hours, and target launch date? | Determines schedule scenario and cut decisions | Assume 2–3 builders, 8 weeks, hard scope | M0 |
| Q4 | Monthly infrastructure budget cap before launch? | Hosting/analytics choices | Assume ≤ €100/month | M0 |
| Q5 | Any existing preferences/accounts for stack or hosting (e.g., Vercel, Supabase, AWS)? | May change ADR-002 cheaply now, expensively later | Assume none; use ADR-002 defaults | M0 |
| Q6 | English-first or Swedish-first UI; is bilingual launch required? | Copy workload and UAT | EN + SV at launch, SV default | M2 for copy; M6 hard |
| Q7 | Is self-declared 18+ acceptable at MVP, or is stricter age assurance required from day one? | Legal risk, registration friction, vendor cost | Self-declared gate; revisit at payments | M1 |
| Q8 | Payment/top-up timeline? | Legal pipeline, age assurance, payment provider lead time | Post-first-player (Phase 2+) | Post-M8 |
| Q9 | Should the team sign a legal review for policies before opening, or accept an at-risk waiver? | GDPR/DSA/consumer-law exposure | Draft + founder review; launch checklist requires signed waiver if no external review | M7 |
| Q10 | Sender email address for recovery (e.g., `no-reply@stockholmlife.app`) and monitoring inbox for abuse? | Recovery flow and DSA contact | Configure at M6; disable recovery emails until verified | M6 |
| Q11 | Any legal or business constraints from using Lagos Life as a public reference (e.g., public statements, comparisons)? | Communications and IP posture | Keep public messaging focused on Stockholm Life, not "clone of X" | Before launch announcements |
| Q12 | Who is on call for abuse/reports in the first 72 hours and what is the response SLA? | Trust & safety readiness | Founder monitors inbox twice daily; 2h target launch day | M8 |

---

## 3. Assumptions register (what we will proceed on if no answer arrives)

1. The founder wants a production-quality but lean MVP, not a throwaway prototype.
2. All numbers in `01-product-summary.md` are tunable calibration defaults; changing them is not a scope change.
3. No external design or legal team is assumed; AI agents and the founder cover drafting, with legal review flagged where professional input is required.
4. No payments, no P2P transfers, and no third-party integrations beyond hosting, analytics, error tracking, Turnstile, and optional email in the MVP.
5. The first public audience is small and invited through founder channels, not a paid campaign.
