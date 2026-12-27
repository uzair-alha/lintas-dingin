import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Globe, Lock, LayoutDashboard, Truck } from "lucide-react";
import { DemoCopyPill } from "@/components/DemoCopyPill";
import { SystemFlowDiagram } from "@/components/SystemFlowDiagram";

export const metadata: Metadata = {
  title: "Lintas Dingin: Hub Demo Platform Logistik B2B",
  description:
    "Pusat navigasi demo portofolio Lintas Dingin. Akses halaman company profile, portal pelacakan klien privat, dashboard operasional admin, dan aplikasi supir.",
};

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
        {/* Maritime Navy Intro Band with Hero Photography */}
        <section className="relative overflow-hidden bg-[var(--navy)] text-white">
          <Image
            src="/images/hub-dispatch.jpg"
            alt="Ruang kontrol dispatch logistik Lintas Dingin dengan layar peta rute armada"
            fill
            priority
            sizes="100vw"
            className="object-cover object-center"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a2239]/90 via-[#0a2239]/68 to-[#0a2239]/30"
            aria-hidden="true"
          />
          <div className="relative z-10 mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-24">
            <div className="max-w-3xl">
              <h1 className="text-[40px] font-medium leading-[1.04] tracking-[-0.03em] sm:text-[56px]">
                Lintas Dingin
              </h1>
              <p className="mt-2 text-[19px] font-medium text-[var(--accent-ice)] sm:text-[22px]">
                Sistem distribusi dan armada berpendingin B2B
              </p>
              <p className="mt-4 max-w-2xl text-[15px] leading-[1.65] text-slate-200 sm:text-[16px]">
                Pilih salah satu modul di bawah untuk meninjau keseluruhan
                sistem Lintas Dingin secara langsung, mulai dari halaman company
                profile publik, portal pelacakan klien privat, dashboard
                operasional admin, hingga aplikasi supir yang terhubung ke
                Supabase PostgreSQL.
              </p>

              <div className="mt-7 flex flex-wrap gap-2 text-[12px] text-slate-100">
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
                  Next.js 16
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
                  React 19
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
                  TypeScript
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
                  Tailwind CSS
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
                  Supabase PostgreSQL
                </span>
                <span className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1 backdrop-blur-sm">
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

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {/* Module 1: Landing Page */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--hairline)] bg-white transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--navy)]">
                  <Image
                    src="/images/preview-beranda.png"
                    alt="Tangkapan layar asli halaman Company Profile Lintas Dingin di /beranda"
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <Globe
                      size={18}
                      strokeWidth={1.5}
                      className="text-[var(--accent)]"
                    />
                    <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      Publik · /beranda
                    </span>
                  </div>

                  <h3 className="mt-4 text-[21px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Company Profile & Penawaran
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                    Halaman depan bergaya editorial untuk calon klien B2B. Memuat
                    hero sinematik, layanan asimetris, simulasi suhu reaktif,
                    katalog armada, koridor rute, serta formulir penawaran yang
                    tersimpan langsung ke database.
                  </p>
                </div>
              </div>

              <div className="p-6 pt-6">
                <div className="border-t border-[var(--hairline)] pt-5">
                  <div className="mb-4 flex flex-wrap gap-2">
                    <span className="inline-flex h-8 items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)] px-3 text-[12px] text-[var(--ink-secondary)]">
                      Akses terbuka tanpa login
                    </span>
                  </div>
                  <Link
                    href="/beranda"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                  >
                    <span>Buka company profile</span>
                    <ArrowRight size={15} strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            </article>

            {/* Module 2: Client Tracking Portal */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--hairline)] bg-white transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--bg-stone)]">
                  <Image
                    src="/images/preview-pantau.png"
                    alt="Tangkapan layar asli Portal Pantau Klien menampilkan grafik kurva suhu kabin"
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <Lock
                      size={18}
                      strokeWidth={1.5}
                      className="text-[var(--accent)]"
                    />
                    <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      Privat · /pantau
                    </span>
                  </div>

                  <h3 className="mt-4 text-[21px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Portal Pantau Klien
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                    Portal pelacakan terlindungi kode akses 6 karakter per
                    pengiriman. Menampilkan tahapan berikon dengan efek beku,
                    tim 2 supir per armada, kurva suhu, unduh PDF audit & POD,
                    chat koordinasi layar penuh, serta ulasan pasca pengiriman.
                  </p>
                </div>
              </div>

              <div className="p-6 pt-6">
                <div className="border-t border-[var(--hairline)] pt-5">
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
              </div>
            </article>

            {/* Module 3: Admin Operations Dashboard */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--hairline)] bg-white transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--bg-stone)]">
                  <Image
                    src="/images/preview-admin.png"
                    alt="Tangkapan layar asli Dashboard Operasional Admin dengan analitik armada live"
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <LayoutDashboard
                      size={18}
                      strokeWidth={1.5}
                      className="text-[var(--accent)]"
                    />
                    <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      Internal · /admin
                    </span>
                  </div>

                  <h3 className="mt-4 text-[21px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Dashboard Operasional Admin
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                    Pusat kendali dispatch berproteksi PIN dengan analitik live,
                    penugasan multi-mobil (wajib 2 supir per mobil), CRUD armada
                    & supir, pantauan chat & feedback, unduh PDF audit, serta
                    pesan konfirmasi siap kirim.
                  </p>
                </div>
              </div>

              <div className="p-6 pt-6">
                <div className="border-t border-[var(--hairline)] pt-5">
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
              </div>
            </article>

            {/* Module 4: Driver Companion */}
            <article className="group flex flex-col justify-between overflow-hidden rounded-xl border border-[var(--hairline)] bg-white transition-colors hover:border-[var(--hairline-strong)]">
              <div>
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-[var(--hairline)] bg-[var(--bg-stone)]">
                  <Image
                    src="/images/preview-supir.png"
                    alt="Tangkapan layar asli Aplikasi Supir Lintas Dingin dengan progres tahap perjalanan dan pencatatan suhu"
                    fill
                    sizes="(min-width: 768px) 50vw, 100vw"
                    className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-6 pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <Truck
                      size={18}
                      strokeWidth={1.5}
                      className="text-[var(--accent)]"
                    />
                    <span className="rounded-full bg-[var(--bg-stone)] px-3 py-1 text-[12px] font-medium text-[var(--ink-secondary)]">
                      Lapangan · /supir
                    </span>
                  </div>

                  <h3 className="mt-4 text-[21px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Aplikasi Supir
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                    Pendamping lapangan mobile-first berproteksi kode supir dan
                    PIN untuk Supir Utama & Pengganti. Memuat progres tahap,
                    pencatatan suhu checkpoint, chat langsung dengan klien
                    (live sync, edit, hapus, status dibaca), dan feedback rekan.
                  </p>
                </div>
              </div>

              <div className="p-6 pt-6">
                <div className="border-t border-[var(--hairline)] pt-5">
                  <div className="mb-4 flex flex-wrap gap-2">
                    <DemoCopyPill label="Kode" value="DRV-02" />
                    <DemoCopyPill label="PIN" value="1234" />
                  </div>
                  <Link
                    href="/supir"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
                  >
                    <span>Buka aplikasi supir</span>
                    <ArrowRight size={15} strokeWidth={1.6} />
                  </Link>
                </div>
              </div>
            </article>
          </div>
        </section>

        {/* Integrated Entity & System Flow Diagram */}
        <section className="bg-[var(--bg-stone)]">
          <div className="mx-auto max-w-[1360px] px-6 py-16 md:px-10 md:py-20">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-[26px] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[32px]">
                  Diagram alur sistem dan entitas
                </h2>
                <p className="mt-2 max-w-2xl text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
                  Alur data end-to-end dari pengajuan klien, persetujuan admin,
                  penguncian armada dan supir di database, hingga pelacakan
                  privat klien.
                </p>
              </div>
            </div>

            <SystemFlowDiagram />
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
