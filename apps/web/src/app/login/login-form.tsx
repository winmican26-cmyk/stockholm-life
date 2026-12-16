"use client";

import { useState } from "react";
import { onboardingPathForStep } from "@/lib/onboarding";
import type { Messages } from "@/messages";
import { TurnstileWidget } from "../turnstile-widget";

type AuthMessages = Messages["auth"];

interface ApiFailure {
  ok: false;
  error: { code: string; message: string; field?: string };
}

export function LoginForm({ auth, siteKey }: { auth: AuthMessages; siteKey?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    const form = event.currentTarget;
    const data = new FormData(form);
    const turnstileToken = data.get("cf-turnstile-response");
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: String(data.get("username") ?? ""),
          password: String(data.get("password") ?? ""),
          ...(typeof turnstileToken === "string" && turnstileToken ? { turnstileToken } : {}),
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { ok: true; data?: { account?: { onboardingStep?: string } } }
        | ApiFailure
        | null;
      if (response.ok && payload?.ok) {
        window.location.assign(onboardingPathForStep(payload.data?.account?.onboardingStep));
        return;
      }
      const code = payload && !payload.ok ? payload.error.code : undefined;
      if (code === "RATE_LIMITED") {
        setError(auth.errors.rateLimited);
      } else if (code === "TURNSTILE_FAILED") {
        setError(auth.errors.turnstile);
      } else if (code === "INVALID_CREDENTIALS" || response.status === 401) {
        setError(auth.errors.invalidCredentials);
      } else if (code === "VALIDATION_ERROR") {
        setError(auth.errors.validation);
      } else {
        setError(auth.errors.generic);
      }
      setSubmitting(false);
    } catch {
      setError(auth.errors.network);
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">{auth.loginBadge}</p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{auth.loginTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-mist">{auth.loginIntro}</p>

      <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="username" className="block text-sm font-medium">
            {auth.username}
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            minLength={3}
            maxLength={20}
            className="mt-1.5 w-full rounded-xl border border-mist/25 bg-ink/70 px-4 py-3 text-base outline-none focus:border-gold"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            {auth.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            className="mt-1.5 w-full rounded-xl border border-mist/25 bg-ink/70 px-4 py-3 text-base outline-none focus:border-gold"
          />
        </div>

        <TurnstileWidget siteKey={siteKey} />

        {error ? (
          <p role="alert" className="text-sm text-coral">
            {error}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink hover:bg-gold/90 disabled:opacity-60"
        >
          {submitting ? auth.submitting : auth.submitLogin}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-mist">
        {auth.noAccount}{" "}
        <a className="font-semibold text-gold underline" href="/onboarding">
          {auth.createLink}
        </a>
      </p>
    </section>
  );
}
