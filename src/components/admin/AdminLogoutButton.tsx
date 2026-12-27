"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function AdminLogoutButton() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleLogout()}
      disabled={loggingOut}
      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)] disabled:opacity-60"
    >
      <LogOut size={14} strokeWidth={1.6} />
      <span>{loggingOut ? "Keluar..." : "Keluar"}</span>
    </button>
  );
}
