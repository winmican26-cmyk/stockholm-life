import { redirect } from "next/navigation";
import { LogoutButton } from "@/app/logout-button";
import { getLocale, getMessages } from "@/messages";
import { onboardingRouteForStep, requirePageSession } from "@/server/guards";

export default async function CharacterStepPage() {
  const session = await requirePageSession();
  if (session.onboardingStep === "account" || session.onboardingStep === "age_gate") {
    redirect(onboardingRouteForStep(session.onboardingStep));
  }
  const locale = await getLocale();
  const messages = getMessages(locale);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10 sm:px-8">
      <section className="rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          {messages.onboarding.badge}
        </p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">
          {messages.onboarding.nextTitle}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">{messages.onboarding.nextBody}</p>

        <dl className="mt-6 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl bg-ink/60 p-4">
            <dt className="text-xs text-mist">{messages.account.username}</dt>
            <dd className="mt-1 font-semibold">{session.username}</dd>
          </div>
          <div className="rounded-2xl bg-ink/60 p-4">
            <dt className="text-xs text-mist">{messages.onboarding.stepLabel}</dt>
            <dd className="mt-1 font-semibold">{messages.onboarding.stepValue}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <a
            href="/account"
            className="inline-flex rounded-full border border-mist/30 px-5 py-2.5 text-sm font-semibold hover:border-frost"
          >
            {messages.account.title}
          </a>
          <LogoutButton
            label={messages.onboarding.signOut}
            signingOut={messages.account.signingOut}
          />
        </div>
      </section>
    </main>
  );
}
