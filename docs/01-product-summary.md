# 01 — Stockholm Life: Enhanced Product Summary

> Status: Baseline for the first-anonymous-player milestone. Numbers marked *(calibration)* are configurable defaults, not hard-coded constants.

---

## 1. Executive summary

**Stockholm Life** is a free-to-play, 18+, browser-first multiplayer life simulation set in a persistent, shared, stylized Stockholm. Players create a character, go through a birth lottery, rent a first home, manage six real-time needs, work shifts for fictional SEK, build skills and careers, socialize in a city where other real players are present, and eventually participate in elections and city life.

- **Genre:** Multiplayer life sim — The Sims-style needs and progression inside one shared, persistent city, with light civic simulation.
- **Platform:** Progressive Web App (PWA), mobile-first, playable from any modern browser at `stockholmlife.app`; installable to the home screen. No mandatory native download.
- **Session shape:** 3–10 minutes, 1–3 sessions per day. The world keeps running between sessions.
- **Business model (later):** Free core play; optional purchase of fictional SEK (non-withdrawable) and in-game placements for brands and artists. **No payments are taken in the MVP.**
- **Relationship to Lagos Life:** Direct structural parallel — same loop, systems, and shared-city design — relocated to Stockholm with original Swedish cultural, geographic, economic, and social equivalents.

---

## 2. IP and originality position

| Rule | Detail |
|------|--------|
| What we take | Genre conventions and structural parallels (needs, rent pressure, shared city, in-game phone, birth lottery). |
| What we never take | Source code, art, audio, copy, UI layouts, logos, player data, or brand assets from Lagos Life or any other game. |
| What we build | Original Stockholm identity: districts, venues (fictionalized or clearly original names), Swedish-flavored traits, copy in English and Swedish, original tuning. |
| Third-party marks | Real company names (e.g., ICA, SL) are used only as generic cultural references where legally safe; prefer original venue names. A trademark clearance check for "Stockholm Life" is required before public launch. |

---

## 3. Design pillars

1. **One city, really shared.** Every player is in the same persistent Stockholm instance and can see other real players at the same location in real time.
2. **Everyday Swedish pressure, not fantasy.** Rent on Sunday, fika, winter darkness, SL fares, student loans, outer-suburb vs inner-city postcodes — stakes are mundane and therefore relatable.
3. **Solo-viable, better together.** The full loop must be playable and enjoyable with zero other players online; multiplayer makes it richer, never required to progress.
4. **Five-minute check-ins.** Players get something meaningful done quickly: eat, work a shift, pay rent, apply for a job, meet someone.
5. **Fair, finite free-to-play.** No pay-to-win, no loot boxes, no real-money cash-out, no gambling with real money. Spending money later only saves time or adds cosmetic/status variety.

---

## 4. Audience, platform, and language

| Item | Decision for MVP |
|------|------------------|
| Audience | Adults 18+ in Sweden and the Nordics, plus English-speaking life-sim fans. |
| Age gate | Self-declared 18+ gate before registration. Under-18 users are blocked. Stricter verification is re-evaluated if payments launch. |
| Devices | Mobile-first (iOS Safari, Android Chrome); full desktop support. |
| PWA | Installable manifest, offline shell for the landing/error state, full-screen standalone display. Full offline play is not supported. |
| Languages | English and Swedish at public launch. All strings externalized from day one; default locale Swedish, switchable in-app. |
| Accessibility | WCAG 2.2 AA target for onboarding and core phone screens: contrast, focus states, touch targets ≥ 44 px, reduced-motion support. |

---

## 5. Time model and session cadence

The single source of truth for time is the server clock, displayed in **Europe/Stockholm**.

| System | Rule |
|--------|------|
| World calendar | Real time. 1 real day = 1 game day. |
| Needs | Drain continuously in real time (rates in §8); computed lazily by the server from the last update. |
| Offline drain | Needs keep draining while offline but stop at a floor of 15 so a returning player never logs in to a death spiral. |
| Work shift | Rostered on a chosen day. On a rostered day a "Go to work" action is available; starting it resolves the shift as a 2–4 minute interactive sequence. One shift per game day. |
| Rent | Due weekly on **Sunday 20:00 Europe/Stockholm**. First rent is never due sooner than 7 days after move-in. |
| Sleep | Full energy restore available in the night window 22:00–08:00 once per game day; a short nap can be taken once per day at any time for partial restore. |
| Test/staging | A `TIME_SCALE` setting exists only in staging and tests. Domain logic takes an injected `Clock` and never calls wall-clock time directly. |

---

## 6. Onboarding funnel (the first-player journey)

Each step is resumable server-side; abandoning onboarding never loses the username. Incomplete accounts are purged after 30 days.

| Step | Screen | What the player does | What the server does | Target drop-off |
|------|--------|----------------------|----------------------|-----------------|
| 0 | Landing page | Reads the pitch, sees "Free · 18+ · Plays in your browser" | Server-renders fast landing; records `landing_viewed` | — |
| 1 | Age gate | Confirms they are 18+ | Records `age_gate_passed_at` and policy version. No date of birth stored. | < 20% |
| 2 | Account | Chooses username, password; email field is optional and labelled "only for account recovery" | Validates username uniqueness and content rules, checks password against breach lists, runs bot check, hashes with Argon2id, creates session | < 30% |
| 3 | Character creator | Picks gender, skin tone, hairstyle, hair colour, body preset, starting outfit, display name, 1–2 traits, lifetime dream | Validates and stores character draft | < 10% |
| 4 | Birth lottery | Sees the odds, taps once to roll | Server-side cryptographic RNG decides Privileged vs Hustle, applies the starting package exactly once | < 2% |
| 5 | First home | Compares eligible housing tiers, sees rent, move-in cost and cash left after move-in; confirms a lease | Creates lease and invoices, posts double-entry ledger transactions (move-in cost, starting cash, optional loan) | < 10% |
| 6 | Guided first steps | Checks off: eat at home → open phone → travel somewhere → apply for a starter job → complete first shift | Tutorial checklist state, small completion reward *(calibration: 500 SEK)* | < 25% |
| 7 | Enter world | Spawns at home; presence visible; phone opens | Marks character active, opens socket presence, emits `world_entered` | — |

**Registration field rules**

- Username: 3–20 characters, letters/digits/underscore, case-insensitive unique, reserved-name list, profanity filter (EN + SV).
- Password: minimum 10 characters, checked against a breached-password list (k-anonymity range API or bundled list), Argon2id hash.
- Email: optional; format-validated; only used for recovery; unverified email cannot be used for anything else.
- Display name (character name): 2–24 characters, content-filtered, not required to be unique.
- Bot protection: Cloudflare Turnstile (or equivalent) on registration plus IP-based rate limits.

**Recovery warning:** because email is optional, the account screen must clearly state that without an email a forgotten password cannot be recovered. This is an accepted trade-off for anonymous-first play.

---

## 7. Character systems

### 7.1 Traits (pick 1–2, permanent)

*(Effects are calibration; total bonuses are deliberately modest.)*

| Trait (EN / SV) | Effect |
|-----------------|--------|
| Hustler / Entreprenör | +10% work XP; +5% pay on gig jobs |
| Fika-lover / Fikavän | Hunger drains 15% slower; fika restores +10 extra Fun |
| Nightlife / Nattuggla | Fun and Social restore +15% at nightlife venues; Hygiene drains 10% faster |
| Gym rat / Friluftsliv | Energy drains 10% slower; Fitness XP +15% |
| Smooth talker / Charmer | Charisma XP +10%; +5% pay in customer-facing jobs |
| Lazy bone / Latmask | Energy drains 15% slower; work XP −10% |
| Clean / Hygienisk | Hygiene drains 15% slower |
| Night owl / Nattmänniska | Energy drains 20% slower between 22:00 and 04:00 |
| Tech bro/sis / Startup | Tech XP +10% |
| Musical / Kultur | Culture XP +10%; Fun restores +15% at cultural venues |

### 7.2 Lifetime dreams (pick 1)

Each dream defines three long-term milestones shown on the profile. The MVP stores the dream and shows it; milestone tracking is wired for milestones that exist in the MVP (e.g., reaching rank 2 in any job) and completed in Phase 2.

1. **Direktör** — reach the top of any career ladder.
2. **Stockholm Landlord** — build a property portfolio.
3. **Kulturstjärna** — become a music/culture star.
4. **Unicorn Founder** — build a tech company.
5. **Kommunalråd** — win political office and shape the city.

### 7.3 Birth lottery and starting packages

- Rolled **once** on the server with a transparent, published probability: **Privileged 25% / Hustle 75%** *(calibration)*.
- The odds are shown before the roll. No reroll, no purchase, no influence.
- Both paths must be able to secure housing on day one and reach break-even within 14 game days.

| | Privileged ("Nepo" parallel) | Hustle ("Lapo" parallel) |
|---|---|---|
| Starting cash | 15,000 SEK *(calibration)* | 4,000 SEK *(calibration)* |
| Debt | None | 10,000 SEK relocation/study loan, 0% interest; 10% of each shift's gross pay auto-repays; remaining balance due on day 90 *(calibration)* |
| Housing edge | Move-in cost 1.5× weekly rent instead of 3×; income reference waived on first lease | Can rent any tier they can afford at standard move-in cost |
| Work edge | One-time family job lead: instant hire at one starter job | None needed — starter jobs are open to all |
| Example start | Tier 4 inner-suburb starter at 2,800/wk → move-in 4,200 → 10,800 SEK left | Tier 1 shared room at 900/wk → move-in 2,700 → 1,300 SEK left, tight first week |

---

## 8. Needs system

Six bars, 0–100. Starting values after character creation: 80 each.

| Need | Drain per real hour *(calibration)* | Typical restore |
|------|--------------------------------------|-----------------|
| Hunger | 4.0 | Home-cooked meal (60 SEK → +65), delivery (140 SEK → +70), fika (85 SEK → +35 Hunger, +25 Fun), restaurant |
| Energy | 6.0 while awake | Full night's sleep +100 (night window only); nap +25 (once per day); energy drink +15 |
| Fun | 3.0 | Relax at home, venues, park, entertainment |
| Social | 3.0 | Chat/DM, meeting players at locations, venues |
| Hygiene | 5.0 | Shower at home +70 (15-minute cooldown) |
| Bladder | 9.0 | Toilet +100 (no cost) |

**Rules**

- Offline drain stops at a floor of 15.
- Below 25: warning state in the UI; shift pay and XP multiplied by 0.75 while Hunger or Energy is below 25.
- At 0 for 2+ hours: character becomes **sick** — cannot work until recovered via sleep + medicine (150 SEK) or a clinic visit (500 SEK, instant recovery). Sickness is never fatal and never deletes progress.
- Some actions have stat prerequisites (e.g., gym requires Energy ≥ 30).
- The client never computes final values; it renders server-computed needs returned on every state read.

---

## 9. Economy and banking

- **Currency:** fictional Swedish kronor (SEK). Stored internally as integer **öre** (1 SEK = 100 öre) to avoid floating-point errors. No real-world value; cannot be deposited, withdrawn, or cashed out.
- **Bookkeeping:** every balance change is a double-entry ledger transaction across system accounts (city treasury, employer, landlord, shop, loan book) and the player's account. Sum of all entries in a transaction is always zero. No player cash balance can go below zero; the loan is tracked as a liability on its own account.
- **Sources (MVP):** starting grant, shift pay, tutorial completion reward.
- **Sinks (MVP):** rent, move-in costs, groceries/meals, transport fares, medicine/clinic, late fees, loan auto-repayment.
- **No P2P transfers and no top-ups in the MVP.** P2P transfers arrive in Phase 2 only with anti-abuse controls (velocity limits, new-account holds, trade monitoring). Top-ups arrive only after legal review (consumer law, VAT, distance-selling rules).
- **Bank app (MVP):** balance, transaction list with plain-language descriptions, upcoming rent, loan balance if any.
- **Anti-abuse:** all amounts and prices come from server catalogs; transactions are idempotent; anomalies (negative balances attempted, impossible incomes) raise alerts and can freeze a account pending review.

---

## 10. Housing system

Provisional tiers *(all calibration)*. Move-in cost = 3× weekly rent unless stated. "Income reference" = trailing 7-day verified shift earnings ≥ 3× weekly rent. Tiers marked "start" are open to a new Hustle without an income reference.

| Tier | Name | Example areas | Weekly rent | Move-in | Capacity | Access |
|------|------|---------------|-------------|---------|----------|--------|
| 0 | Emergency housing | City shelter | 0 | 0 | 1 | Automatic fallback after eviction; sleep restores only 60; no hosting, no home-cooked meals |
| 1 | Shared room (inneboende) | Rinkeby, Tensta, Skärholmen, Husby | 900 | 2,700 | 1 guest | Start |
| 2 | Student corridor room | Campus areas | 1,100 | 3,300 | 1 guest | Start |
| 3 | Outer-suburb 1-room | Rinkeby, Tensta, Skärholmen, Husby, Järva | 1,800 | 5,400 | 2 guests | Start |
| 4 | Inner-suburb starter apartment / Södermalm shared | Vasastan starter, Södermalm | 2,800 | 8,400 → **4,200 Privileged** | 2 guests | Start with Privileged edge; otherwise income reference |
| 5 | Södermalm / Kungsholmen 2-room | Södermalm, Kungsholmen | 3,800 | 11,400 | 3 guests | Income reference |
| 6 | Östermalm / premium Vasastan | Östermalm, Vasastan | 5,500 | 16,500 | 3 guests | Income reference + no eviction flag |
| 7 | Waterfront / villa | Djurgården-adjacent, Saltsjöbaden | 9,500 | 28,500 | 5 guests | Phase 2 (purchase or premium lease) |

**Rent rules**

- Rent is due **Sunday 20:00 Europe/Stockholm** (payday culture anchor; chosen for weekly pressure).
- Invoices are generated 72 hours ahead. Reminders at T−48h and T−2h in the phone and in-app feed.
- **First rent** due date = the first Sunday 20:00 that is at least 7 days after lease start.
- **Grace period:** 48 hours (until Tuesday 20:00). After that a 300 SEK late fee applies and the lease becomes delinquent.
- **Eviction:** if still unpaid 24 hours after the grace period, the lease ends and the character moves to Tier 0 emergency housing. An eviction flag blocks Tier 6+ for 3 game days. Re-leasing requires paying move-in costs and clearing the late fee. Eviction never deletes the character, items, or job.
- Missing rent is the central pressure of the game, but there is always a path back.
- Power/heating outages and winter cold are seasonal flavor events (Phase 2), with mild gameplay effects only.

---

## 11. Jobs and careers

**MVP starter jobs (4 jobs × 3 ranks; full game has many careers with 5 ranks).** On a rostered day, "Go to work" is available; the shift takes 2–4 minutes real time and ends with pay, XP and reliability update. A missed rostered shift costs no pay and reduces reliability (blocks promotion). Max 3 active job applications; max 1 shift per game day across all jobs.

| Job | Skill | Shift / energy cost | Rank 1 pay | Rank 2 pay | Rank 3 pay |
|-----|-------|---------------------|-----------|-----------|-----------|
| Barista — "Fika & Bageri" | Charisma | −12 Energy | 1,050 | 1,250 | 1,500 |
| Retail assistant — "Butik" | Charisma | −12 Energy | 1,000 | 1,200 | 1,450 |
| Delivery rider — "Bud" | Fitness | −20 Energy | 1,150 | 1,350 | 1,600 |
| Office support — "Kontor" | Tech | −12 Energy | 1,200 | 1,400 | 1,650 |

*(All figures calibration; paid in SEK per completed shift. Hustle loan auto-repays 10% of gross.)*

- **Hiring (MVP):** apply, instantly hired if the job has an open slot and the character has no incompatible active employment. The Privileged family lead auto-hires once.
- **Promotion:** Rank 2 at skill level 3 + 3 completed shifts + reliability ≥ 90%; Rank 3 at skill level 6 + 8 completed shifts + reliability ≥ 90%.
- **Roster:** on the Jobs screen, pick up to 5 shifts per game week (Mon–Sun). Roster locks at 20:00 the evening before.
- **Abandoning a started shift** pays 50% and costs the full energy.

**Full-game career list (all Phase 2+, except the four above):** Tech/startup, banking/finance, healthcare, teaching, hospitality/chef, culture/music/creative, transport/SL-related, public sector, real estate, content creation, fitness/outdoor guide, plus side hustles (kiosk, delivery business, small shop, property investment).

---

## 12. Skills

| Skill | Grown by | Gates |
|-------|----------|-------|
| Charisma | Customer-facing shifts, social practice | Barista, retail, politics (later) |
| Tech | Office shifts, coding practice | Office jobs, startup paths (later) |
| Fitness | Delivery shifts, gym, outdoor activity | Delivery ranking, fitness jobs (later) |
| Culture | Cultural venues, creative practice | Music/culture careers (later) |
| Finance | Finance practice, courses (later) | Banking/property (later) |

Skills level 1–10 in the MVP (XP curve tunable); level-ups are server-computed and shown as a phone notification.

---

## 13. Map, locations, and travel

**MVP map:** stylized 2D map (original illustration; no Three.js in the MVP) covering **5 districts** — City/Norrmalm, Södermalm, Vasastan/Kungsholmen, Östermalm, and Outer suburbs (Rinkeby/Tensta/Skärholmen/Husby aggregated). Players see pins, their own location, and live "N players here" badges.

**MVP locations (12, original or generic names):** Home (per player), Fika & Bageri (café, Barista job), Matbutik (groceries), Saluhall (restaurant), Söderklubben (nightlife), Gym & Friluftsgård, T-Centralen (transport hub), Kontor (office job), Butik (retail job), Budcentral (delivery depot), Vårdcentral (clinic), Kungsträdgården / Djurgården park. City Hall / polling station is visible as a "coming soon" landmark for the civic layer.

**Travel modes:** walk (free), bicycle (free; 20 SEK city-bike hire if not owned later), SL metro/bus (flat 39 SEK per trip in the MVP), taxi (80–150 SEK depending on route). Travel resolves with a short 3–15 second animation; fare and arrival are server-validated. Traveling across the city to reach a workplace costs money, which is part of the rent math.

**Later map content:** full district set (Djurgården, Östermalm luxury, Gamla Stan, etc.), universities, hospitals, police/court, museums and theatres, music venues, airport, second city (Göteborg, Malmö).

---

## 14. In-game phone (central hub)

| App | MVP | Later phases |
|-----|-----|--------------|
| Home / Needs | ✅ six bars, quick actions | — |
| Map | ✅ 12 locations, travel, presence, location chat | More districts and venues |
| Jobs | ✅ 4 starter jobs, applications, roster, shift | Full career ladders, side businesses |
| Bank | ✅ balance, statement, upcoming rent, loan | P2P transfers, investments, top-ups, taxes |
| Housing | ✅ current lease, rent due, invoice pay, move tiers | Furniture/buy mode, property purchase, hosting |
| Messages | ✅ DMs and notifications | Group chats, voice notes |
| City Feed (News) | ✅ editorial + system notices + rent reminders | Events, weather, player news |
| Profile & Settings | ✅ character, dream, traits, language, account, delete/export | Leaderboards, reputation |
| Invite / referral | ✅ invite code field | Referral rewards, friend graph |
| Boutique, food delivery, ride booking, vehicles, leaderboards, elections/government, mini-games, live/social, betting, businesses, furniture | ❌ | Phased (see §21) |

---

## 15. Social and multiplayer

- **Presence:** live count and list of players at each location; updates over WebSocket, authenticated by session cookie. Presence is scoped to the single Stockholm world instance.
- **Chat (MVP, text only):** a location room for each location plus 1:1 DMs. No images, voice notes, or live streaming in the MVP (keeps moderation tractable).
- **Message rules:** max 280 characters, server-side rate limits (bursts and per-minute), link stripping for new accounts, profanity filter (EN + SV), 30-day retention.
- **Safety controls:** block, mute, report (with reason), admin report queue, mute/shadow-mute/ban actions with audit log, community guidelines in EN + SV.
- **Identity:** players see character display names and usernames (≥ 3 chars) — never emails or account data.
- **Phase 2+:** parties, friendships, relationships, dating, marriage, groups, reputation/street status, gifts, events, shared housing.

---

## 16. Politics and civic layer (Phase 3)

- Regular elections (initially weekly) for **Kommunalråd / Mayor** and a small council.
- Players register as candidates, campaign at locations, and spend SEK from their own balance on campaign activities.
- Voting happens in person at the City Hall polling location during the voting window.
- Winners receive a stipend and can enact **temporary policy modifiers** (e.g., subsidized SL fares, cheaper food, longer rent grace) with visible city-wide effects and expiry dates.
- Server-authoritative voting, rate-limited one vote per character per election, results audited and published in the City Feed.

---

## 17. Crime and risk (Phase 3+)

- Light, fictional risk activities with server-resolved success odds and consequences: fines, short jail time, lawyer fees, reputation loss.
- No graphic content; no instructions for real-world crime; no gambling with real money.
- Not part of the MVP.

---

## 18. Seasonality, weather, and events (Phase 2+)

- Midsummer, Lucia, winter cold (mild energy/outage effects), summer in Djurgården, plus a December–January holiday season.
- Weather affects outdoor activity rewards and visuals; flavor more than punishment.
- Brand and music integrations (billboards, in-club music) are Phase 4 and require a separate commercial and legal review.

---

## 19. Monetization (post-MVP, principles only)

- Free core play; optional real-money purchase of fictional SEK, clearly labelled as non-withdrawable and with no real-world value.
- No loot boxes, no cash-out, no player-to-player cashing, no wagering of purchased SEK.
- Before any payment goes live: legal review (Swedish consumer law, distance selling, VAT, refunds), stronger age assurance, payment provider approval, spending caps, and parental-control considerations revisited.
- Brands buy virtual billboard/placement inventory; artists can place music in clubs. Both require original or licensed assets only.

---

## 20. Moderation, safety, and legal

| Area | MVP requirement |
|------|-----------------|
| Age | 18+ self-declared gate; under-18 blocked. |
| Terms & Privacy | Published, linked on landing and settings, versioned and accepted at signup. |
| GDPR | Data map, lawful bases, retention schedule, self-service export and delete, EU processors with DPAs, no non-essential cookies (cookieless analytics). |
| Chat | Text only, filters, rate limits, report/block, admin queue, audit log, community guidelines. |
| DSA readiness | Notice-and-action email, moderation decisions recorded, complaint path, transparency basics. |
| Payments | Not enabled at MVP. Terms still state SEK is fictional and non-withdrawable. |
| Disclosures | Clear statements that Stockholm Life is a fictional game, not affiliated with real employers, landlords, or political bodies. |

---

## 21. MVP boundary

**In scope for the first-anonymous-player milestone**

- Landing page, 18+ gate, anonymous account (username + password; optional email), sessions, Turnstile, rate limits.
- Character creator (presets), 10 traits, 5 dreams, birth lottery with two starting packages, first-home selection.
- Needs engine (6 needs, offline floor, penalties, sickness), home actions, tutorial checklist.
- 2D map with 12 locations, 4 travel modes, live presence, location chat + DMs, report/block.
- 4 starter jobs, apply, roster, shift flow, pay, XP, ranks 1–3, loan auto-repayment.
- Housing tiers 0–6, move-in, weekly rent, reminders, 48h grace, late fee, eviction to emergency housing.
- Double-entry ledger and Bank app; Housing app; Jobs app; Messages; City Feed; Profile & Settings; account export/delete.
- PWA install, English + Swedish, responsive mobile-first UI.
- Legal pages, moderation basics, admin tooling (users, reports, ledger view, feature flags).
- Analytics funnel, error tracking, logs, alerts, backups with a tested restore, staging environment, CI/CD, runbooks.

**Explicitly out of scope until after the first player**

Payments/top-ups, P2P transfers, vehicles, furniture/buy mode, side businesses, full career ladders beyond 4 starter jobs, elections, crime/jail, voice/images, parties/relationships, leaderboards, billboards, music integrations, seasonal events, weather system, second city, native wrappers, push notifications (in-app notifications only), invite rewards, 3D/Three.js map, Tier 7 property purchase, full dream-milestone engine.

---

## 22. Success metrics for the milestone

**Activation definition:** player enters the world, completes a first paid shift, restores at least one need, and has a rent invoice visible with a due date.

| Metric | Target at go-live |
|--------|-------------------|
| Unassisted completion by 5–10 external testers (private beta) | ≥ 5 testers, no help |
| Landing → world entered (public phrasing, median time) | ≤ 3 minutes |
| Landing → activation (first public cohort) | ≥ 30% |
| Age gate → account created | ≥ 60% |
| Account created → housed | ≥ 70% |
| Housed → first shift completed within 48h | ≥ 50% |
| P0 bugs open at launch | 0 |
| 72-hour uptime after opening | ≥ 99.5% |
| Error-free sessions (Sentry) | ≥ 99% |
| Day-1 return rate (first week, directional) | ≥ 25% |

---

## 23. Glossary

| Term | Meaning |
|------|---------|
| Fika | Swedish coffee-and-pastry break; a social ritual and an in-game food/restore activity. |
| Friluftsliv | Outdoor life; an outdoor/fitness trait and activity theme. |
| Inneboende | A room rented in someone's home; the cheapest housing tier. |
| Kommunalråd | Municipal commissioner; the elected city-office role in the civic layer. |
| SEK / kronor | Swedish krona; the fictional in-game currency unit. |
| SL / Tunnelbana | Stockholm public transport operator / metro; in-game transit mode. |
| CSN-style loan | Swedish student-loan parallel; the Hustle starting debt. |
| Vårdcentral | Local health clinic; in-game sickness recovery. |
