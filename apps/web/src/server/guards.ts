import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { onboardingPathForStep } from "@/lib/onboarding";
import { getPool } from "./db";
import { resolveSession, SESSION_COOKIE_NAME, type SessionAccount } from "./session";

/** Resolves the signed-in account for a server component, or null. */
export async function getPageSession(): Promise<SessionAccount | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  try {
    return await resolveSession(getPool(), token, new Date());
  } catch (error) {
    console.error("[guards] session lookup failed", error);
    return null;
  }
}

/** Server-side protection for account pages: redirects to sign-in when absent. */
export async function requirePageSession(): Promise<SessionAccount> {
  const session = await getPageSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

/**
 * Where an authenticated account should continue onboarding. M1 only has the
 * account step; character creation and later steps are delivered in M2+.
 */
export function onboardingRouteForStep(step: string): string {
  return onboardingPathForStep(step);
}
