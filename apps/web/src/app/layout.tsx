import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { getLocale, getMessages } from "@/messages";
import { ServiceWorkerRegister } from "./sw-register";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#071b26",
};

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const messages = getMessages(locale);
  return {
    title: messages.meta.title,
    description: messages.meta.description,
    applicationName: "Stockholm Life",
    robots: { index: true, follow: true },
    appleWebApp: {
      capable: true,
      title: "Stockholm Life",
      statusBarStyle: "black-translucent",
    },
    formatDetection: { telephone: false },
  };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
