import { getSessionAccount, toPublicAccountFromSession } from "@/server/auth-service";
import { getPool } from "@/server/db";
import { jsonError, jsonSuccess, shouldUseSecureCookies } from "@/server/http";
import {
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  serializeSessionCookie,
  sessionCookieMaxAgeSeconds,
} from "@/server/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  const token = parseCookieHeader(request.headers.get("cookie"), SESSION_COOKIE_NAME);
  if (!token) {
    return jsonError("AUTH_REQUIRED", "You need to be signed in.", 401);
  }
  try {
    const now = new Date();
    const session = await getSessionAccount(getPool(), token, now);
    if (!session) {
      return jsonError("SESSION_EXPIRED", "Your session has expired. Please sign in again.", 401);
    }
    const cookie = serializeSessionCookie(token, {
      secure: shouldUseSecureCookies(),
      maxAgeSeconds: sessionCookieMaxAgeSeconds(session.sessionExpiresAt, now),
    });
    return jsonSuccess(
      {
        account: toPublicAccountFromSession(session),
        sessionExpiresAt: session.sessionExpiresAt,
      },
      200,
      { "set-cookie": cookie },
    );
  } catch (error) {
    console.error("[auth] me failed", error);
    return jsonError("SERVER_ERROR", "Could not load your account right now.", 503);
  }
}
