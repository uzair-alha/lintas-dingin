"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";

export function ClientLogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/pantau/auth", { method: "DELETE" });
      router.push("/pantau");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[13px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)] disabled:opacity-60"
    >
      {loading ? (
        <Loader2 size={14} strokeWidth={1.6} className="animate-spin" />
      ) : (
        <LogOut size={14} strokeWidth={1.5} />
      )}
      <span>Keluar sesi pantau</span>
    </button>
  );
}
