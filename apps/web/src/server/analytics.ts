import type { FunnelEvent } from "@stockholmlife/shared";

export type FunnelEventProperties = Record<string, string | number | boolean | null | undefined>;

/**
 * Emits a funnel event (docs/analytics.md). Always writes a structured log line;
 * when Plausible credentials are configured, also forwards the cookieless event
 * server-side. Never pass usernames, emails, IPs or message content here.
 */
export function trackFunnelEvent(event: FunnelEvent, properties: FunnelEventProperties = {}): void {
  const payload = {
    event,
    event_version: 1,
    ...properties,
  };
  console.log(`[analytics] ${JSON.stringify(payload)}`);

  const apiHost = process.env.PLAUSIBLE_API_HOST;
  const domain = process.env.PLAUSIBLE_DOMAIN;
  const apiKey = process.env.PLAUSIBLE_API_KEY;
  if (!apiHost || !domain) {
    return;
  }
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "StockholmLife-Server/1.0",
  };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  const cleanProps: Record<string, string> = {};
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined && value !== null) {
      cleanProps[key] = String(value);
    }
  }
  void fetch(`${apiHost.replace(/\/$/, "")}/api/event`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      name: event,
      domain,
      url: `https://${domain}/server`,
      props: cleanProps,
    }),
    signal: AbortSignal.timeout(3000),
  }).catch((error) => {
    console.warn("[analytics] forward failed", error);
  });
}
