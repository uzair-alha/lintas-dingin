import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Truck, Thermometer, FileCheck2 } from "lucide-react";
import { PortalNavbar } from "@/components/PortalNavbar";
import { TrackingSearchForm } from "@/components/TrackingSearchForm";

export const metadata: Metadata = {
  title: "Pantau Pengiriman | Lintas Dingin",
  description:
    "Portal pelacakan pengiriman privat Lintas Dingin. Masuk menggunakan kode pengiriman dan kode akses klien yang telah disetujui.",
};

const PORTAL_HIGHLIGHTS = [
  {
    icon: Truck,
    title: "Penugasan unit dan jadwal",
    desc: "Kode unit reefer, kapasitas kabin, nama supir bertugas, jadwal keberangkatan WIB, dan estimasi tarif dalam satu tampilan.",
  },
  {
    icon: Thermometer,
    title: "Log suhu antar checkpoint",
    desc: "Ringkasan suhu minimum, maksimum, rata-rata kabin, serta catatan kronologis pemeriksaan suhu sepanjang koridor.",
  },
  {
    icon: FileCheck2,
    title: "Bukti serah terima digital",
    desc: "Nama penerima di titik bongkar, waktu serah terima, dan laporan audit PDF yang siap diunduh serta diarsipkan.",
  },
];

export default function PantauPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      <PortalNavbar activePath="/pantau" />

      <main className="flex-1">
        {/* Maritime Navy client login band with subtle photographic depth */}
        <section className="relative overflow-hidden bg-[var(--navy)] text-white">
          <Image
            src="/images/hero-coldchain.jpg"
            alt="Armada truk berpendingin Lintas Dingin beroperasi di koridor distribusi"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-45"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a2239]/95 via-[#0a2239]/82 to-[#0a2239]/62"
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-24">
            <div className="max-w-3xl">
              <h1 className="text-[36px] font-medium leading-[1.06] tracking-[-0.03em] sm:text-[48px]">
                Pantau progres armada dan riwayat suhu kabin
              </h1>
              <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-slate-200 sm:text-[16px]">
                Masuk dengan kode pengiriman dan kode akses klien yang dikirim
                setelah penawaran disetujui. Setiap pengiriman dilindungi kode
                akses tersendiri agar kerahasiaan muatan tetap terjaga.
              </p>
            </div>

            <div className="mt-10 max-w-4xl">
              <TrackingSearchForm showDemoHelper />
            </div>
          </div>
        </section>

        {/* Privacy note + open 3-column architectural highlights (matching landing page) */}
        <section className="bg-[var(--bg-stone)]">
          <div className="mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-24">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <h2 className="text-[26px] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--ink)] sm:text-[32px]">
                  Akses privat diterbitkan setelah persetujuan
                </h2>
                <p className="mt-3 max-w-2xl text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
                  Kode akses 6 karakter dikirim otomatis saat tim operasional
                  menyetujui penawaran dan menugaskan armada. Tanpa kode akses
                  yang cocok, detail muatan, supir, dan log suhu tidak dapat
                  dibuka pihak lain.
                </p>
              </div>
              <div className="lg:col-span-4 lg:justify-self-end">
                <Link
                  href="/beranda#penawaran"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--navy)] px-6 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                >
                  <span>Ajukan penawaran baru</span>
                  <ArrowRight size={15} strokeWidth={1.5} />
                </Link>
              </div>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {PORTAL_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[var(--hairline)] bg-white p-6 transition-colors hover:border-[var(--hairline-strong)]"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--accent)]">
                      <Icon size={18} strokeWidth={1.5} />
                    </span>
                    <h3 className="mt-4 text-[17px] font-medium text-[var(--ink)]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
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
