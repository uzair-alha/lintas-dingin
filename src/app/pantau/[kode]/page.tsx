import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, Lock, ShieldCheck, SearchX } from "lucide-react";
import { PortalNavbar } from "@/components/PortalNavbar";
import { TrackingSearchForm } from "@/components/TrackingSearchForm";
import { TrackingDetailView } from "@/components/TrackingDetailView";
import { ClientLogoutButton } from "@/components/ClientLogoutButton";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import { getPublicShipmentTracking } from "@/lib/supabase/server";
import { isValidTrackingCode, normalizeTrackingCode } from "@/lib/validation";

export const metadata: Metadata = {
  title: "Detail Pengiriman | Lintas Dingin",
  description:
    "Status operasional, spesifikasi armada, riwayat suhu kabin, dan bukti serah terima pengiriman Lintas Dingin.",
};

function TrackingSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Memuat data pengiriman">
      <div className="h-44 animate-pulse rounded-xl border border-[var(--hairline)] bg-white p-8" />
      <div className="h-48 animate-pulse rounded-xl border border-[var(--hairline)] bg-white p-8" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-xl border border-[var(--hairline)] bg-white lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-xl border border-[var(--hairline)] bg-white lg:col-span-5" />
      </div>
    </div>
  );
}

async function TrackingLookup({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  await connection();
  const { kode } = await params;
  let decodedCode = kode;
  try {
    decodedCode = decodeURIComponent(kode);
  } catch {
    decodedCode = kode;
  }

  const normalizedCode = normalizeTrackingCode(decodedCode);
  const validFormat = isValidTrackingCode(normalizedCode);

  const isClientAllowed = validFormat
    ? await isClientAuthorizedForTrackingCode(normalizedCode)
    : false;

  if (!validFormat || !isClientAllowed) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[var(--hairline)] bg-white p-7 sm:p-10">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--navy)] text-white">
            <Lock size={18} strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-[24px] font-medium tracking-[-0.02em] text-[var(--ink)]">
              Verifikasi kode akses diperlukan
            </h1>
            <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
              Data pengiriman{" "}
              <span className="font-semibold text-[var(--ink)] tabular-nums">
                {normalizedCode || "-"}
              </span>{" "}
              dilindungi untuk menjaga kerahasiaan muatan tiap perusahaan.
              Masukkan kode akses klien yang tercantum pada pesan konfirmasi
              setelah penawaran disetujui.
            </p>
          </div>
        </div>

        <div className="mt-7">
          <TrackingSearchForm initialCode={normalizedCode} compact />
        </div>

        <div className="mt-7 border-t border-[var(--hairline)] pt-5 text-[13px] text-[var(--ink-secondary)]">
          Belum menerima kode akses? Pastikan permintaan penawaran Anda sudah
          disetujui oleh tim operasional Lintas Dingin.
        </div>
      </div>
    );
  }

  const shipment = await getPublicShipmentTracking(normalizedCode);

  if (!shipment) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-[var(--hairline)] bg-white p-7 sm:p-10">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-stone)] text-[var(--ink-secondary)]">
            <SearchX size={19} strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-[24px] font-medium tracking-[-0.02em] text-[var(--ink)]">
              Kode pengiriman tidak ditemukan
            </h1>
            <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
              Data untuk kode{" "}
              <span className="font-semibold text-[var(--ink)] tabular-nums">
                {normalizedCode}
              </span>{" "}
              tidak tersedia di sistem kami.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--hairline)] bg-white px-5 py-3.5">
        <div className="inline-flex items-center gap-2 text-[13px] text-[var(--ink-secondary)]">
          <ShieldCheck
            size={16}
            strokeWidth={1.5}
            className="text-[#16a34a]"
          />
          <span>Sesi akses privat terverifikasi untuk pengiriman ini</span>
        </div>

        <ClientLogoutButton />
      </div>

      <TrackingDetailView shipment={shipment} />
    </div>
  );
}

export default function TrackingDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-stone)] text-[var(--ink)]">
      <PortalNavbar activePath="/pantau" />

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 py-8 md:px-10 md:py-10">
        <div className="mb-6">
          <Link
            href="/pantau"
            className="inline-flex items-center gap-1.5 text-[14px] text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink)]"
          >
            <ArrowLeft size={16} strokeWidth={1.5} />
            <span>Kembali ke halaman masuk pantau</span>
          </Link>
        </div>

        <Suspense fallback={<TrackingSkeleton />}>
          <TrackingLookup params={params} />
        </Suspense>
      </main>

      <footer className="border-t border-[var(--hairline)] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[13px] text-[var(--ink-muted)] md:px-10">
          <span>Lintas Dingin · Portal Pemantauan Pengiriman</span>
          <div className="flex items-center gap-5">
            <Link href="/" className="hover:text-[var(--ink)]">
              Ringkasan sistem
            </Link>
            <Link href="/beranda" className="hover:text-[var(--ink)]">
              Beranda
            </Link>
            <Link href="/beranda#penawaran" className="hover:text-[var(--ink)]">
              Minta penawaran
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
