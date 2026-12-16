import { logoutSession } from "@/server/auth-service";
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
    await logoutSession(getPool(), token, new Date());
    return jsonSuccess({ loggedOut: true }, 200, {
      "set-cookie": serializeClearCookie({ secure: shouldUseSecureCookies() }),
    });
  } catch (error) {
    console.error("[auth] logout failed", error);
    return jsonError("SERVER_ERROR", "Could not sign out right now.", 503);
  }
}
