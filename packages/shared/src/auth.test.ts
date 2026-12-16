import { describe, expect, it } from "vitest";
import {
  checkPasswordPolicy,
  containsProfanity,
  emailSchema,
  isReservedUsername,
  loginSchema,
  registerSchema,
  usernameSchema,
} from "./auth";

describe("auth schemas", () => {
  it("normalizes valid usernames and rejects malformed ones", () => {
    expect(usernameSchema.parse("  Sofi_123 ")).toBe("sofi_123");
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("has space").success).toBe(false);
    expect(usernameSchema.safeParse("åsa").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(21)).success).toBe(false);
  });

  it("treats blank email as absent and validates real emails", () => {
    expect(emailSchema.parse("")).toBeUndefined();
    expect(emailSchema.parse("  Sofi@Example.COM ")).toBe("sofi@example.com");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });

  it("requires the 18+ confirmation on registration", () => {
    const base = {
      username: "sofi_123",
      password: "correct horse battery",
      email: "",
      turnstileToken: "tok",
      locale: "sv",
    };
    expect(registerSchema.safeParse({ ...base, ageGateAccepted: true }).success).toBe(true);
    expect(registerSchema.safeParse({ ...base, ageGateAccepted: false }).success).toBe(false);
    const parsed = registerSchema.parse({ ...base, ageGateAccepted: true });
    expect(parsed.email).toBeUndefined();
    expect(parsed.username).toBe("sofi_123");
  });

  it("parses login without requiring an email", () => {
    const parsed = loginSchema.parse({ username: "  Sofi_123", password: "secret" });
    expect(parsed.username).toBe("sofi_123");
  });
});

describe("username and password policy", () => {
  it("flags reserved names and profanity", () => {
    expect(isReservedUsername("Admin")).toBe(true);
    expect(isReservedUsername("sofi")).toBe(false);
    expect(containsProfanity("sofi")).toBe(false);
    expect(containsProfanity("f_u_c_k")).toBe(true);
    expect(containsProfanity("sh1t")).toBe(true);
  });

  it("enforces length, username inclusion and breached passwords", () => {
    expect(checkPasswordPolicy("short", "sofi")).toMatchObject({
      ok: false,
      code: "PASSWORD_TOO_WEAK",
    });
    expect(checkPasswordPolicy("sofi-is-my-pass", "sofi")).toMatchObject({
      ok: false,
      code: "PASSWORD_TOO_WEAK",
    });
    expect(checkPasswordPolicy("password123", "sofi")).toMatchObject({
      ok: false,
      code: "PASSWORD_BREACHED",
    });
    expect(
      checkPasswordPolicy("long-enough-passphrase", "sofi", (p) => p === "long-enough-passphrase"),
    ).toMatchObject({ ok: false, code: "PASSWORD_BREACHED" });
    expect(checkPasswordPolicy("long-enough-passphrase", "sofi")).toEqual({ ok: true });
  });
});
