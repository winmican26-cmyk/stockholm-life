import { notFound } from "next/navigation";
import { getLocale, getMessages } from "@/messages";

const DOCS = ["terms", "privacy", "cookies"] as const;
type Doc = (typeof DOCS)[number];

function isDoc(value: string): value is Doc {
  return (DOCS as readonly string[]).includes(value);
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  if (!isDoc(doc)) {
    notFound();
  }
  const locale = await getLocale();
  const messages = getMessages(locale);
  const title =
    doc === "terms"
      ? messages.legal.termsTitle
      : doc === "privacy"
        ? messages.legal.privacyTitle
        : messages.legal.cookiesTitle;
  const body =
    doc === "terms"
      ? messages.legal.termsBody
      : doc === "privacy"
        ? messages.legal.privacyBody
        : messages.legal.cookiesBody;

  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 rounded-2xl border border-coral/40 bg-coral/10 p-4 text-sm leading-relaxed text-frost/90">
        {messages.legal.draft}
      </p>
      <p className="mt-6 text-base leading-relaxed text-mist">{body}</p>
      <a
        href="/"
        className="mt-10 inline-flex rounded-full border border-mist/30 px-5 py-2.5 text-sm font-semibold hover:border-frost"
      >
        {messages.legal.backHome}
      </a>
    </main>
  );
}
