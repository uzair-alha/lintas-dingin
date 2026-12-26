"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, AlertCircle } from "lucide-react";

interface AdminLoginCardProps {
  showDemoHint: boolean;
}

export function AdminLoginCard({ showDemoHint }: AdminLoginCardProps) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = pin.trim();
    if (!trimmed) {
      setError("Masukkan PIN akses operasional terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/admin/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pin: trimmed }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error || "PIN akses tidak sesuai.");
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Gagal menghubungi server otentikasi. Silakan coba kembali.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-[1360px] items-center justify-center px-6 py-12 md:px-10">
      <div className="w-full max-w-[420px] rounded-xl border border-[var(--hairline)] bg-white p-7 sm:p-9">
        <h1 className="text-[24px] font-medium tracking-[-0.025em] text-[var(--ink)]">
          Masuk panel operasional
        </h1>

        <p className="mt-2.5 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
          Masukkan PIN dispatch untuk meninjau permintaan masuk, menugaskan
          armada dan supir, serta mencatat suhu kabin.
        </p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
          <div className="flex flex-col gap-2">
            <label
              htmlFor="admin-pin"
              className="text-[13px] font-medium text-[var(--ink)]"
            >
              PIN akses
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                id="admin-pin"
                name="pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                placeholder="Masukkan 6 digit PIN"
                value={pin}
                onChange={(event) => setPin(event.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 pr-3.5 pl-10 text-[15px] tracking-[0.12em] text-[var(--ink)] tabular-nums placeholder:tracking-normal placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-[#dc2626]/20 bg-[#dc2626]/5 px-3.5 py-2.5 text-[13px] text-[#b91c1c]"
            >
              <AlertCircle
                size={16}
                strokeWidth={1.5}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span>{submitting ? "Memverifikasi PIN" : "Masuk"}</span>
            <ArrowRight size={16} strokeWidth={1.5} />
          </button>
        </form>

        {showDemoHint && (
          <p className="mt-6 border-t border-[var(--hairline)] pt-5 text-[12px] text-[var(--ink-muted)] tabular-nums">
            PIN demo portofolio: <span className="font-medium text-[var(--ink)]">202604</span>
          </p>
        )}
      </div>
    </div>
  );
}
