# Stockholm Life

Browser-first, 18+, free-to-play multiplayer life simulation set in a persistent, shared, stylized Stockholm.

**Status:** Planning baseline complete. No application code exists in this workspace yet.

## Read these in order

| # | Document | What it answers |
|---|----------|-----------------|
| 1 | [docs/01-product-summary.md](docs/01-product-summary.md) | Enhanced product definition: every system, concrete launch numbers, MVP boundary |
| 2 | [docs/02-technical-foundation.md](docs/02-technical-foundation.md) | Architecture, data model, server-authoritative rules, security, privacy, ops |
| 3 | [docs/03-plan-to-first-player.md](docs/03-plan-to-first-player.md) | Phased plan from empty repo to the first anonymous player registered and playing |
| 4 | [docs/04-decisions-and-open-questions.md](docs/04-decisions-and-open-questions.md) | Decision log (proposed ADRs) and what the founder still needs to decide |

## The milestone in one sentence

> A non-team visitor lands on the production URL, passes the 18+ gate, creates an account with only a username and password, builds a character, rolls the birth lottery, moves into a first home, completes a paid shift, manages their needs, and sees their weekly rent schedule — all unaided, on a phone, with legal pages, moderation, observability, and backups live.

## Ground rules for everyone working on this project

1. **Mechanics-inspired, never copied.** Lagos Life is a reference for genre and structure. All code, art, copy, names, economy tuning, and data in Stockholm Life must be original. No assets, text, or source lifted from lagoslife.app.
2. **Server-authoritative.** Money, time, needs, presence, rent, and (later) elections are decided only on the server. The client sends intent, never outcomes.
3. **Anonymous-first.** A player must be able to register and play without giving an email address or real identity. Email is optional and used only for recovery.
4. **Fictional money only.** In-game SEK has no real-world value and cannot be withdrawn. No payments are taken during the MVP.
5. **EU by default.** Data lives in the EU, GDPR applies from day one, 18+ gate from day one.
6. **Docs are the source of truth.** When a decision changes, update `docs/04-decisions-and-open-questions.md` and the affected documents in the same change.

## Provisional numbers

All SEK amounts, drain rates, odds, rent days, and pay figures in the docs are **calibration defaults** stored in configuration, not hard-coded constants. They are tuned after the private beta. Changing them must not require schema rewrites.
