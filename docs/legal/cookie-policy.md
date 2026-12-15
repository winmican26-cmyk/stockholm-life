# Cookie Notice (Draft — M0)

> **Draft, not legal advice.** Replace `[CONTROLLER]` before launch (ADR-012). Must be published in English and Swedish, versioned, and linked from the landing page and in-game Settings.

## Summary

Stockholm Life uses only **strictly necessary** storage to keep you logged in and to make the app work. We do **not** use advertising cookies, cross-site trackers, or analytics cookies, so no cookie consent banner is required at MVP (ADR-014).

## Storage we use

| Name | Type | Purpose | Duration | Category |
|------|------|---------|----------|----------|
| `sl_session` *(name TBD at M1)* | First-party cookie, `HttpOnly`, `Secure`, `SameSite=Lax` | Keeps you signed in; stores an opaque session token (not your password) | Up to 30 days, renewed on activity, 90-day absolute cap | Strictly necessary |
| Service worker caches (`sl-shell-*`, `sl-assets-*`) | Browser cache storage | Store the offline shell, app icons and static assets so the installed PWA opens quickly/offline | Until cleared or app version changes | Strictly necessary (functional) |
| Local preferences *(M6)* | `localStorage` (locale, install hint dismissal) | Remember language and interface choices on your device | Until cleared | Functional / strictly necessary |
| `time_scale` dev/testing *(staging only, not production)* | none | — | — | — |

## What we do not use

- No advertising or marketing cookies.
- No third-party tracking pixels or social plugins.
- No analytics cookies: funnel analytics is cookieless and aggregate (EU-hosted, e.g. Plausible).
- No session replay.

If this changes (for example richer product analytics or payments), we will update this notice and add a consent mechanism where required before any non-essential storage is set.

## Managing storage

You can clear cookies and site data in your browser settings at any time. Clearing the session cookie signs you out; clearing service worker cache removes the offline shell (it is recreated on your next online visit). Blocking strictly necessary storage may prevent sign-in from working.

## Contact

Controller: `[LEGAL ENTITY NAME]`, `[REGISTERED ADDRESS]`. Privacy contact: `[PRIVACY EMAIL]`. Swedish supervisory authority: Integritetsskyddsmyndigheten (IMY).

Version: draft-v0 (M0) · Last updated: 2026-12-16
