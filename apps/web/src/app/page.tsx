import { brand } from "@stockholmlife/ui";
import { getLocale, getMessages } from "@/messages";
import { trackFunnelEvent } from "@/server/analytics";
import { InstallButton } from "./install-button";

const toneClass: Record<string, string> = {
  gold: "bg-gold",
  mist: "bg-mist",
  coral: "bg-coral",
};

export default async function LandingPage() {
  const locale = await getLocale();
  const messages = getMessages(locale);
  trackFunnelEvent("landing_viewed", { surface: "landing", locale });

  return (
    <main className="mx-auto min-h-dvh w-full max-w-6xl px-5 pb-14 pt-6 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-full bg-gold font-bold text-ink"
          >
            SL
          </span>
          <span className="text-lg font-semibold tracking-tight">{brand.name}</span>
        </div>
        <nav className="flex items-center gap-4 text-sm text-mist sm:gap-7" aria-label="Primary">
          <a className="hidden hover:text-frost sm:inline" href="#how-it-works">
            {messages.nav.howItWorks}
          </a>
          <a className="hidden hover:text-frost sm:inline" href="#city">
            {messages.nav.city}
          </a>
          <a
            className="rounded-full border border-mist/30 px-3 py-1 text-xs font-medium text-frost hover:border-frost"
            href="/login"
          >
            {messages.nav.signIn}
          </a>
        </nav>
      </header>

      <section className="grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          <p className="inline-flex rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-xs font-medium tracking-wide text-gold">
            {messages.hero.badge}
          </p>
          <h1 className="mt-6 max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
            {messages.hero.title}
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
            {messages.hero.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="/onboarding"
              className="inline-flex items-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink hover:bg-gold/90"
            >
              {messages.hero.ctaPrimary}
            </a>
            <InstallButton label={messages.pwa.install} />
            <a
              href="#how-it-works"
              className="inline-flex items-center rounded-full border border-mist/35 px-6 py-3 text-sm font-semibold text-frost hover:border-frost"
            >
              {messages.hero.ctaSecondary}
            </a>
          </div>
          <p className="mt-5 max-w-lg text-xs leading-relaxed text-mist/80">{messages.hero.note}</p>
        </div>

        <aside
          aria-label={messages.phone.appTitle}
          className="mx-auto w-full max-w-sm rounded-[2rem] border border-mist/20 bg-deep-sea/90 p-5 shadow-2xl shadow-black/30"
        >
          <div className="flex items-center justify-between text-xs text-mist">
            <span className="font-semibold uppercase tracking-widest">
              {messages.phone.appTitle}
            </span>
            <span>{messages.phone.time}</span>
          </div>

          <div className="mt-4 rounded-2xl bg-ink/70 p-4">
            <h2 className="text-sm font-semibold">{messages.phone.needsTitle}</h2>
            <ul className="mt-3 space-y-2.5">
              {messages.phone.needs.map((need) => (
                <li key={need.label} className="text-xs">
                  <div className="flex justify-between text-mist">
                    <span>{need.label}</span>
                    <span>{need.value}</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-frost/10">
                    <div
                      className={`h-full rounded-full ${toneClass[need.tone] ?? "bg-mist"}`}
                      style={{ width: `${need.value}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-3 rounded-2xl border border-gold/30 bg-gold/10 p-4">
            <p className="text-xs font-semibold text-gold">{messages.phone.notificationTitle}</p>
            <p className="mt-1 text-xs leading-relaxed text-frost/90">
              {messages.phone.notificationBody}
            </p>
          </div>

          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-ink/70 p-4">
              <dt className="text-mist">{messages.phone.balanceLabel}</dt>
              <dd className="mt-1 text-base font-semibold">{messages.phone.balanceValue}</dd>
            </div>
            <div className="rounded-2xl bg-ink/70 p-4">
              <dt className="text-mist">{messages.phone.shiftLabel}</dt>
              <dd className="mt-1 leading-snug">{messages.phone.shiftValue}</dd>
            </div>
          </dl>
        </aside>
      </section>

      <section id="how-it-works" className="scroll-mt-8 border-t border-mist/15 py-14">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{messages.steps.title}</h2>
        <p className="mt-2 max-w-2xl text-sm text-mist sm:text-base">{messages.steps.intro}</p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {messages.steps.items.map((step, index) => (
            <li key={step.title} className="rounded-2xl border border-mist/15 bg-deep-sea/55 p-5">
              <span className="text-xs font-semibold text-gold">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-sm font-semibold sm:text-base">{step.title}</h3>
              <p className="mt-2 text-xs leading-relaxed text-mist sm:text-sm">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="city" className="scroll-mt-8 border-t border-mist/15 py-14">
        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{messages.city.title}</h2>
        <p className="mt-2 max-w-2xl text-sm text-mist sm:text-base">{messages.city.intro}</p>

        <div className="mt-6">
          <h3 className="text-xs font-semibold uppercase tracking-widest text-mist/80">
            {messages.city.districtsLabel}
          </h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {messages.city.districts.map((district) => (
              <li
                key={district}
                className="rounded-full border border-mist/25 bg-deep-sea/55 px-4 py-1.5 text-sm"
              >
                {district}
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {messages.city.features.map((feature) => (
            <article key={feature.title} className="rounded-2xl bg-deep-sea/55 p-5">
              <h3 className="text-base font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t border-mist/15 pt-8 text-xs leading-relaxed text-mist/75">
        <nav className="mb-4 flex flex-wrap gap-5 text-sm text-mist" aria-label="Legal">
          <a className="hover:text-frost" href="/legal/terms">
            {messages.footer.terms}
          </a>
          <a className="hover:text-frost" href="/legal/privacy">
            {messages.footer.privacy}
          </a>
          <a className="hover:text-frost" href="/legal/cookies">
            {messages.footer.cookies}
          </a>
        </nav>
        <p className="max-w-3xl">{messages.footer.disclaimer}</p>
        <p className="mt-3">{messages.footer.copyright}</p>
      </footer>
    </main>
  );
}
