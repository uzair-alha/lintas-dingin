"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  KeyRound,
  Package,
  ArrowRight,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface TrackingSearchFormProps {
  initialCode?: string;
  compact?: boolean;
  showDemoHelper?: boolean;
  lockCodeInput?: boolean;
}

export function TrackingSearchForm({
  initialCode = "",
  compact = false,
  showDemoHelper = false,
  lockCodeInput = false,
}: TrackingSearchFormProps) {
  const router = useRouter();
  const [trackingCode, setTrackingCode] = useState<string>(initialCode);
  const [accessCode, setAccessCode] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) {
      return;
    }

    const normalizedTracking = trackingCode.trim().toUpperCase();
    const normalizedAccess = accessCode.trim().toUpperCase();

    if (!normalizedTracking) {
      setError("Masukkan kode pengiriman terlebih dahulu.");
      return;
    }
    if (!normalizedAccess) {
      setError("Masukkan kode akses klien yang diterima setelah persetujuan.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/pantau/auth", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          trackingCode: normalizedTracking,
          accessCode: normalizedAccess,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { authorized?: boolean; portalPath?: string; error?: string }
        | null;

      if (!response.ok || !payload?.authorized || !payload.portalPath) {
        setError(
          payload?.error ||
            "Kode pengiriman atau kode akses tidak valid, atau permintaan belum disetujui tim operasional.",
        );
        return;
      }

      router.push(payload.portalPath);
      router.refresh();
    } catch {
      setError("Koneksi ke server terganggu. Silakan coba beberapa saat lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoCredentials() {
    setTrackingCode("LD-2026-0041");
    setAccessCode("LD419X");
    setError("");
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full">
      <div
        className={`grid gap-3 ${
          compact
            ? "sm:grid-cols-12"
            : "rounded-xl border border-[var(--hairline)] bg-white p-4 sm:grid-cols-12 sm:p-5"
        }`}
      >
        <div className="relative sm:col-span-5">
          <label
            htmlFor="tracking-code-input"
            className="mb-1.5 block text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            Kode pengiriman
          </label>
          <div className="relative">
            <Package
              size={16}
              strokeWidth={1.5}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              id="tracking-code-input"
              type="text"
              value={trackingCode}
              readOnly={lockCodeInput}
              disabled={submitting}
              onChange={(e) => {
                setTrackingCode(e.target.value);
                if (error) setError("");
              }}
              placeholder="Contoh: LD-2026-0041"
              autoComplete="off"
              spellCheck={false}
              className="h-11 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 pl-10 pr-3.5 text-[14px] uppercase text-[var(--ink)] placeholder:normal-case placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60 tabular-nums"
            />
          </div>
        </div>

        <div className="relative sm:col-span-4">
          <label
            htmlFor="tracking-access-input"
            className="mb-1.5 block text-[12px] font-medium text-[var(--ink-secondary)]"
          >
            Kode akses klien
          </label>
          <div className="relative">
            <KeyRound
              size={16}
              strokeWidth={1.5}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              id="tracking-access-input"
              type="password"
              value={accessCode}
              disabled={submitting}
              onChange={(e) => {
                setAccessCode(e.target.value);
                if (error) setError("");
              }}
              placeholder="6 karakter dari konfirmasi"
              autoComplete="off"
              spellCheck={false}
              className="h-11 w-full rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 pl-10 pr-3.5 text-[14px] uppercase text-[var(--ink)] placeholder:normal-case placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60 tabular-nums"
            />
          </div>
        </div>

        <div className="flex items-end sm:col-span-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 size={16} strokeWidth={1.6} className="animate-spin" />
                <span>Memverifikasi</span>
              </>
            ) : (
              <>
                <span>Masuk portal</span>
                <ArrowRight size={15} strokeWidth={1.5} />
              </>
            )}
          </button>
        </div>
      </div>

      {showDemoHelper && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[13px] text-slate-300">
          <span>
            Mode peninjauan portofolio: coba kode{" "}
            <strong className="font-medium text-white tabular-nums">
              LD-2026-0041
            </strong>{" "}
            dengan kode akses{" "}
            <strong className="font-medium text-white tabular-nums">
              LD419X
            </strong>
          </span>
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[var(--accent-ice)] hover:underline"
          >
            <span>Isi kode demo</span>
            <ArrowRight size={14} strokeWidth={1.5} />
          </button>
        </div>
      )}

      {error && (
        <div
          className={`mt-3 flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-[13px] ${
            compact
              ? "border-[#dc2626]/25 bg-[#dc2626]/6 text-[#b91c1c]"
              : "border-[#fca5a5]/30 bg-[#7f1d1d]/40 text-[#fecaca]"
          }`}
          role="alert"
        >
          <AlertCircle size={15} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </form>
  );
}
