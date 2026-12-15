import { describe, expect, it } from "vitest";
import { FUNNEL_EVENTS } from "./analytics";
import { apiError, apiSuccess, healthDataSchema } from "./api";

describe("api envelope helpers", () => {
  it("builds success envelopes", () => {
    expect(apiSuccess({ value: 1 })).toEqual({ ok: true, data: { value: 1 } });
  });

  it("builds error envelopes with optional field", () => {
    expect(apiError("USERNAME_TAKEN", "Pick another username", "username")).toEqual({
      ok: false,
      error: { code: "USERNAME_TAKEN", message: "Pick another username", field: "username" },
    });
    expect(apiError("NOT_FOUND", "Missing")).toEqual({
      ok: false,
      error: { code: "NOT_FOUND", message: "Missing" },
    });
  });

  it("validates health payload shape", () => {
    const parsed = healthDataSchema.parse({
      status: "ok",
      service: "web",
      version: "dev",
      timestamp: "2026-12-15T00:00:00.000Z",
    });
    expect(parsed.service).toBe("web");
  });

  it("keeps funnel events unique and ordered", () => {
    expect(new Set(FUNNEL_EVENTS).size).toBe(FUNNEL_EVENTS.length);
    expect(FUNNEL_EVENTS[0]).toBe("landing_viewed");
    expect(FUNNEL_EVENTS.at(-1)).toBe("session_return_d1");
  });
});
