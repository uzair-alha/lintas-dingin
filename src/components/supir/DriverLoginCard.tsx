"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, User, AlertCircle, Loader2 } from "lucide-react";

export function DriverLoginCard() {
  const router = useRouter();
  const [driverCode, setDriverCode] = useState("");
  const [pin, setPin] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = driverCode.trim().toUpperCase();
    const cleanPin = pin.trim();

    if (!code || !cleanPin) {
      setError("Masukkan kode supir dan PIN terlebih dahulu.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const response = await fetch("/api/supir/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ driverCode: code, pin: cleanPin }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        setError(body?.error || "Kode supir atau PIN tidak sesuai.");
        setSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setError("Gagal menghubungi server. Silakan coba kembali.");
      setSubmitting(false);
    }
  }

  function fillDemoDriver() {
    setDriverCode("DRV-02");
    setPin("1234");
    setError("");
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-4.5rem)] max-w-[460px] items-center justify-center px-5 py-10">
      <div className="w-full overflow-hidden rounded-2xl border border-[var(--hairline)] bg-white">
        {/* Photographic Maritime Navy top card header */}
        <div className="relative h-40 w-full overflow-hidden bg-[var(--navy)]">
          <Image
            src="/images/fleet-showcase.jpg"
            alt="Armada reefer Lintas Dingin siap beroperasi"
            fill
            priority
            sizes="460px"
            className="object-cover object-center opacity-55"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a2239] via-[#0a2239]/55 to-[#0a2239]/25"
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full flex-col justify-end p-6 text-white">
            <h1 className="text-[24px] font-medium tracking-[-0.025em]">
              Masuk aplikasi supir
            </h1>
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <p className="text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
            Akses mobile untuk melihat tugas aktif, memperbarui tahap
            perjalanan, dan mencatat suhu kabin langsung dari lapangan.
          </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="driver-code"
              className="text-[13px] font-medium text-[var(--ink)]"
            >
              Kode supir
            </label>
            <div className="relative">
              <User
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                id="driver-code"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="Contoh: DRV-02"
                value={driverCode}
                onChange={(e) => setDriverCode(e.target.value)}
                disabled={submitting}
                className="h-12 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 pr-3.5 pl-10 text-[15px] uppercase text-[var(--ink)] tabular-nums placeholder:normal-case placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="driver-pin"
              className="text-[13px] font-medium text-[var(--ink)]"
            >
              PIN supir
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                strokeWidth={1.5}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                id="driver-pin"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                placeholder="Masukkan PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                disabled={submitting}
                className="h-12 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 pr-3.5 pl-10 text-[15px] tracking-[0.14em] text-[var(--ink)] tabular-nums placeholder:tracking-normal placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-[#dc2626]/20 bg-[#dc2626]/6 px-3.5 py-2.5 text-[13px] text-[#b91c1c]"
            >
              <AlertCircle
                size={15}
                strokeWidth={1.6}
                className="mt-0.5 shrink-0"
              />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 size={16} strokeWidth={1.6} className="animate-spin" />
                <span>Memverifikasi</span>
              </>
            ) : (
              <>
                <span>Masuk</span>
                <ArrowRight size={16} strokeWidth={1.5} />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--hairline)] pt-5 text-[12px] text-[var(--ink-muted)]">
          <span className="tabular-nums">
            Demo: <strong className="font-medium text-[var(--ink)]">DRV-02</strong> · PIN{" "}
            <strong className="font-medium text-[var(--ink)]">1234</strong>
          </span>
          <button
            type="button"
            onClick={fillDemoDriver}
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Isi kode demo
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
