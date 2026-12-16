import { loginAccount } from "@/server/auth-service";
import {
  getClientIp,
  isSameOrigin,
  jsonError,
  jsonSuccess,
  readJson,
  shouldUseSecureCookies,
} from "@/server/http";
import { buildAuthDeps } from "@/server/route-auth";
import {
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  serializeSessionCookie,
  sessionCookieMaxAgeSeconds,
} from "@/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return jsonError("CSRF_ORIGIN", "Request origin is not allowed.", 403);
  }
  const body = await readJson(request);
  if (body === null) {
    return jsonError("VALIDATION_ERROR", "Request body must be valid JSON.", 400);
  }
  const currentToken = parseCookieHeader(request.headers.get("cookie"), SESSION_COOKIE_NAME);
  try {
    const deps = await buildAuthDeps();
    const now = deps.now();
    const result = await loginAccount(deps, body, {
      ip: getClientIp(request),
      userAgent: request.headers.get("user-agent"),
      currentToken,
    });
    if (!result.ok) {
      const headers: Record<string, string> = {};
      if (result.retryAfterSeconds !== undefined) {
        headers["retry-after"] = String(result.retryAfterSeconds);
      }
      return jsonError(result.code, result.message, result.status, result.field, headers);
    }
    const cookie = serializeSessionCookie(result.session.token, {
      secure: shouldUseSecureCookies(),
      maxAgeSeconds: sessionCookieMaxAgeSeconds(result.session.expiresAt, now),
    });
    return jsonSuccess(
      { account: result.account, sessionExpiresAt: result.session.expiresAt },
      200,
      { "set-cookie": cookie },
    );
  } catch (error) {
    console.error("[auth] login failed", error);
    return jsonError("SERVER_ERROR", "Could not sign in right now.", 503);
  }
}
