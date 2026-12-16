"use client";

import Script from "next/script";

/**
 * Cloudflare Turnstile widget (implicit rendering). Adds a hidden
 * `cf-turnstile-response` input to the enclosing form; read it with FormData
 * on submit. When NEXT_PUBLIC_TURNSTILE_SITE_KEY is unset (local dev without
 * keys) nothing renders and the server bypasses verification outside prod.
 */
export function TurnstileWidget({ siteKey }: { siteKey?: string }) {
  if (!siteKey) {
    return null;
  }
  return (
    <div className="min-h-[65px]">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js"
        strategy="afterInteractive"
      />
      <div className="cf-turnstile" data-sitekey={siteKey} data-theme="dark" />
    </div>
  );
}
