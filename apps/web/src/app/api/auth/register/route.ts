import { trackFunnelEvent } from "@/server/analytics";
import { registerAccount } from "@/server/auth-service";
import {
  getClientIp,
  isSameOrigin,
  jsonError,
  jsonSuccess,
  readJson,
  shouldUseSecureCookies,
} from "@/server/http";
import { buildAuthDeps } from "@/server/route-auth";
import { serializeSessionCookie, sessionCookieMaxAgeSeconds } from "@/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return jsonError("CSRF_ORIGIN", "Request origin is not allowed.", 403);
  }
  const body = await readJson(request);
  if (body === null) {
    return jsonError("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
  }
  try {
    const deps = await buildAuthDeps();
    const now = deps.now();
    const result = await registerAccount(deps, body, {
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
    });
    if (!result.ok) {
      const headers: Record<string, string> = {};
      if (result.retryAfterSeconds !== undefined) {
        headers["retry-after"] = String(result.retryAfterSeconds);
      }
      return jsonError(result.code, result.message, result.status, result.field, headers);
    }

    trackFunnelEvent("signup_started", { surface: "onboarding", locale: result.account.locale });
    trackFunnelEvent("age_gate_passed", { surface: "onboarding", locale: result.account.locale });
    trackFunnelEvent("account_created", {
      surface: "onboarding",
      locale: result.account.locale,
      has_email: Boolean(result.account.email),
    });

    const cookie = serializeSessionCookie(result.session.token, {
      secure: shouldUseSecureCookies(),
      maxAgeSeconds: sessionCookieMaxAgeSeconds(result.session.expiresAt, now),
    });
    return jsonSuccess(
      { account: result.account, sessionExpiresAt: result.session.expiresAt },
      201,
      { "set-cookie": cookie },
    );
  } catch (error) {
    console.error("[auth] register failed", error);
    return jsonError("SERVER_ERROR", "Could not create the account right now.", 503);
  }
}
