import { getSessionAccount, logoutAllSessions } from "@/server/auth-service";
import { getPool } from "@/server/db";
import {
  isSameOrigin,
  jsonError,
  jsonSuccess,
  serializeClearCookie,
  shouldUseSecureCookies,
} from "@/server/http";
import { parseCookieHeader, SESSION_COOKIE_NAME } from "@/server/session";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) {
    return jsonError("CSRF_ORIGIN", "Request origin is not allowed.", 403);
  }
  const token = parseCookieHeader(request.headers.get("cookie"), SESSION_COOKIE_NAME);
  try {
    const pool = getPool();
    const now = new Date();
    const session = await getSessionAccount(pool, token, now);
    if (!session) {
      return jsonError("AUTH_REQUIRED", "You need to be signed in.", 401);
    }
    const revokedSessions = await logoutAllSessions(pool, session, now);
    return jsonSuccess({ revokedSessions }, 200, {
      "set-cookie": serializeClearCookie({ secure: shouldUseSecureCookies() }),
    });
  } catch (error) {
    console.error("[auth] logout-all failed", error);
    return jsonError("SERVER_ERROR", "Could not sign out right now.", 503);
  }
}
