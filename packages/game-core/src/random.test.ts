import { describe, expect, it } from "vitest";
import { cryptoRandomSource, pickWeighted, seededRandomSource, type WeightedEntry } from "./random";

const BIRTH_TIERS: readonly WeightedEntry<"privileged" | "hustle">[] = [
  { value: "privileged", weight: 25 },
  { value: "hustle", weight: 75 },
];

describe("random sources", () => {
  it("crypto source stays in range", () => {
    const source = cryptoRandomSource();
    for (let i = 0; i < 200; i += 1) {
      const value = source.nextInt(10);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(10);
    }
  });

  it("seeded source is deterministic", () => {
    const a = seededRandomSource(42);
    const b = seededRandomSource(42);
    const first = Array.from({ length: 20 }, () => a.nextInt(100));
    const second = Array.from({ length: 20 }, () => b.nextInt(100));
    expect(first).toEqual(second);
  });

  it("rejects invalid bounds", () => {
    const source = seededRandomSource(1);
    expect(() => source.nextInt(1)).toThrow(RangeError);
    expect(() => source.nextInt(0)).toThrow(RangeError);
    expect(() => source.nextInt(2.5)).toThrow(RangeError);
  });
});

describe("pickWeighted", () => {
  it("produces the configured 25/75 distribution within tolerance", () => {
    const source = seededRandomSource(20261215);
    let privileged = 0;
    const samples = 10_000;
    for (let i = 0; i < samples; i += 1) {
      if (pickWeighted(BIRTH_TIERS, source) === "privileged") {
        privileged += 1;
      }
    }
    // Expected 2500, standard deviation ~43.3; tolerance is ~4.6 sigma.
    expect(privileged).toBeGreaterThan(2300);
    expect(privileged).toBeLessThan(2700);
  });

  it("rejects empty lists and non-positive weights", () => {
    const source = seededRandomSource(1);
    expect(() => pickWeighted([], source)).toThrow("at least one entry");
    expect(() => pickWeighted([{ value: "a", weight: 0 }], source)).toThrow(RangeError);
    expect(() => pickWeighted([{ value: "a", weight: 1.5 }], source)).toThrow(RangeError);
  });
});
