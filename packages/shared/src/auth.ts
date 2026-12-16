import { z } from "zod";

export const USERNAME_MIN_LENGTH = 3;
export const USERNAME_MAX_LENGTH = 20;
export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;
export const POLICY_VERSION = "m1-draft-2026-12-16";
export const ONBOARDING_STEPS = [
  "age_gate",
  "account",
  "character",
  "birth",
  "home",
  "world",
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const LOCALES = ["sv", "en"] as const;
export type Locale = (typeof LOCALES)[number];

/** Names that cannot be registered because they imply staff, system or brand identity. */
export const RESERVED_USERNAMES: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "support",
  "moderator",
  "mod",
  "staff",
  "system",
  "root",
  "official",
  "help",
  "api",
  "www",
  "login",
  "register",
  "play",
  "settings",
  "bank",
  "jobs",
  "police",
  "kommunalrad",
  "stockholm",
  "stockholmlife",
  "vatar",
  "lagoslife",
]);

/**
 * Small bundled list of extremely common / breached passwords. The full
 * breach check happens through a k-anonymity range API in production; this
 * list keeps local and offline checks useful and deterministic.
 */
export const COMMON_BREACHED_PASSWORDS: ReadonlySet<string> = new Set([
  "1234567890",
  "12345678910",
  "password12",
  "password123",
  "password1234",
  "qwertyuiop",
  "qwerty12345",
  "letmein123",
  "welcome123",
  "iloveyou12",
  "abc1234567",
  "football12",
  "monkey1234",
  "dragon1234",
  "sunshine12",
  "princess12",
  "admin12345",
  "stockholm1",
  "stockholm12",
  "stockholm123",
  "sommar2026",
  "vinter2026",
  "mittlösenord",
  "lösenord123",
]);

const PROFANITY_SUBSTRINGS = [
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "cunt",
  "nigger",
  "faggot",
  "kuk",
  "fitta",
  "hora",
  "neger",
  "runka",
  "knulla",
  "pedofil",
];

export const usernameSchema = z
  .string()
  .trim()
  .min(USERNAME_MIN_LENGTH, "Username must be 3–20 letters, numbers or underscores.")
  .max(USERNAME_MAX_LENGTH, "Username must be 3–20 letters, numbers or underscores.")
  .regex(/^[A-Za-z0-9_]+$/, "Username must be 3–20 letters, numbers or underscores.")
  .transform((value) => value.toLowerCase());

export const emailSchema = z
  .string()
  .trim()
  .max(254)
  .transform((value) => (value === "" ? undefined : value.toLowerCase()))
  .pipe(z.union([z.undefined(), z.email("Enter a valid email address or leave it blank.")]));

export const registerSchema = z.object({
  username: usernameSchema,
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`),
  email: emailSchema.optional(),
  ageGateAccepted: z.literal(true, {
    error: "You must confirm that you are 18 or older.",
  }),
  turnstileToken: z.string().max(4096).optional(),
  locale: z.enum(LOCALES).default("sv"),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1, "Enter your password.").max(PASSWORD_MAX_LENGTH),
  turnstileToken: z.string().max(4096).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;

export function containsProfanity(value: string): boolean {
  const normalized = value
    .toLowerCase()
    // collapse simple leetspeak substitutions before stripping punctuation/digits
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/[^a-zåäö]/g, "");
  return PROFANITY_SUBSTRINGS.some((word) => normalized.includes(word));
}

export function isReservedUsername(username: string): boolean {
  return RESERVED_USERNAMES.has(username.toLowerCase());
}

export type PasswordPolicyResult =
  { ok: true } | { ok: false; code: "PASSWORD_TOO_WEAK" | "PASSWORD_BREACHED"; message: string };

export function checkPasswordPolicy(
  password: string,
  username: string,
  breached: (password: string) => boolean = (value) => COMMON_BREACHED_PASSWORDS.has(value),
): PasswordPolicyResult {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      code: "PASSWORD_TOO_WEAK",
      message: `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`,
    };
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      code: "PASSWORD_TOO_WEAK",
      message: `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`,
    };
  }
  if (password.trim().length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      code: "PASSWORD_TOO_WEAK",
      message: "Password cannot be mostly spaces.",
    };
  }
  if (username.length >= 3 && password.toLowerCase().includes(username.toLowerCase())) {
    return {
      ok: false,
      code: "PASSWORD_TOO_WEAK",
      message: "Password cannot contain your username.",
    };
  }
  if (breached(password) || breached(password.toLowerCase())) {
    return {
      ok: false,
      code: "PASSWORD_BREACHED",
      message: "This password has appeared in known data breaches. Choose another.",
    };
  }
  return { ok: true };
}
