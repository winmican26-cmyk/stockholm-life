/**
 * Time enters the domain only through this interface. Application code must
 * never call Date.now() directly (enforced by scripts/check-rules.mjs).
 */
export interface Clock {
  now(): Date;
  readonly timeZone: string;
}

export const GAME_TIME_ZONE = "Europe/Stockholm";

export function systemClock(timeZone: string = GAME_TIME_ZONE): Clock {
  return {
    timeZone,
    now: () => new Date(),
  };
}

export function fixedClock(iso: string, timeZone: string = GAME_TIME_ZONE): Clock {
  const instant = new Date(iso);
  if (Number.isNaN(instant.getTime())) {
    throw new Error(`Invalid ISO timestamp: ${iso}`);
  }
  return {
    timeZone,
    now: () => new Date(instant.getTime()),
  };
}

/**
 * Speeds up or slows down a base clock. Only for staging and tests; production
 * locks the scale at 1 (see docs/02-technical-foundation.md §5.1).
 */
export function scaledClock(base: Clock, scale: number): Clock {
  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError("scale must be a positive finite number");
  }
  const startedAt = base.now().getTime();
  return {
    timeZone: base.timeZone,
    now: () => new Date(startedAt + (base.now().getTime() - startedAt) * scale),
  };
}
