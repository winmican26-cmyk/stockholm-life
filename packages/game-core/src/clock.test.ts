import { describe, expect, it } from "vitest";
import { type Clock, fixedClock, scaledClock, systemClock } from "./clock";

describe("clock", () => {
  it("fixedClock always returns the same instant", () => {
    const clock = fixedClock("2026-12-15T12:00:00.000Z");
    expect(clock.now().toISOString()).toBe("2026-12-15T12:00:00.000Z");
    expect(clock.now()).not.toBe(clock.now());
  });

  it("fixedClock rejects invalid timestamps", () => {
    expect(() => fixedClock("not-a-date")).toThrow("Invalid ISO timestamp");
  });

  it("systemClock defaults to Europe/Stockholm", () => {
    const clock = systemClock();
    expect(clock.timeZone).toBe("Europe/Stockholm");
    const now = clock.now();
    expect(now).toBeInstanceOf(Date);
    expect(Number.isNaN(now.getTime())).toBe(false);
  });

  it("scaledClock advances faster than its base", () => {
    let current = new Date("2026-01-01T00:00:00.000Z").getTime();
    const manual: Clock = { timeZone: "UTC", now: () => new Date(current) };
    const scaled = scaledClock(manual, 60);

    expect(scaled.now().toISOString()).toBe("2026-01-01T00:00:00.000Z");
    current += 1000;
    expect(scaled.now().toISOString()).toBe("2026-01-01T00:01:00.000Z");
    current += 1000;
    expect(scaled.now().toISOString()).toBe("2026-01-01T00:02:00.000Z");
  });

  it("scaledClock rejects a non-positive scale", () => {
    const base = fixedClock("2026-01-01T00:00:00.000Z");
    expect(() => scaledClock(base, 0)).toThrow(RangeError);
    expect(() => scaledClock(base, -5)).toThrow(RangeError);
    expect(() => scaledClock(base, Number.NaN)).toThrow(RangeError);
  });
});
