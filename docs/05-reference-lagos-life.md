# 05 — Reference Study: Lagos Life / Vatar

> **Standing rule:** At every milestone, consult the public Lagos Life (now **Vatar**) product for mechanics inspiration and parity checks. Use it only as a reference for structure and player expectations — **never** copy code, art, audio, copy, UI layouts, names, data, or assets. Every Stockholm Life implementation must be original. Record what was consulted and what we deliberately changed in the log at the end of this document.

- Reference observed: December 2026, public pages only (no account created, no reverse engineering, no scraping behind login).
- Canonical URLs: `https://lagoslife.app` (301 → `https://vatarverse.com/`), `https://vatarverse.com/wiki`, `https://vatarverse.com/about`.
- Operator per public site: Vatar World Nigeria Limited. Stockholm Life is **not affiliated** with them.

---

## 1. What the reference is today

| Item | Observed on public pages | Stockholm Life stance |
|------|--------------------------|-----------------------|
| Pitch | "Vatar is a free multiplayer life game set in real cities." Started as Lagos Life; cities now include Lagos, Port Harcourt, Abuja, Accra, Kumasi, Tema. | Same genre and promise, one city at launch: **Stockholm**. |
| Platforms | Browser + Android + iOS apps | **Browser-first PWA**, installable on Android/iOS/desktop; no native app before launch. |
| Age rating | 13+ on public product | **18+ self-declared gate** from day one (stricter on purpose). |
| Business model | Free with optional in-game purchases and ads | **No payments, top-ups, ads, or real-money gambling in MVP.** Fictional non-withdrawable SEK. |
| Support / contact | `support@vatar.com` | Placeholder until legal entity answered (ADR-012); no reuse of their branding. |
| Wiki / content depth | "Lagos Life Wiki · How to play" — ~89 guides, ~186 places, ~35 careers, handbook version 75 | Our MVP is intentionally smaller: 12 locations, 4 jobs × 3 ranks, 10 traits, 5 dreams, housing tiers 0–6. |
| Live extras | Blog posts incl. "Two Seats" (3D avatar stranger chat), interior decorator career | Text-only social layer in MVP (ADR-009); interior/furniture out of scope until Phase 2. |

---

## 2. Observed mechanics and our equivalent

Observations from the public wiki guides (`/wiki/guide/life-creating-your-account`, `life-creating-your-sim`, `life-needs-moods-and-skills`, `life-jobs-and-careers`) and site pages:

| Reference mechanic | Reference detail (as observed) | Stockholm Life equivalent | Difference / note |
|--------------------|-------------------------------|---------------------------|-------------------|
| Account creation | Username, password, email, date of birth; 13+ | Username + password required; email optional for recovery; 18+ gate; **no DOB stored** | Anonymous-first (ADR-004), stricter age gate |
| Sim creation | Look customization, **exactly 2 traits**, a dream, starting home | Appearance presets, **1–2 traits**, dream, first home | Same shape, original trait/dream catalog |
| Birth lottery | Rolled **once per account**; outcomes include "Nepo" (1 in 5) | Server roll, published **25% Privileged / 75% Hustle**, once per character, no reroll/purchase | Grouping: reference ties to account; ours scoped per character (one character per account) — equivalent in practice; verify at M2 |
| Needs | Six needs 0–100 draining in real time (Hunger, Energy, Fun, Social, Hygiene, Bladder; reference rates around 3–7%/h) | Six needs, same names of concept, calibration drains 3–9%/h, offline floor 15, warning/sickness thresholds | Original tuning from `docs/01` §8 |
| Mood/feelings | Mood/feelings layer on top of needs | Needs + warning states + sickness in MVP; mood layer Phase 2 | Deliberate MVP cut |
| Skills | Skills 0–10 trained through actions | 5 skills 1–10, XP from shifts/practice | Original list |
| Offline progress | Offline catch-up up to ~12h | Lazy drain with floor 15, no hard cap needed | Simpler, less punishing |
| Jobs | Apply via Phone → Jobs; **one 60-minute shift per day**, start window 06:00–22:00; work styles/pop-up tasks; "go automatically" option; degrees boost pay; careers include Tech, Banking, Music, DJ, Nursing | Apply via Phone → Jobs; roster up to 5 days/week; shift resolves as 2–4 min interactive sequence with 3 task prompts; one shift per game day; 4 starter jobs (Barista, Retail, Delivery, Office) with 3 ranks; auto-travel fare | Shorter interactive shift for 5-minute check-in sessions; original jobs and pay tables |
| Education / degrees | School paths, degrees boost pay | Out of MVP (listed as Phase 2) | Deliberate cut |
| Housing / property | Starting home, property system, business | Weekly rent pressure, tiers 0–6, eviction fallback to emergency housing, no buying/hosting in MVP | Our central twist: rent cycle is the core antagonist |
| Money / wallet | Wallet with top-ups (paid currency) | Fictional SEK only, double-entry ledger, bank statement, loan for Hustle path | No top-ups, no real-money value (ADR-006, ADR-010) |
| Getting around | 2D map with modes from "danfo to private jet"; inter-city travel | Original 2D stylized map, 12 locations, walk/bike/SL/taxi; no inter-city travel in MVP | Lighter, mobile-first |
| Social | Chat, friends, crews, elections, safety | Location chat + DMs, report/block, moderation; elections Phase 3; crews/friends Phase 2 | Text-only MVP (ADR-009) |
| Games of chance | Casino, LagosBet, lotto (game money only) | None in MVP; no gambling or betting | Deliberate exclusion |
| Extra content | Two Seats stranger chat, interior decorator career, blogs | Not in MVP; evaluate post-launch based on retention | Deliberate cut |

---

## 3. Parity checklist (for milestone reviews)

At the end of each milestone, check the reference's public surface for anything that changes player expectations; record the result in the log. Do **not** copy content — only verify we have an intentional answer.

- [x] **M1:** Reference signup/age gate wording and friction points — does our email-less flow beat it without confusing new users? (Reference requires email + DOB.) *Reviewed 2026-12-16: our flow removes required email, DOB and real name, adds 18+ gate, and resumes progress; recovery warning for email-less accounts stays in onboarding copy (see §5).*
- [ ] **M2:** Birth lottery presentation (odds shown before rolling?), trait/dream selection clarity, simulator creation length.
- [ ] **M3:** Needs readability on mobile, offline catch-up explanation, map navigation and travel confirmation.
- [ ] **M4:** Job discovery, application → roster → shift flow, pay transparency, shift length vs. session shape.
- [ ] **M5:** Rent/eviction fairness messaging and recovery path; bank statement legibility.
- [ ] **M6:** PWA install flow on Android/iOS, chat safety controls, language switch, onboarding polish.
- [ ] **M7:** Public trust surface (legal pages, safety reporting, support contact) and any new mechanics worth a post-MVP note.
- [ ] **M8:** Live public city list and feature notes; confirm no accidental visual or verbal imitation before announcements.

---

## 4. Open parity questions to resolve

1. **Birth lottery scope:** reference rolls once per account; our docs say once per character. Since MVP has one character per account, behaviour matches; confirm ADR-005 wording at M2. *(Owner: product, M2)*
2. **Shift duration:** reference 60-minute shift vs. our 2–4 minute interactive sequence. Keep ours for MVP; revisit if beta players say shifts feel too short. *(Owner: product, after beta)*
3. **Email requirement:** reference requires email; we do not. Monitor recovery confusion in UAT and keep the recovery warning prominent. *(Owner: UX, M1/M6)*

---

## 5. Consultation log

| Date | Milestone | Sources consulted | Outcome |
|------|-----------|-------------------|---------|
| 2026-12-15 | M0 | `lagoslife.app` (redirect), `vatarverse.com`, `/wiki`, `/about`, selected wiki guides (`life-creating-your-account`, `life-creating-your-sim`, `life-needs-moods-and-skills`, `life-jobs-and-careers`), wiki category pages and blog index | Captured in §1–§2. Confirmed structural parallel (needs, jobs, city, birth lottery) and deliberate differences (18+, no email requirement, no payments/gambling, PWA-first, rent pressure). Flagged birth-lottery scope and shift length for later milestones. |
| 2026-12-16 | M1 | Vatar wiki guide `/wiki/guide/life-creating-your-account` (re-read for signup wording and validation limits) | Reference flow: title screen → Start a new life → Create account; name (≤24 chars), username (3–20 letters/numbers/full stops), password (≥8), **required** email and date of birth; login screen offers a support ticket instead of self-serve password reset; note that sending money is limited for 24h after a password change. Our M1 keeps the same low-friction single-screen shape but is stricter on age (18+ self-declaration, no DOB stored), stricter on passwords (≥10 chars, common/breached check, username check), allows anonymous email-less accounts with optional recovery email, adds Origin CSRF checks, Turnstile and Redis rate limits, and resumes onboarding by `onboarding_step`. Support-ticket recovery and the 24h transfer limit (post-MVP payments) are recorded as M7/payment follow-ups. |
