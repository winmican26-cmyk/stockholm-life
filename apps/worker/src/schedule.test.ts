import { describe, expect, it } from "vitest";
import { minuteRunKey } from "./schedule";

describe("minuteRunKey", () => {
  it("groups timestamps inside the same minute", () => {
    const a = minuteRunKey("heartbeat", new Date("2026-12-15T12:00:10.000Z"));
    const b = minuteRunKey("heartbeat", new Date("2026-12-15T12:00:59.999Z"));
    const c = minuteRunKey("heartbeat", new Date("2026-12-15T12:01:00.000Z"));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a.startsWith("heartbeat:")).toBe(true);
  });
});
