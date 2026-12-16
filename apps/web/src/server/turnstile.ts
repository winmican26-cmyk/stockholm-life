export const TURNSTILE_TEST_SECRET_KEY = "1x0000000000000000000000000000000AA";
const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export interface TurnstileOptions {
  token: string | undefined;
  remoteIp?: string;
  secretKey: string | undefined;
  isProduction: boolean;
  fetchImpl?: typeof fetch;
}

/**
 * Verifies a Cloudflare Turnstile token. Cloudflare's published always-pass
 * test secret is accepted without a network call (local/staging tests).
 * In production a missing secret fails closed; outside production it is
 * bypassed so local development works without external keys.
 */
export async function verifyTurnstile(options: TurnstileOptions): Promise<boolean> {
  const { token, remoteIp, secretKey, isProduction, fetchImpl = fetch } = options;
  if (!secretKey) {
    return !isProduction;
  }
  if (!token || token.length < 1) {
    return false;
  }
  if (secretKey === TURNSTILE_TEST_SECRET_KEY) {
    if (isProduction && process.env.TURNSTILE_ALLOW_TEST_SECRET !== "true") {
      console.error(
        "[turnstile] Cloudflare test secret rejected in production; configure real Turnstile keys",
      );
      return false;
    }
    if (isProduction) {
      console.warn(
        "[turnstile] Cloudflare TEST secret enabled via TURNSTILE_ALLOW_TEST_SECRET — staging only, never production",
      );
    }
    return true;
  }
  try {
    const body = new URLSearchParams({ secret: secretKey, response: token });
    if (remoteIp && remoteIp !== "unknown") {
      body.set("remoteip", remoteIp);
    }
    const response = await fetchImpl(VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      return false;
    }
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    console.error("[turnstile] verification request failed", error);
    return false;
  }
}
