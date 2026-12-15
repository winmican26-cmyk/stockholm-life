import { getLocale, getMessages } from "@/messages";

export default async function OfflinePage() {
  const locale = await getLocale();
  const messages = getMessages(locale);

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-xl place-items-center px-5 py-10">
      <section className="w-full rounded-2xl border border-mist/20 bg-deep-sea/70 p-7 text-center">
        <span
          aria-hidden="true"
          className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gold font-bold text-ink"
        >
          SL
        </span>
        <h1 className="mt-5 text-2xl font-bold tracking-tight">{messages.pwa.offlineTitle}</h1>
        <p className="mt-3 text-sm leading-relaxed text-mist">{messages.pwa.offlineBody}</p>
        <a
          href="/"
          className="mt-6 inline-flex items-center rounded-full bg-gold px-6 py-3 text-sm font-semibold text-ink"
        >
          {messages.pwa.offlineRetry}
        </a>
      </section>
    </main>
  );
}
