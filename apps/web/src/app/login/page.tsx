import { redirect } from "next/navigation";
import { getLocale, getMessages } from "@/messages";
import { getPageSession, onboardingRouteForStep } from "@/server/guards";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const session = await getPageSession();
  if (session) {
    redirect(onboardingRouteForStep(session.onboardingStep));
  }
  const locale = await getLocale();
  const messages = getMessages(locale);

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
      <LoginForm auth={messages.auth} siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY} />
    </main>
  );
}
