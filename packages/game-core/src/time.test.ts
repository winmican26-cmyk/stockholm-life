import { describe, expect, it } from "vitest";
import { gameDayKey } from "./time";

describe("gameDayKey", () => {
  it("uses Stockholm calendar days during summer time (CEST, UTC+2)", () => {
    expect(gameDayKey(new Date("2026-06-30T21:59:59.000Z"))).toBe("2026-06-30");
    expect(gameDayKey(new Date("2026-06-30T22:00:00.000Z"))).toBe("2026-07-01");
  });

  it("uses Stockholm calendar days during winter time (CET, UTC+1)", () => {
    expect(gameDayKey(new Date("2026-01-15T22:59:59.000Z"))).toBe("2026-01-15");
    expect(gameDayKey(new Date("2026-01-15T23:00:00.000Z"))).toBe("2026-01-16");
  });

  it("honours an explicit time zone", () => {
    const instant = new Date("2026-12-15T23:30:00.000Z");
    expect(gameDayKey(instant, "UTC")).toBe("2026-12-15");
    expect(gameDayKey(instant, "Europe/Stockholm")).toBe("2026-12-16");
  });
});
