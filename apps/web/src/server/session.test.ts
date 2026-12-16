import { describe, expect, it } from "vitest";
import {
  absoluteCapDate,
  generateSessionToken,
  hashIp,
  hashSessionToken,
  parseCookieHeader,
  SESSION_ABSOLUTE_CAP_MS,
  SESSION_COOKIE_NAME,
  serializeClearSessionCookie,
  serializeSessionCookie,
  sessionCookieMaxAgeSeconds,
} from "./session";

describe("session tokens and cookies", () => {
  it("generates high-entropy tokens and hashes them deterministically", () => {
    const token = generateSessionToken();
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(generateSessionToken()).not.toBe(token);
    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(token)).toBe(hashSessionToken(token));
  });

  it("serializes an HttpOnly SameSite=Lax session cookie with optional Secure", () => {
    const cookie = serializeSessionCookie("tok en/+", { secure: true, maxAgeSeconds: 60 });
    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=tok%20en%2F%2B`);
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=60");
    expect(cookie).toContain("Secure");

    const local = serializeSessionCookie("abc", { secure: false });
    expect(local).not.toContain("Secure");
    expect(local).toContain("Max-Age=2592000");
  });

  it("clears the cookie with Max-Age=0", () => {
    const cleared = serializeClearSessionCookie({ secure: false });
    expect(cleared).toContain("Max-Age=0");
    expect(cleared).toContain("HttpOnly");
  });

  it("parses a cookie header and tolerates malformed encoding", () => {
    expect(parseCookieHeader("a=1; sl_session=hello%20world; b=2", "sl_session")).toBe(
      "hello world",
    );
    expect(parseCookieHeader("sl_session=%E0%A4%A", "sl_session")).toBe("%E0%A4%A");
    expect(parseCookieHeader("other=1", "sl_session")).toBeUndefined();
    expect(parseCookieHeader(null, "sl_session")).toBeUndefined();
  });

  it("hashes IPs with a pepper and computes cookie max-age", () => {
    expect(hashIp("203.0.113.5", "pepper")).toBe(hashIp("203.0.113.5", "pepper"));
    expect(hashIp("203.0.113.5", "pepper")).not.toBe(hashIp("203.0.113.5", "other"));
    const now = new Date("2026-12-16T10:00:00Z");
    const later = new Date("2026-12-16T10:05:00Z");
    expect(sessionCookieMaxAgeSeconds(later, now)).toBe(300);
    expect(sessionCookieMaxAgeSeconds(now, later)).toBe(0);
  });

  it("caps absolute session lifetime at 90 days", () => {
    const created = new Date("2026-01-01T00:00:00Z");
    expect(absoluteCapDate(created).getTime() - created.getTime()).toBe(SESSION_ABSOLUTE_CAP_MS);
  });
});
