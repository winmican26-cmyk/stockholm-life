/**
 * Funnel event names, version 1. Keep in sync with docs/analytics.md.
 */
export const FUNNEL_EVENTS = [
  "landing_viewed",
  "play_clicked",
  "age_gate_passed",
  "signup_started",
  "account_created",
  "character_created",
  "birth_rolled",
  "home_selected",
  "world_entered",
  "tutorial_completed",
  "first_shift_completed",
  "first_rent_invoice_seen",
  "first_rent_paid",
  "session_return_d1",
] as const;

export type FunnelEvent = (typeof FUNNEL_EVENTS)[number];
