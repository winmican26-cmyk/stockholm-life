# Data Inventory (Draft — M0)

> **Draft, not legal advice.** Controller identity is **OPEN** (ADR-012 / Q1). Placeholders marked `[CONTROLLER]` must be replaced before any public launch (hard blocker at M7). This inventory maps to `docs/02-technical-foundation.md` §11 and is updated whenever a table or vendor changes.

## 1. Controller

- Controller: `[LEGAL ENTITY NAME]`, `[REGISTERED ADDRESS]`, `[ORG NUMBER if applicable]`, Sweden.
- Contact for privacy requests: `[PRIVACY EMAIL]` (placeholder — see Q1/Q10).
- EU representative: not applicable if the controller is established in the EU.

## 2. Personal data processed

| Data category | Fields / tables | Purpose | Lawful basis (GDPR Art. 6) | Retention | Notes |
|---------------|-----------------|---------|----------------------------|-----------|-------|
| Account identity | `accounts.username`, `password_hash`, `age_gate_passed_at`, `policy_version`, `status` | Play the game, enforce 18+ gate, prove policy acceptance | Contract (Art. 6(1)(b)); legal obligation for age gate as applicable (6(1)(c)); legitimate interest for abuse prevention (6(1)(f)) | Life of account; deleted/erased on account deletion (after 30-day grace) | Passwords stored only as Argon2id hash. No date of birth stored. |
| Optional email | `accounts.email`, `email_verified_at` | Account recovery only | Consent (6(1)(a)) or contract where voluntarily provided for recovery | Life of account; unverified email deleted after 30 days | Never used for marketing. Optional. |
| Gameplay data | `characters`, `character_traits`, `character_needs`, `character_skills`, `character_state`, progress, lease and employment rows | Provide the game | Contract (6(1)(b)) | Life of account; anonymized or removed on deletion | Fictional gameplay only. |
| Economy records | Ledger accounts, transactions, entries, rent invoices | Run the in-game economy, maintain integrity/auditability, prevent abuse | Contract; legitimate interest (integrity/fraud prevention) | Life of account; after deletion retained in anonymized/aggregated form to keep double-entry books balanced | No real-money value; no payment data in MVP. |
| Chat messages and DMs | `chat_messages.body`, sender ID, room key | Multiplayer chat | Contract | 30 days, then hard-deleted or anonymized | Text only; no images/voice. |
| Safety and moderation | `reports`, `blocks`, `moderation_actions`, `audit_log` | Trust & safety, legal defence, enforce Terms | Legitimate interest; legal obligation where applicable | 1 year after case closure; audit log per policy | Contains internal notes; access restricted. |
| Sessions and security | Session token hash, `expires_at`, `revoked_at`, `ip_hash`, `user_agent`, `last_seen_at` | Authenticate, secure sessions, abuse forensics | Legitimate interest (security) | 90 days after expiry/revocation | IP stored only as HMAC-SHA256 hash with server pepper. |
| Server logs | Request metadata incl. raw IP, path, status | Security, DDoS mitigation, debugging | Legitimate interest | ≤ 30 days | Access restricted; scrubbed of cookies/auth headers. |
| Analytics events | Pseudonymous funnel events, coarse properties | Product improvement (funnel) | Legitimate interest (no cross-site tracking, cookieless) | ≤ 13 months aggregated | No usernames, emails, IPs or message content. |
| Error reports | Stack traces, request metadata (scrubbed) | Reliability | Legitimate interest | Per Sentry retention setting; review at M7 | Sentry EU data region. |
| Invite codes (beta) | Code, uses, expiry | Private beta gating | Legitimate interest/contract | Life of beta + 6 months | Not linked to real identity by itself. |

## 3. Special-category data

None intended. Players are asked not to share sensitive personal data in chat; moderation removes content violating the Terms. Age gate is self-declared 18+; no date of birth or ID document is stored.

## 4. Recipients / processors (to confirm before launch)

| Vendor | Role | Region | DPA status |
|--------|------|--------|------------|
| Fly.io | Hosting (web, realtime, worker) | EU (`arn`, Stockholm) | To verify at provisioning |
| Managed PostgreSQL provider | Database hosting + backups | EU | To verify |
| Managed Redis provider | Presence/cache | EU | To verify |
| Cloudflare | DNS, WAF, Turnstile | EU/global config | To verify |
| Sentry | Error tracking | EU region | To verify |
| Plausible (or equivalent) | Cookieless analytics | EU | To verify |
| Resend/Postmark (later) | Optional recovery email | EU-compatible config | Not enabled in MVP until verified |

No data is sold. No ad tech or cross-site tracking. No third-country transfers are planned without an adequacy decision or SCCs.

## 5. Data subject rights and how we honour them

- **Access/export:** self-service export (JSON archive: account, character, bank statement, leases, chat) by M7.
- **Erasure:** self-service deletion, immediate disable, 30-day grace, then PII purge and ledger anonymization; safety/moderation records retained per §2.
- **Rectification:** username/display name/password change in Settings (display name change does not alter immutable ledger snapshots).
- **Objection/restriction:** contact `[PRIVACY EMAIL]`; analytics is cookieless and aggregate.
- **Complaint:** right to lodge with the Swedish Authority for Privacy Protection (IMY).

## 6. Security measures (summary)

Argon2id passwords, hashed opaque session tokens, least-privilege DB roles (`sl_app` runtime, `sl_migrator` migrations only), EU hosting, secrets in platform secret stores, access restrictions and audit logs for admin actions, encrypted transport (HTTPS/WSS), daily backups with restore drill before M7. See `docs/02` §10.

## 7. Open items

- [ ] Q1: legal entity, address, org number, privacy email.
- [ ] Confirm DPA/region for every live vendor.
- [ ] Swedish legal review or signed launch-at-risk waiver (Q9).
