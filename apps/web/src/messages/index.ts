import { headers } from "next/headers";
import { en, type Messages } from "./en";
import { sv } from "./sv";

export type Locale = "sv" | "en";
export type { Messages };

export function resolveLocale(acceptLanguage: string | null): Locale {
  if (!acceptLanguage) {
    return "sv";
  }
  const first = acceptLanguage.split(",")[0]?.trim().toLowerCase() ?? "";
  return first.startsWith("en") ? "en" : "sv";
}

export async function getLocale(): Promise<Locale> {
  const requestHeaders = await headers();
  return resolveLocale(requestHeaders.get("accept-language"));
}

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? en : sv;
}
