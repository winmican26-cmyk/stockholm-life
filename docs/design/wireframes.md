# Low-Fidelity Wireframes (M0)

Mobile-first (baseline 375 × 812 CSS px, portrait). Desktop uses the same screens inside a centered phone-like column or split layout where noted. All copy is illustrative placeholder; final EN/SV strings live in `apps/web/src/messages/`.

Legend: `[ Button ]` = tappable (min 44 px), `( )` = radio/choice, `[x]` = checkbox, `▁` = input, `░░░` = progress bar, `⋯` = scrollable.

---

## 1. Landing (`/`)

```
┌──────────────────────────────┐
│ SL  Stockholm Life    [SV/EN]│  ← header; status pill "Opening soon"
├──────────────────────────────┤
│ ( Free · 18+ · Plays in your │
│   browser )                  │
│                              │
│ A shared Stockholm.          │
│ Your story.                  │
│                              │
│ Rent your first room, work   │
│ a shift, keep your six needs │
│ in check…                    │
│                              │
│ [ Registration opens soon ]  │  ← primary CTA (disabled until M1)
│ [ Install app ]              │  ← shown only when installable (PWA)
│ [ See how it works ]         │
│                              │
│ No download. Fictional SEK.  │
│                              │
│ ┌──────────────────────────┐ │
│ │ Phone mock: Needs bars   │ │  ← decorative preview on mobile
│ │ Rent reminder, Bank      │ │
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ How it works — 5 steps       │
│ The city — districts + cards │
├──────────────────────────────┤
│ Fictional game · 18+ · SEK   │
│ fictional & non-withdrawable │
│ Terms · Privacy · Cookies    │  ← added at M6/M1 legal routes
└──────────────────────────────┘
```

Mobile: single column. Desktop ≥ 1024 px: two columns (hero copy left, phone mock right).

## 2. Age gate (`/play` step 1)

```
┌──────────────────────────────┐
│ ← Back          Step 1 of 5  │
│                              │
│ Stockholm Life is for adults │
│ 18 and over.                 │
│                              │
│ [x] I confirm I am 18 or     │
│     older and accept the     │
│     Terms and Privacy Policy │
│                              │
│ [ Continue ]  (disabled      │
│   until checkbox is ticked)  │
│                              │
│ Under 18? You can't create   │
│ an account.                  │
└──────────────────────────────┘
```

## 3. Account creation (`/play` step 2)

```
┌──────────────────────────────┐
│ ← Back          Step 2 of 5  │
│ Create your account          │
│                              │
│ Username ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁     │
│ 3–20 letters, digits, _      │
│                              │
│ Password ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁     │
│ At least 10 characters       │
│ ░░░░ strength                │
│                              │
│ Email (optional) ▁▁▁▁▁▁▁▁▁▁  │
│ Only used for account        │
│ recovery.                    │
│                              │
│ ⚠ Without an email, a        │
│ forgotten password cannot be │
│ recovered.                   │
│                              │
│ [ Turnstile widget ]         │
│ [ Create account ]           │
│                              │
│ Already have an account?     │
│ Log in                       │
└──────────────────────────────┘
```

Existing account login shares the same layout with username/password only.

## 4. Character creator (`/play` step 3)

```
┌──────────────────────────────┐
│ ← Back          Step 3 of 5  │
│ Create your Stockholmer      │
│                              │
│ ┌──────────────────────────┐ │
│ │   avatar preview         │ │  ← presets, live preview
│ └──────────────────────────┘ │
│ Gender   (A) (B) (C)         │
│ Skin     ● ● ● ● ●           │
│ Hair     ‹ style ›           │
│ Colour   ● ● ● ●             │
│ Body     (Slim) (Avg) (Tall) │
│ Outfit   ‹ fit 1/6 ›         │
│                              │
│ Display name ▁▁▁▁▁▁▁▁▁       │
│                              │
│ Traits (pick 1–2)            │
│ [x] Hustler    [ ] Fika-lover│
│ [ ] Nightlife  [ ] Gym rat   │
│ ⋯                            │
│                              │
│ Lifetime dream (pick 1)      │
│ (•) Direktör  ( ) Kulturstjärna│
│ ( ) Unicorn Founder  ⋯       │
│                              │
│ [ Continue ]                 │
└──────────────────────────────┘
```

## 5. Birth lottery (`/play` step 4)

```
┌──────────────────────────────┐
│ ← Back          Step 4 of 5  │
│ The birth lottery            │
│                              │
│ Everyone starts somewhere.   │
│ One roll decides your        │
│ starting package:            │
│                              │
│ Privileged  25%              │
│ 15 000 SEK, no debt, cheaper │
│ move-in, one family job lead │
│                              │
│ Hustle      75%              │
│ 4 000 SEK, 10 000 SEK loan   │
│ repaid 10% per shift         │
│                              │
│ This roll is final. No       │
│ rerolls and no purchases.    │
│                              │
│ [ Roll once ]                │
│                              │
│ (after roll)                 │
│ ┌──────────────────────────┐ │
│ │ You rolled: PRIVILEGED   │ │
│ │ Starting cash 15 000 SEK │ │
│ │ No debt                  │ │
│ └──────────────────────────┘ │
│ [ Choose your first home → ] │
└──────────────────────────────┘
```

## 6. First home choice (`/play` step 5)

```
┌──────────────────────────────┐
│ ← Back          Step 5 of 5  │
│ Choose your first home       │
│ Your package: Hustle         │
│ Cash: 4 000 SEK · Loan 10 000│
│                              │
│ ┌──────────────────────────┐ │
│ │ (•) Tier 1 Shared room   │ │
│ │     Rinkeby/Tensta       │ │
│ │     900 SEK/week         │ │
│ │     Move-in 2 700 SEK    │ │
│ │     Cash after: 1 300 SEK│ │
│ │     First rent: Sun 20:00│ │
│ │     [ Eligible ]         │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ ( ) Tier 4 Södermalm     │ │
│ │     shared / Vasastan    │ │
│ │     2 800 SEK/week       │ │
│ │     Move-in 8 400 SEK 🔒 │ │
│ │     Needs income reference│ │
│ └──────────────────────────┘ │
│ ⋯ more tiers                 │
│                              │
│ Selected: Tier 1             │
│ First rent due: Sun 20 Dec   │
│ [ Sign lease & move in ]     │
└──────────────────────────────┘
```

Locked tiers explain why (income reference / eviction flag); Privileged shows 1.5× move-in.

## 7. Phone home — Home / Needs (in-game hub)

```
┌──────────────────────────────┐
│ Stockholm Life     SEK 1 300 │
│ Tisdag 19:42 · Södermalm     │
├──────────────────────────────┤
│ ┌──────────────────────────┐ │
│ │ NEEDS                    │ │
│ │ Hunger   62 ░░░░░░░░     │ │
│ │ Energy   48 ░░░░░░       │ │
│ │ Fun      74 ░░░░░░░░░    │ │
│ │ Social   55 ░░░░░░░      │ │
│ │ Hygiene  81 ░░░░░░░░░    │ │
│ │ Bladder  36 ░░░░ !       │ │
│ └──────────────────────────┘ │
│ ┌──────────────────────────┐ │
│ │ RENT: 2 700 SEK due Sun  │ │
│ │ 20:00 · 4 days left      │ │
│ └──────────────────────────┘ │
│ Quick actions                │
│ [ Eat 60 ] [ Shower ]        │
│ [ Toilet ] [ Nap ] [ Relax ] │
│                              │
│ ┌─ bottom app bar ─────────┐ │
│ │ Home Map Jobs Bank More  │ │
│ └──────────────────────────┘ │
└──────────────────────────────┘
```

Messages, City Feed, Profile & Settings live under More (or swipeable tabs).

## 8. Map

```
┌──────────────────────────────┐
│ ← Map        Players: 14 live│
│ ┌──────────────────────────┐ │
│ │     [original 2D map]    │ │
│ │      (pin) Kontor        │ │
│ │   (pin) T-Centralen ●You │ │
│ │  (pin) Fika & Bageri  3  │ │
│ │        (pin) Gym      1  │ │
│ │  ⋯                       │ │
│ └──────────────────────────┘ │
│ Selected: Fika & Bageri      │
│ 3 players here · Café        │
│ Open location chat →         │
│                              │
│ Travel from T-Centralen      │
│ ( ) Walk   4 min   free      │
│ ( ) Bike   2 min   free      │
│ ( ) SL     6 min   39 SEK    │
│ ( ) Taxi   3 min   95 SEK    │
│ [ Travel ]                   │
└──────────────────────────────┘
```

Presence counts are live; if realtime is down a banner says live updates are paused while map/actions still work via HTTP.

## 9. Location chat

```
┌──────────────────────────────┐
│ ← Fika & Bageri    3 here    │
│ [ Chat ] [ Here ] [ Report ] │
├──────────────────────────────┤
│ ⋯ older messages             │
│ 18:02  Sofi   Anyone for     │
│               fika?          │
│ 18:03  You    Alltid ☕       │
│ 18:04  Leo    On my way      │
│                              │
│ ⋯ scroll                     │
├──────────────────────────────┤
│ ▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁▁  [ Send ]    │
│ Max 280 chars · Enter to send│
│ (long-press message → report)│
└──────────────────────────────┘
```

Offline/realtime-down state: input disabled with message "Live chat is temporarily unavailable — you can still play."

---

## Accessibility notes

- Touch targets ≥ 44 × 44 px; bottom bar has 5 items maximum with labels.
- Focus-visible outlines on all controls; color is never the only signal (icons/text alongside need bars).
- Need bars use `role="progressbar"` with `aria-valuenow`; warning states announced via `aria-live="polite"`.
- Respect `prefers-reduced-motion` for travel/roll animations.
- Minimum contrast 4.5:1 for text on dark surfaces.

## Mobile/PWA notes

- Safe areas handled with `env(safe-area-inset-top/bottom)`.
- Standalone display, portrait primary, theme color `#071b26`.
- Offline page is cached by the service worker; game actions require network and show clear offline state.
