import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Globe, Lock, LayoutDashboard } from "lucide-react";
import { DemoCopyPill } from "@/components/DemoCopyPill";

export const metadata: Metadata = {
  title: "Lintas Dingin: Hub Demo Platform Logistik B2B",
  description:
    "Pusat navigasi demo portofolio Lintas Dingin. Akses halaman company profile, portal pelacakan klien privat, dan dashboard operasional admin.",
};

const SYSTEM_FLOW = [
  {
    step: "01",
    title: "Pengajuan penawaran",
    route: "/beranda",
    desc: "Perusahaan mengisi formulir kebutuhan rute dan suhu. Data tersimpan ke Supabase dengan status Menunggu tinjauan.",
  },
  {
    step: "02",
    title: "Persetujuan & kunci armada",
    route: "/admin",
    desc: "Admin memilih unit dan supir yang tersedia. Unit Perawatan atau Bertugas terkunci otomatis dan kode akses klien diterbitkan.",
  },
  {
    step: "03",
    title: "Update tahap & suhu",
    route: "/admin",
    desc: "Operasional memperbarui tahapan pengiriman dan mencatat suhu kabin antar titik kontrol hingga bukti serah terima (POD).",
  },
  {
    step: "04",
    title: "Pelacakan privat klien",
    route: "/pantau",
    desc: "Klien masuk menggunakan kode pengiriman dan kode akses 6 karakter untuk memantau progres serta kurva suhu secara langsung.",
  },
];

export default function DemoHubPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[var(--ink)]">
      {/* Minimal clean header */}
      <header className="border-b border-[var(--hairline)] bg-white">
        <div className="mx-auto flex h-18 max-w-[1360px] items-center justify-between gap-4 px-6 md:px-10">
          <div className="flex items-center gap-3 text-[var(--ink)]">
            <svg
              width="30"
              height="30"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="20" height="20" x="2" y="2" rx="3" fill="#0a2239" />
              <path
                d="M7.5 15.5L12 7.5L16.5 15.5"
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="15.5" r="1.4" fill="#38bdf8" />
            </svg>
            <span className="whitespace-nowrap text-[19px] font-semibold tracking-[-0.025em] sm:text-[20px]">
              Lintas Dingin
            </span>
          </div>

          <a
            href="https://github.com/uzair-alha/lintas-dingin"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-4 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
          >
            <span>Source code</span>
            <ArrowUpRight size={14} strokeWidth={1.6} />
          </a>
        </div>
      </header>

      <main className="flex-1">
        {/* Maritime Navy Intro Band */}
        <section className="bg-[var(--navy)] text-white">
          <div className="mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-20">
            <div className="max-w-3xl">
              <h1 className="text-[36px] font-medium leading-[1.06] tracking-[-0.03em] sm:text-[50px]">
                Platform logistik rantai dingin B2B
              </h1>
              <p className="mt-4 max-w-2xl text-[16px] leading-[1.65] text-slate-300">
                Pilih salah satu modul di bawah untuk meninjau keseluruhan
                sistem Lintas Dingin secara langsung, mulai dari halaman company
                profile publik, portal pelacakan klien privat, hingga dashboard
                operasional admin yang terhubung ke Supabase PostgreSQL.
              </p>

              <div className="mt-7 flex flex-wrap gap-2 text-[12px] text-slate-200">
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  Next.js 16
                </span>
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  React 19
                </span>
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  TypeScript
                </span>
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  Tailwind CSS
                </span>
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  Supabase PostgreSQL
                </span>
                <span className="rounded-full border border-white/15 bg-white/6 px-3.5 py-1">
                  RLS & RPC Locking
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* System Directory */}
        <section className="mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-20">
          <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h2 className="text-[28px] font-medium leading-[1.12] tracking-[-0.025em] text-[var(--ink)] md:text-[34px]">
                Daftar sistem yang tersedia
              </h2>
            </div>
            <p className="max-w-md text-[14px] leading-[1.6] text-[var(--ink-secondary)] lg:col-span-5 lg:justify-self-end">
              Gunakan kredensial demo yang tercantum pada masing-masing kartu
              untuk mencoba alur autentikasi dan interaksi penuh.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {/* Module 1: Landing Page */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-7 transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <Globe
                    size={20}
                    strokeWidth={1.5}
                    className="text-[var(--accent)]"
                  />
                  <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                    Publik · /beranda
                  </span>
                </div>

                <h3 className="mt-6 text-[22px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                  Company Profile & Penawaran
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                  Halaman depan bergaya editorial untuk calon klien B2B. Memuat
                  hero sinematik, layanan asimetris, simulasi suhu reaktif,
                  katalog armada, koridor rute, serta formulir penawaran yang
                  tersimpan langsung ke database.
                </p>
              </div>

              <div className="mt-8 border-t border-[var(--hairline)] pt-5">
                <p className="mb-4 text-[12px] text-[var(--ink-muted)]">
                  Akses terbuka tanpa login
                </p>
                <Link
                  href="/beranda"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                >
                  <span>Buka company profile</span>
                  <ArrowRight size={15} strokeWidth={1.6} />
                </Link>
              </div>
            </article>

            {/* Module 2: Client Tracking Portal */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-7 transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <Lock
                    size={20}
                    strokeWidth={1.5}
                    className="text-[var(--accent)]"
                  />
                  <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                    Privat · /pantau
                  </span>
                </div>

                <h3 className="mt-6 text-[22px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                  Portal Pantau Klien
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                  Portal pelacakan terlindungi kode akses 6 karakter per
                  pengiriman. Menampilkan timeline 4 tahap, meter kapasitas
                  armada, grafik kurva suhu interaktif, dan ringkasan bukti
                  serah terima (POD).
                </p>
              </div>

              <div className="mt-8 border-t border-[var(--hairline)] pt-5">
                <div className="mb-4 flex flex-wrap gap-2">
                  <DemoCopyPill label="Kode" value="LD-2026-0041" />
                  <DemoCopyPill label="Akses" value="LD419X" />
                </div>
                <Link
                  href="/pantau"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                >
                  <span>Buka portal pantau</span>
                  <ArrowRight size={15} strokeWidth={1.6} />
                </Link>
              </div>
            </article>

            {/* Module 3: Admin Operations Dashboard */}
            <article className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-7 transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <LayoutDashboard
                    size={20}
                    strokeWidth={1.5}
                    className="text-[var(--accent)]"
                  />
                  <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                    Internal · /admin
                  </span>
                </div>

                <h3 className="mt-6 text-[22px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                  Dashboard Operasional Admin
                </h3>
                <p className="mt-2.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                  Pusat kendali dispatch berproteksi PIN dengan analitik live,
                  manajemen penawaran, kunci otomatis armada perawatan dan
                  supir bertugas, pencatatan suhu, serta pesan WhatsApp dan
                  email siap kirim.
                </p>
              </div>

              <div className="mt-8 border-t border-[var(--hairline)] pt-5">
                <div className="mb-4 flex flex-wrap gap-2">
                  <DemoCopyPill label="PIN demo" value="202604" />
                </div>
                <Link
                  href="/admin"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                >
                  <span>Buka dashboard admin</span>
                  <ArrowRight size={15} strokeWidth={1.6} />
                </Link>
              </div>
            </article>
          </div>
        </section>

        {/* System Flow */}
        <section className="bg-[var(--bg-stone)]">
          <div className="mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-20">
            <h2 className="text-[26px] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[32px]">
              Alur data antar sistem
            </h2>

            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {SYSTEM_FLOW.map((item) => (
                <div
                  key={item.step}
                  className="border-t border-[var(--hairline-strong)] pt-5"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-semibold text-[var(--accent)] tabular-nums">
                      {item.step}
                    </span>
                    <span className="text-[var(--ink-muted)]">{item.route}</span>
                  </div>
                  <h3 className="mt-3 text-[17px] font-medium text-[var(--ink)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--hairline)] bg-white">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[13px] text-[var(--ink-muted)] md:px-10">
          <span>Lintas Dingin · Proyek konsep portofolio</span>
          <a
            href="https://github.com/uzair-alha"
            className="text-[var(--ink-secondary)] hover:text-[var(--ink)]"
          >
            Built by uzair-alha
          </a>
        </div>
      </footer>
    </div>
  );
}
