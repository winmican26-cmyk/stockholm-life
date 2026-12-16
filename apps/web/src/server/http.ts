import { type ApiError, apiError } from "@stockholmlife/shared";

export const NO_STORE_HEADERS = { "cache-control": "no-store" };

export function jsonSuccess<T>(
  data: T,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return Response.json(
    { ok: true, data },
    { status, headers: { ...NO_STORE_HEADERS, ...headers } },
  );
}

export function jsonError(
  code: string,
  message: string,
  status: number,
  field?: string,
  headers: Record<string, string> = {},
): Response {
  return Response.json(apiError(code, message, field), {
    status,
    headers: { ...NO_STORE_HEADERS, ...headers },
  });
}

export function errorFromApi(
  error: ApiError,
  status: number,
  headers: Record<string, string> = {},
): Response {
  return Response.json(error, { status, headers: { ...NO_STORE_HEADERS, ...headers } });
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) {
      return first;
    }
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  return "unknown";
}

function requestHosts(request: Request): Set<string> {
  const hosts = new Set<string>();
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (host) {
    hosts.add(host.split(",")[0]?.trim().toLowerCase() ?? host.toLowerCase());
  }
  try {
    hosts.add(new URL(request.url).host.toLowerCase());
  } catch {
    // ignore malformed request URL
  }
  const appOrigin = process.env.APP_ORIGIN;
  if (appOrigin) {
    try {
      hosts.add(new URL(appOrigin).host.toLowerCase());
    } catch {
      // ignore malformed APP_ORIGIN
    }
  }
  return hosts;
}

/**
 * CSRF defence: every cookie-authenticated mutation must carry an Origin
 * header whose host matches this deployment (or APP_ORIGIN).
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    return false;
  }
  try {
    const originUrl = new URL(origin);
    if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
      return false;
    }
    // Behind TLS-terminating proxies the request URL may be http while Origin is
    // https; host comparison remains authoritative in all environments.
    return requestHosts(request).has(originUrl.host.toLowerCase());
  } catch {
    return false;
  }
}

const MAX_JSON_BODY_BYTES = 16 * 1024;

export async function readJson(request: Request): Promise<unknown> {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_JSON_BODY_BYTES) {
    return null;
  }
  try {
    const text = await request.text();
    if (text.length > MAX_JSON_BODY_BYTES) {
      return null;
    }
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function shouldUseSecureCookies(): boolean {
  return process.env.NODE_ENV === "production";
}

export { serializeClearSessionCookie as serializeClearCookie } from "./session";
