"use client";

import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface InstallButtonProps {
  label: string;
}

/**
 * Shows a native install button when the browser fires beforeinstallprompt
 * (Chromium/Android). iOS users install via Share → Add to Home Screen, and
 * desktop users via the address-bar install icon.
 */
export function InstallButton({ label }: InstallButtonProps) {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => {
        void promptEvent.prompt();
        setPromptEvent(null);
      }}
      className="inline-flex items-center rounded-full border border-gold/60 bg-gold/10 px-6 py-3 text-sm font-semibold text-gold hover:bg-gold/20"
    >
      {label}
    </button>
  );
}
