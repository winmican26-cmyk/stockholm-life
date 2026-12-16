import type { AuthDeps } from "./auth-service";
import { getPool } from "./db";
import { isPasswordBreachedOnline } from "./password";
import { getRateLimiter } from "./rate-limit-factory";
import { verifyTurnstile } from "./turnstile";

function getIpPepper(): string {
  const pepper = process.env.IP_HASH_PEPPER;
  if (pepper && pepper.length >= 16) {
    return pepper;
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("IP_HASH_PEPPER must be set (at least 16 characters) in production");
  }
  return "dev-pepper-not-for-production";
}

/** Builds the auth service dependencies for a Next.js route handler. */
export async function buildAuthDeps(): Promise<AuthDeps> {
  const isProduction = process.env.NODE_ENV === "production";
  const secretKey = process.env.TURNSTILE_SECRET_KEY;
  const limiter = await getRateLimiter();
  const hibpEnabled = process.env.HIBP_ENABLED === "true";
  return {
    pool: getPool(),
    limiter,
    now: () => new Date(),
    ipPepper: getIpPepper(),
    verifyTurnstile: (token, ip) =>
      verifyTurnstile({
        token,
        remoteIp: ip && ip !== "unknown" ? ip : undefined,
        secretKey,
        isProduction,
      }),
    breachCheck: hibpEnabled ? (password) => isPasswordBreachedOnline(password) : undefined,
  };
}
