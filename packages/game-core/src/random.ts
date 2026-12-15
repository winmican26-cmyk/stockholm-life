import { randomInt } from "node:crypto";

/**
 * Randomness enters the domain only through this interface. Production uses
 * the crypto-backed source; tests inject a seeded deterministic source.
 */
export interface RandomSource {
  /** Uniform integer in [0, maxExclusive). */
  nextInt(maxExclusive: number): number;
}

export function cryptoRandomSource(): RandomSource {
  return {
    nextInt(maxExclusive: number): number {
      assertMax(maxExclusive);
      return randomInt(maxExclusive);
    },
  };
}

/**
 * Deterministic PRNG (mulberry32) for tests and reproducible simulations.
 * Never use in production gameplay outcomes.
 */
export function seededRandomSource(seed: number): RandomSource {
  let state = seed >>> 0;
  const nextFloat = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    nextInt(maxExclusive: number): number {
      assertMax(maxExclusive);
      return Math.floor(nextFloat() * maxExclusive);
    },
  };
}

function assertMax(maxExclusive: number): void {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 1) {
    throw new RangeError("maxExclusive must be an integer greater than 1");
  }
}

export interface WeightedEntry<T> {
  value: T;
  /** Positive integer weight. */
  weight: number;
}

/**
 * Picks one entry using integer weights, e.g. [{value: "privileged", weight: 25},
 * {value: "hustle", weight: 75}]. Uses one call to the injected RandomSource.
 */
export function pickWeighted<T>(entries: readonly WeightedEntry<T>[], random: RandomSource): T {
  if (entries.length === 0) {
    throw new Error("pickWeighted requires at least one entry");
  }

  let total = 0;
  for (const entry of entries) {
    if (!Number.isInteger(entry.weight) || entry.weight <= 0) {
      throw new RangeError("weights must be positive integers");
    }
    total += entry.weight;
  }

  const roll = random.nextInt(total);
  let cumulative = 0;
  for (const entry of entries) {
    cumulative += entry.weight;
    if (roll < cumulative) {
      return entry.value;
    }
  }

  // Unreachable: roll < total and cumulative reaches total.
  throw new Error("pickWeighted failed to select an entry");
}
