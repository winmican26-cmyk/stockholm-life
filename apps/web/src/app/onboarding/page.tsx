import { redirect } from "next/navigation";
import { getLocale, getMessages } from "@/messages";
import { getPageSession, onboardingRouteForStep } from "@/server/guards";
import { OnboardingFlow } from "./onboarding-flow";

export default async function OnboardingPage() {
  const session = await getPageSession();
  const locale = await getLocale();
  const messages = getMessages(locale);

  if (session) {
    if (session.onboardingStep === "age_gate" || session.onboardingStep === "account") {
      // Terminal state: the account exists already, so never redirect back into
      // the public age-gate/registration flow (would loop with /account).
      return (
        <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10 sm:px-8">
          <section className="rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {messages.onboarding.nextTitle}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-mist">{messages.onboarding.nextBody}</p>
            <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl bg-ink/60 p-4">
                <dt className="text-xs text-mist">{messages.account.username}</dt>
                <dd className="mt-1 font-semibold">{session.username}</dd>
              </div>
              <div className="rounded-2xl bg-ink/60 p-4">
                <dt className="text-xs text-mist">{messages.account.onboardingStep}</dt>
                <dd className="mt-1 font-semibold">{session.onboardingStep}</dd>
              </div>
            </dl>
            <a
              href="/account"
              className="mt-6 inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:bg-gold/90"
            >
              {messages.account.title}
            </a>
          </section>
        </main>
      );
    }
    redirect(onboardingRouteForStep(session.onboardingStep));
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col justify-center px-5 py-10 sm:px-8">
      <a
        href="/"
        className="mb-8 inline-flex items-center gap-3 self-start text-sm font-semibold tracking-tight"
      >
        <span
          aria-hidden="true"
          className="grid h-9 w-9 place-items-center rounded-full bg-gold font-bold text-ink"
        >
          SL
        </span>
        Stockholm Life
      </a>
      <OnboardingFlow
        auth={messages.auth}
        locale={locale}
        siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
      />
    </main>
  );
}
