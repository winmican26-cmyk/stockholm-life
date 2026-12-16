"use client";

import { useState } from "react";
import { onboardingPathForStep } from "@/lib/onboarding";
import type { Messages } from "@/messages";
import { TurnstileWidget } from "../turnstile-widget";

type AuthMessages = Messages["auth"];

function errorMessageFor(code: string | undefined, auth: AuthMessages, fallback: string): string {
  switch (code) {
    case "RATE_LIMITED":
      return auth.errors.rateLimited;
    case "USERNAME_TAKEN":
      return auth.errors.usernameTaken;
    case "VALIDATION_ERROR":
      return auth.errors.validation;
    case "TURNSTILE_FAILED":
      return auth.errors.turnstile;
    case "PASSWORD_TOO_WEAK":
    case "PASSWORD_BREACHED":
      return auth.errors.passwordWeak;
    case "USERNAME_RESERVED":
    case "USERNAME_NOT_ALLOWED":
      return fallback;
    default:
      return fallback || auth.errors.generic;
  }
}

interface ApiFailure {
  ok: false;
  error: { code: string; message: string; field?: string };
}

export function OnboardingFlow({
  auth,
  locale,
  siteKey,
}: {
  auth: AuthMessages;
  locale: "sv" | "en";
  siteKey?: string;
}) {
  const [phase, setPhase] = useState<"age" | "account">("age");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [ageError, setAgeError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function continueFromAgeGate() {
    if (!ageConfirmed) {
      setAgeError(auth.ageRequired);
      return;
    }
    setAgeError(null);
    setPhase("account");
  }

  async function handleRegister(event: React.FormEvent<HTMLFormElement>) {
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
      const response = await fetch("/api/auth/register", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: String(data.get("username") ?? ""),
          password: String(data.get("password") ?? ""),
          email: String(data.get("email") ?? ""),
          ageGateAccepted: true,
          locale,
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
      const failure = payload && !payload.ok ? payload.error : undefined;
      setError(errorMessageFor(failure?.code, auth, failure?.message ?? auth.errors.generic));
      setSubmitting(false);
    } catch {
      setError(auth.errors.network);
      setSubmitting(false);
    }
  }

  if (phase === "age") {
    return (
      <section className="mx-auto w-full max-w-md rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">{auth.ageBadge}</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{auth.ageTitle}</h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">{auth.ageBody}</p>

        <label className="mt-6 flex items-start gap-3 rounded-2xl border border-mist/20 bg-ink/50 p-4 text-sm">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => setAgeConfirmed(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-gold"
          />
          <span>
            {auth.ageConfirm}{" "}
            <a className="text-gold underline" href="/legal/terms">
              {auth.ageTerms}
            </a>{" "}
            ·{" "}
            <a className="text-gold underline" href="/legal/privacy">
              {auth.agePrivacy}
            </a>
          </span>
        </label>
        {ageError ? (
          <p role="alert" className="mt-3 text-sm text-coral">
            {ageError}
          </p>
        ) : null}

        <button
          type="button"
          onClick={continueFromAgeGate}
          className="mt-6 w-full rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink hover:bg-gold/90"
        >
          {auth.ageContinue}
        </button>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-md rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-gold">
        {auth.createBadge}
      </p>
      <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{auth.createTitle}</h1>
      <p className="mt-3 text-sm leading-relaxed text-mist">{auth.createIntro}</p>

      <form onSubmit={handleRegister} className="mt-6 space-y-4" noValidate>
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
            pattern="[A-Za-z0-9_]+"
            className="mt-1.5 w-full rounded-xl border border-mist/25 bg-ink/70 px-4 py-3 text-base outline-none focus:border-gold"
          />
          <p className="mt-1 text-xs text-mist/80">{auth.usernameHint}</p>
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-medium">
            {auth.password}
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={10}
            maxLength={128}
            className="mt-1.5 w-full rounded-xl border border-mist/25 bg-ink/70 px-4 py-3 text-base outline-none focus:border-gold"
          />
          <p className="mt-1 text-xs text-mist/80">{auth.passwordHint}</p>
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium">
            {auth.email}
          </label>
          <input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            maxLength={254}
            className="mt-1.5 w-full rounded-xl border border-mist/25 bg-ink/70 px-4 py-3 text-base outline-none focus:border-gold"
          />
          <p className="mt-1 text-xs text-mist/80">{auth.emailHint}</p>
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
          {submitting ? auth.submitting : auth.submitCreate}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-mist">
        {auth.haveAccount}{" "}
        <a className="font-semibold text-gold underline" href="/login">
          {auth.signInLink}
        </a>
      </p>
    </section>
  );
}
