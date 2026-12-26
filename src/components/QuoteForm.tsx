"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Check, ArrowRight, Copy, Loader2, AlertCircle } from "lucide-react";
import type { CreateQuoteResult } from "@/types/coldchain";

interface QuoteFormState {
  company: string;
  contact: string;
  route: string;
  tempClass: string;
  frequency: string;
  notes: string;
}

const INITIAL_FORM: QuoteFormState = {
  company: "",
  contact: "",
  route: "JKT-SBY",
  tempClass: "Frozen (-18°C s.d. -22°C)",
  frequency: "Mingguan (1-3 rit)",
  notes: "",
};

export function QuoteForm() {
  const [form, setForm] = useState<QuoteFormState>(INITIAL_FORM);
  const [error, setError] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<CreateQuoteResult | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) {
      return;
    }

    const companyName = form.company.trim();
    const contact = form.contact.trim();

    if (!companyName || !contact) {
      setError("Mohon lengkapi nama perusahaan dan kontak yang dapat dihubungi.");
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName,
          contact,
          routeCode: form.route,
          tempClass: form.tempClass,
          frequency: form.frequency,
          notes: form.notes.trim(),
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | (CreateQuoteResult & { error?: string })
        | { error?: string }
        | null;

      if (!response.ok || !payload || !("trackingCode" in payload)) {
        const message =
          payload && typeof payload.error === "string" && payload.error.trim()
            ? payload.error
            : "Permintaan penawaran gagal diproses. Silakan periksa data lalu coba lagi.";
        setError(message);
        return;
      }

      setSubmitted(payload);
      setCopied(false);
    } catch {
      setError(
        "Koneksi ke server terganggu. Pastikan jaringan stabil lalu kirim ulang permintaan.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-xl bg-white p-7 text-[var(--ink)] sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#16a34a]/12 text-[#16a34a]">
              <Check size={18} strokeWidth={1.8} />
            </span>
            <div>
              <h3 className="text-[22px] font-medium tracking-[-0.02em]">
                Permintaan penawaran tercatat
              </h3>
              <p className="mt-1 text-[14px] text-[var(--ink-secondary)]">
                Simpan kode referensi ini. Setelah penawaran disetujui tim
                operasional, kode akses portal pantau akan dikirimkan ke kontak
                Anda.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center rounded-full border border-[#0284c7]/25 bg-[#0284c7]/8 px-3 py-1 text-[12px] font-medium text-[var(--accent)]">
            {submitted.status}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)] px-4 py-3.5">
          <div>
            <p className="text-[12px] text-[var(--ink-muted)]">
              Kode pengiriman
            </p>
            <p className="mt-0.5 text-[20px] font-semibold tracking-[-0.01em] text-[var(--ink)] tabular-nums">
              {submitted.trackingCode}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleCopyCode(submitted.trackingCode)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
          >
            {copied ? (
              <>
                <Check size={15} strokeWidth={1.6} className="text-[#16a34a]" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy size={15} strokeWidth={1.5} />
                <span>Salin kode</span>
              </>
            )}
          </button>
        </div>

        <dl className="mt-6 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] text-[14px]">
          <div className="flex justify-between gap-4 py-3.5">
            <dt className="text-[var(--ink-muted)]">Perusahaan</dt>
            <dd className="text-right font-medium text-[var(--ink)]">
              {submitted.companyName}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3.5">
            <dt className="text-[var(--ink-muted)]">Kontak</dt>
            <dd className="text-right text-[var(--ink)]">{submitted.contact}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3.5">
            <dt className="text-[var(--ink-muted)]">Koridor</dt>
            <dd className="text-right font-medium text-[var(--accent)] tabular-nums">
              {submitted.routeCode}
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3.5">
            <dt className="text-[var(--ink-muted)]">Kelas suhu</dt>
            <dd className="text-right text-[var(--ink)]">{submitted.tempClass}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3.5">
            <dt className="text-[var(--ink-muted)]">Frekuensi</dt>
            <dd className="text-right text-[var(--ink)]">{submitted.frequency}</dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link
            href="/pantau"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
          >
            <span>Buka portal pantau</span>
            <ArrowRight size={16} strokeWidth={1.5} />
          </Link>
          <button
            type="button"
            onClick={() => {
              setSubmitted(null);
              setError("");
              setCopied(false);
              setForm(INITIAL_FORM);
            }}
            className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--hairline-strong)] px-6 text-[14px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
          >
            Buat permintaan baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-white p-7 text-[var(--ink)] sm:p-10"
      noValidate
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="company" className="text-[13px] font-medium text-[var(--ink)]">
            Nama perusahaan
          </label>
          <input
            id="company"
            type="text"
            placeholder="PT Sumber Pangan Nusantara"
            value={form.company}
            disabled={submitting}
            onChange={(e) => setForm({ ...form, company: e.target.value })}
            className="h-11 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="contact" className="text-[13px] font-medium text-[var(--ink)]">
            Email atau WhatsApp
          </label>
          <input
            id="contact"
            type="text"
            placeholder="operasional@perusahaan.co.id"
            value={form.contact}
            disabled={submitting}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            className="h-11 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="route" className="text-[13px] font-medium text-[var(--ink)]">
            Koridor pengiriman
          </label>
          <select
            id="route"
            value={form.route}
            disabled={submitting}
            onChange={(e) => setForm({ ...form, route: e.target.value })}
            className="h-11 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
          >
            <option value="JKT-BDG">JKT-BDG (Jakarta ke Bandung)</option>
            <option value="JKT-SMG">JKT-SMG (Jakarta ke Semarang)</option>
            <option value="JKT-SBY">JKT-SBY (Jakarta ke Surabaya)</option>
            <option value="SBY-DPS">SBY-DPS (Surabaya ke Denpasar)</option>
            <option value="JKT-BDL">JKT-BDL (Jakarta ke Lampung)</option>
            <option value="JKT-PLM">JKT-PLM (Jakarta ke Palembang)</option>
            <option value="JKT-MDN">JKT-MDN (Jakarta ke Medan)</option>
            <option value="BDG-YGY">BDG-YGY (Bandung ke Yogyakarta)</option>
            <option value="LAINNYA">Rute khusus antar kota</option>
          </select>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="tempClass" className="text-[13px] font-medium text-[var(--ink)]">
            Kelas suhu
          </label>
          <select
            id="tempClass"
            value={form.tempClass}
            disabled={submitting}
            onChange={(e) => setForm({ ...form, tempClass: e.target.value })}
            className="h-11 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
          >
            <option>Chilled (+2°C s.d. +4°C)</option>
            <option>Frozen (-18°C s.d. -22°C)</option>
            <option>Multi-Temp (Dual Zone)</option>
          </select>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <label htmlFor="frequency" className="text-[13px] font-medium text-[var(--ink)]">
          Estimasi frekuensi
        </label>
        <select
          id="frequency"
          value={form.frequency}
          disabled={submitting}
          onChange={(e) => setForm({ ...form, frequency: e.target.value })}
          className="h-11 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
        >
          <option>Sekali kirim (spot shipment)</option>
          <option>Mingguan (1-3 rit)</option>
          <option>Rutin harian (kontrak B2B)</option>
        </select>
      </div>

      <div className="mt-6 flex flex-col gap-2">
        <label htmlFor="notes" className="text-[13px] font-medium text-[var(--ink)]">
          Catatan muatan <span className="font-normal text-[var(--ink-muted)]">(opsional)</span>
        </label>
        <textarea
          id="notes"
          rows={3}
          placeholder="Jenis barang, estimasi berat per pengiriman, atau jam bongkar"
          value={form.notes}
          disabled={submitting}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 py-2.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
        />
      </div>

      {error && (
        <div
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#dc2626]/25 bg-[#dc2626]/6 px-3.5 py-3 text-[13px] text-[#dc2626]"
          role="alert"
        >
          <AlertCircle size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-[12px] text-[var(--ink-muted)]">
          Permintaan akan mendapat kode pelacakan untuk ditinjau tim dispatch.
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--navy)] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:cursor-not-allowed disabled:opacity-65"
        >
          {submitting ? (
            <>
              <Loader2 size={16} strokeWidth={1.6} className="animate-spin" />
              <span>Mengirim permintaan...</span>
            </>
          ) : (
            <>
              <span>Kirim permintaan</span>
              <ArrowRight size={16} strokeWidth={1.5} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
