"use client";

import { useState } from "react";

/**
 * Signs out via POST /api/auth/logout (same-origin CSRF-protected) and returns
 * to the landing page. With `all`, revokes every session for the account.
 */
export function LogoutButton({
  label,
  signingOut,
  all = false,
}: {
  label: string;
  signingOut: string;
  all?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await fetch(all ? "/api/auth/logout-all" : "/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
      window.location.assign("/");
    } catch {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="inline-flex rounded-full border border-mist/30 px-5 py-2.5 text-sm font-semibold hover:border-frost disabled:opacity-60"
    >
      {busy ? signingOut : label}
    </button>
  );
}
