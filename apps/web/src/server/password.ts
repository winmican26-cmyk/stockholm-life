import { argon2, randomBytes, timingSafeEqual } from "node:crypto";

const PARAMS = { parallelism: 1, tagLength: 32, memory: 19456, passes: 2 } as const;
const SALT_BYTES = 16;
const ENCODING_PREFIX = "argon2id$v=1$m=19456,t=2,p=1$";

function derive(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    argon2(
      "argon2id",
      {
        message: Buffer.from(password, "utf8"),
        nonce: salt,
        parallelism: PARAMS.parallelism,
        tagLength: PARAMS.tagLength,
        memory: PARAMS.memory,
        passes: PARAMS.passes,
      },
      (error, derived) => {
        if (error) {
          reject(error);
          return;
        }
        resolve(derived);
      },
    );
  });
}

/** Hashes a password with Argon2id using OWASP-recommended baseline parameters. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const hash = await derive(password, salt);
  return `${ENCODING_PREFIX}${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

/** Constant-time verification of a password against a stored hash string. */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith(ENCODING_PREFIX)) {
    return false;
  }
  const [saltPart, hashPart] = stored.slice(ENCODING_PREFIX.length).split("$");
  if (!saltPart || !hashPart) {
    return false;
  }
  try {
    const salt = Buffer.from(saltPart, "base64url");
    const expected = Buffer.from(hashPart, "base64url");
    if (salt.length !== SALT_BYTES || expected.length !== PARAMS.tagLength) {
      return false;
    }
    const actual = await derive(password, salt);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

/**
 * Checks a password against the Have I Been Pwned k-anonymity range API.
 * The full password never leaves the server; only the first 5 SHA-1 hex chars.
 * Network failures fail open (the bundled common-password list still applies).
 */
export async function isPasswordBreachedOnline(
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  const { createHash } = await import("node:crypto");
  const digest = createHash("sha1").update(password, "utf8").digest("hex").toUpperCase();
  const prefix = digest.slice(0, 5);
  const suffix = digest.slice(5);
  try {
    const response = await fetchImpl(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { "Add-Padding": "true", "User-Agent": "StockholmLife-PasswordCheck" },
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) {
      return false;
    }
    const body = await response.text();
    return body.split(/\r?\n/).some((line) => {
      const [candidate, count] = line.split(":");
      return candidate?.toUpperCase() === suffix && Number.parseInt(count ?? "0", 10) > 0;
    });
  } catch (error) {
    console.warn("[auth] breached-password check unavailable; continuing with bundled list", error);
    return false;
  }
}
