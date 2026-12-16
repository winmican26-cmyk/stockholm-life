import { LogoutButton } from "@/app/logout-button";
import { getLocale, getMessages } from "@/messages";
import { onboardingRouteForStep, requirePageSession } from "@/server/guards";

const dateFormat: Record<"sv" | "en", Intl.DateTimeFormat> = {
  sv: new Intl.DateTimeFormat("sv-SE", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }),
  en: new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Stockholm",
  }),
};

export default async function AccountPage() {
  const session = await requirePageSession();
  const locale = await getLocale();
  const messages = getMessages(locale);
  const format = dateFormat[locale];
  const resumeHref =
    session.onboardingStep === "age_gate" || session.onboardingStep === "account"
      ? "/onboarding"
      : onboardingRouteForStep(session.onboardingStep);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-5 py-10 sm:px-8">
      <section className="rounded-3xl border border-mist/15 bg-deep-sea/70 p-6 sm:p-8">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{messages.account.title}</h1>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex items-baseline justify-between gap-4 rounded-2xl bg-ink/60 px-4 py-3">
            <dt className="text-mist">{messages.account.username}</dt>
            <dd className="font-semibold">{session.username}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 rounded-2xl bg-ink/60 px-4 py-3">
            <dt className="text-mist">{messages.account.email}</dt>
            <dd className="font-semibold">{session.email ?? messages.account.emailNone}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 rounded-2xl bg-ink/60 px-4 py-3">
            <dt className="text-mist">{messages.account.locale}</dt>
            <dd className="font-semibold">{session.locale.toUpperCase()}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 rounded-2xl bg-ink/60 px-4 py-3">
            <dt className="text-mist">{messages.account.memberSince}</dt>
            <dd className="font-semibold">{format.format(session.createdAt)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 rounded-2xl bg-ink/60 px-4 py-3">
            <dt className="text-mist">{messages.account.sessionExpires}</dt>
            <dd className="font-semibold">{format.format(session.sessionExpiresAt)}</dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href={resumeHref}
            className="inline-flex rounded-full bg-gold px-5 py-2.5 text-sm font-semibold text-ink hover:bg-gold/90"
          >
            {messages.account.resume}
          </a>
          <LogoutButton label={messages.account.signOut} signingOut={messages.account.signingOut} />
          <LogoutButton
            label={messages.account.signOutAll}
            signingOut={messages.account.signingOut}
            all
          />
        </div>
      </section>
    </main>
  );
}
