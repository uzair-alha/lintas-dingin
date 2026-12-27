import Image from "next/image";
import Link from "next/link";
import { ArrowRight, MapPin, Clock, FileCheck2 } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Reveal } from "@/components/Reveal";
import { HeroSpecPanel } from "@/components/HeroSpecPanel";
import { FleetShowcase } from "@/components/FleetShowcase";
import { CorridorTable } from "@/components/CorridorTable";
import { ProcessTimeline } from "@/components/ProcessTimeline";
import { QuoteForm } from "@/components/QuoteForm";

const PILLARS = [
  {
    title: "Pra-pendinginan wajib",
    desc: "Setiap kabin mencapai suhu target 45 sampai 90 menit sebelum muat dimulai agar produk tidak terkena lonjakan panas awal.",
  },
  {
    title: "Pencatatan tiap 5 menit",
    desc: "Data logger merekam fluktuasi suhu secara berkala sepanjang perjalanan, bukan hanya saat pintu dibuka di tujuan.",
  },
  {
    title: "Bukti terima terlampir",
    desc: "Setiap pengiriman ditutup dengan dokumen serah terima digital beserta riwayat grafik suhu untuk arsip audit mutu.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <Navbar />

      <main>
        {/* 1. Full-Screen Cinema Hero (100vh, Maersk / Volvo inspired) */}
        <section className="relative flex min-h-screen flex-col overflow-hidden bg-[var(--navy)]">
          <Image
            src="/images/hero-coldchain.jpg"
            alt="Truk boks berpendingin putih terparkir rapi di dermaga muat modern pada pagi hari"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[center_42%]"
          />

          {/* Top scrim for transparent navbar legibility */}
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#0a2239]/65 via-[#0a2239]/25 to-transparent"
            aria-hidden="true"
          />

          {/* Cinema scrim preserving truck clarity on center/right */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0a2239]/90 via-[#0a2239]/35 to-transparent"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0a2239]/78 via-[#0a2239]/30 to-transparent"
            aria-hidden="true"
          />

          <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col justify-between px-6 pb-8 pt-24 md:px-10 md:pb-10 md:pt-28">
            <div className="my-auto py-6">
              <div className="grid gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <h1 className="max-w-3xl text-[38px] font-medium leading-[1.04] tracking-[-0.035em] text-white sm:text-[54px] lg:text-[64px]">
                    Distribusi berpendingin yang menjaga mutu sampai titik
                    bongkar
                  </h1>
                  <p className="mt-5 max-w-xl text-[16px] leading-[1.6] text-slate-200 sm:text-[18px]">
                    Armada reefer dengan kontrol suhu terukur untuk restoran,
                    ritel pangan, dan supplier bahan segar lintas Jawa,
                    Sumatera, dan Bali.
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <a
                      href="#penawaran"
                      className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white px-7 text-[14px] font-medium text-[var(--navy)] transition-colors hover:bg-slate-100"
                    >
                      <span>Minta penawaran</span>
                      <ArrowRight size={16} strokeWidth={1.6} />
                    </a>
                    <a
                      href="#layanan"
                      className="inline-flex h-12 items-center justify-center rounded-full border border-white/35 bg-white/8 px-7 text-[14px] font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/16"
                    >
                      Jelajahi layanan
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Crisp architectural spec bar anchored along bottom edge */}
            <div className="grid grid-cols-2 gap-6 border-t border-white/15 pt-6 sm:grid-cols-4">
              <div>
                <p className="text-[12px] text-slate-300">Koridor aktif</p>
                <p className="mt-1 text-[14px] font-medium text-white">
                  Jawa · Sumatera · Bali
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-300">Rentang suhu</p>
                <p className="mt-1 text-[14px] font-medium text-white tabular-nums">
                  -22°C s.d. +8°C
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-300">Pencatatan</p>
                <p className="mt-1 text-[14px] font-medium text-white tabular-nums">
                  Interval 5 menit
                </p>
              </div>
              <div>
                <p className="text-[12px] text-slate-300">Kelas muatan</p>
                <p className="mt-1 text-[14px] font-medium text-white">
                  Chilled, Frozen, Dual-Zone
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Prinsip Operasional + 3 Architectural Pillars */}
        <section className="bg-[var(--bg-stone)]">
          <div className="mx-auto max-w-[1360px] px-6 py-20 md:px-10 md:py-28">
            <Reveal>
              <div className="max-w-3xl">
                <h2 className="text-[30px] font-medium leading-[1.15] tracking-[-0.025em] text-[var(--ink)] md:text-[40px]">
                  Prinsip operasional
                </h2>
                <p className="mt-5 text-balance text-[19px] leading-[1.55] text-[var(--ink-secondary)] sm:text-[22px]">
                  Kepercayaan di rantai dingin lahir dari suhu yang konsisten,
                  jadwal muat yang tepat, dan bukti digital di setiap serah
                  terima.
                </p>
              </div>
            </Reveal>

            <div className="mt-14 grid gap-8 border-t border-[var(--hairline)] pt-10 md:grid-cols-3 md:gap-10">
              {PILLARS.map((pillar, index) => (
                <Reveal key={pillar.title} delayMs={index * 90}>
                  <h3 className="text-[17px] font-medium text-[var(--ink)]">
                    {pillar.title}
                  </h3>
                  <p className="mt-2.5 text-[14px] leading-[1.65] text-[var(--ink-secondary)]">
                    {pillar.desc}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 3. Asymmetric Editorial Photography Showcase (Layanan) */}
        <section
          id="layanan"
          className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32"
        >
          <Reveal>
            <div className="grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
              <div className="lg:col-span-7">
                <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--ink)] md:text-[46px]">
                  Dirancang menurut karakter muatan
                </h2>
              </div>
              <p className="max-w-md text-[15px] leading-[1.65] text-[var(--ink-secondary)] lg:col-span-5 lg:justify-self-end">
                Setiap kelas suhu memiliki prosedur pra-pendinginan, konfigurasi
                sensor, dan isolasi kabin yang terukur.
              </p>
            </div>
          </Reveal>

          {/* Feature 1: Asymmetric Large Split (Frozen) */}
          <Reveal className="mt-14">
            <article className="group grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="overflow-hidden rounded-xl bg-[var(--bg-stone)] lg:col-span-7">
                <div className="relative aspect-[16/10] w-full">
                  <Image
                    src="/images/service-frozen.jpg"
                    alt="Barisan palet kargo beku tertata rapi di ruang cold-storage -18°C"
                    fill
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                  />
                </div>
              </div>

              <div className="lg:col-span-5">
                <p className="text-[14px] font-medium text-[var(--accent)] tabular-nums">
                  -18°C s.d. -22°C
                </p>
                <h3 className="mt-2.5 text-[28px] font-medium leading-[1.15] tracking-[-0.02em] text-[var(--ink)] sm:text-[34px]">
                  Kargo Frozen
                </h3>
                <p className="mt-4 text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
                  Untuk daging, unggas, seafood, es krim, dan adonan beku lintas
                  provinsi dengan insulasi poliuretan tebal yang menjaga kabin
                  tetap stabil sepanjang malam.
                </p>
                <div className="mt-6 border-t border-[var(--hairline)] pt-5 text-[13px] text-[var(--ink-muted)]">
                  Sensor ganda di bagian depan & belakang kabin · Pra-pendinginan
                  90 menit
                </div>
              </div>
            </article>
          </Reveal>

          {/* Feature 2 & 3: Asymmetric Offset Editorial Pair */}
          <div className="mt-16 grid items-start gap-12 lg:mt-24 lg:grid-cols-12 lg:gap-12">
            {/* Chilled (5 cols) */}
            <Reveal className="lg:col-span-5" delayMs={60}>
              <article className="group">
                <div className="overflow-hidden rounded-xl bg-[var(--bg-stone)]">
                  <div className="relative aspect-[4/3] w-full">
                    <Image
                      src="/images/service-chilled.jpg"
                      alt="Rak stainless berisi sayuran segar dan botol susu di ruang pendingin chilled"
                      fill
                      sizes="(min-width: 1024px) 42vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
                <div className="mt-6 flex items-baseline justify-between gap-4">
                  <h3 className="text-[24px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Distribusi Chilled
                  </h3>
                  <span className="whitespace-nowrap text-[14px] font-medium text-[var(--accent)] tabular-nums">
                    +2°C s.d. +4°C
                  </span>
                </div>
                <p className="mt-3 text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
                  Untuk produk segar yang tidak boleh membeku: susu
                  pasteurisasi, sayuran, buah potong, keju, dan bahan dapur
                  harian.
                </p>
                <p className="mt-4 text-[13px] text-[var(--ink-muted)]">
                  Pra-pendinginan 45 menit · Logger interval 5 menit
                </p>
              </article>
            </Reveal>

            {/* Multi-Temp (7 cols, editorial vertical offset) */}
            <Reveal className="lg:col-span-7 lg:mt-16" delayMs={140}>
              <article className="group">
                <div className="overflow-hidden rounded-xl bg-[var(--bg-stone)]">
                  <div className="relative aspect-[16/10] w-full">
                    <Image
                      src="/images/service-dual.jpg"
                      alt="Interior boks truk berpendingin dengan sekat termal pemisah dua zona suhu"
                      fill
                      sizes="(min-width: 1024px) 58vw, 100vw"
                      className="object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  </div>
                </div>
                <div className="mt-6 flex items-baseline justify-between gap-4">
                  <h3 className="text-[24px] font-medium tracking-[-0.02em] text-[var(--ink)]">
                    Multi-Temp
                  </h3>
                  <span className="whitespace-nowrap text-[14px] font-medium text-[var(--accent)] tabular-nums">
                    -18°C & +4°C
                  </span>
                </div>
                <p className="mt-3 max-w-2xl text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
                  Pengiriman gabungan bahan beku dan produk segar dalam satu
                  ritase memakai sekat termal 80 mm untuk efisiensi suplai
                  restoran berjaringan.
                </p>
                <p className="mt-4 text-[13px] text-[var(--ink-muted)]">
                  Sekat terisolasi 80 mm · Sensor terpisah per kompartemen
                </p>
              </article>
            </Reveal>
          </div>
        </section>

        {/* 4. Deep Maritime Navy Interactive Temperature Studio */}
        <section id="suhu" className="bg-[var(--navy)] text-[var(--ink-on-dark)]">
          <div className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32">
            <div className="grid items-center gap-12 lg:grid-cols-12">
              <Reveal className="lg:col-span-4">
                <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-white md:text-[42px]">
                  Kontrol suhu presisi sepanjang perjalanan
                </h2>
                <p className="mt-5 text-[15px] leading-[1.65] text-[var(--ink-on-dark-muted)]">
                  Pilih kelas layanan untuk melihat target suhu kabin, rentang
                  yang dijaga pada skala linear, unit armada yang sesuai, dan
                  contoh catatan titik kontrol.
                </p>
              </Reveal>

              <Reveal className="lg:col-span-8" delayMs={100}>
                <HeroSpecPanel />
              </Reveal>
            </div>
          </div>
        </section>

        {/* 5. Interactive Fleet Showcase */}
        <section
          id="armada"
          className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32"
        >
          <Reveal>
            <div className="mb-12 grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
              <div className="lg:col-span-7">
                <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--ink)] md:text-[46px]">
                  Spesifikasi armada untuk tiap skala
                </h2>
              </div>
              <p className="max-w-md text-[15px] leading-[1.65] text-[var(--ink-secondary)] lg:col-span-5 lg:justify-self-end">
                Pilih salah satu unit di bawah untuk melihat kapasitas muat,
                volume bersih, dan rentang suhu kabin.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <FleetShowcase />
          </Reveal>
        </section>

        {/* 6. Cakupan Rute */}
        <section id="rute" className="bg-[var(--bg-stone)]">
          <div className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32">
            <Reveal>
              <div className="mb-12 grid gap-4 lg:grid-cols-12 lg:items-end lg:gap-8">
                <div className="lg:col-span-7">
                  <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--ink)] md:text-[46px]">
                    Koridor utama antar kota
                  </h2>
                </div>
                <p className="max-w-md text-[15px] leading-[1.65] text-[var(--ink-secondary)] lg:col-span-5 lg:justify-self-end">
                  Jadwal keberangkatan reguler yang dapat disaring menurut
                  wilayah. Rute khusus tersedia sesuai kebutuhan volume.
                </p>
              </div>
            </Reveal>

            <Reveal delayMs={80}>
              <CorridorTable />
            </Reveal>
          </div>
        </section>

        {/* 7. Interactive Operational Workflow */}
        <section
          id="alur"
          className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32"
        >
          <Reveal>
            <div className="mb-14 max-w-2xl">
              <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-[var(--ink)] md:text-[46px]">
                Empat tahap dari gudang ke tujuan
              </h2>
              <p className="mt-4 text-[15px] leading-[1.65] text-[var(--ink-secondary)]">
                Alur kerja standar yang diterapkan pada pengiriman spot maupun
                kontrak rutin B2B.
              </p>
            </div>
          </Reveal>

          <Reveal delayMs={80}>
            <ProcessTimeline />
          </Reveal>
        </section>

        {/* 8. Maritime Navy Executive Quote Band */}
        <section id="penawaran" className="bg-[var(--navy)] text-[var(--ink-on-dark)]">
          <div className="mx-auto max-w-[1360px] px-6 py-24 md:px-10 md:py-32">
            <div className="grid gap-14 lg:grid-cols-12">
              <Reveal className="lg:col-span-5">
                <h2 className="text-[32px] font-medium leading-[1.1] tracking-[-0.03em] text-white md:text-[44px]">
                  Rencanakan kebutuhan pengiriman Anda
                </h2>
                <p className="mt-5 text-[15px] leading-[1.65] text-[var(--ink-on-dark-muted)]">
                  Sampaikan koridor rute, kelas suhu, dan frekuensi pengiriman
                  agar rekomendasi armada dan jadwal sesuai operasi bisnis Anda.
                </p>

                <ul className="mt-10 space-y-4 border-t border-[var(--hairline-dark)] pt-8 text-[14px] text-[var(--ink-on-dark-muted)]">
                  <li className="flex items-start gap-3">
                    <MapPin
                      size={16}
                      strokeWidth={1.5}
                      className="mt-0.5 shrink-0 text-[var(--accent-ice)]"
                    />
                    <span>
                      Hub operasional contoh: Jakarta Timur, Bandung, Surabaya,
                      dan Denpasar
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <Clock
                      size={16}
                      strokeWidth={1.5}
                      className="mt-0.5 shrink-0 text-[var(--accent-ice)]"
                    />
                    <span>
                      Jam kerja operasional Senin sampai Sabtu, 08:00-17:00 WIB
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <FileCheck2
                      size={16}
                      strokeWidth={1.5}
                      className="mt-0.5 shrink-0 text-[var(--accent-ice)]"
                    />
                    <span>
                      Lampiran log suhu digital disertakan pada setiap serah
                      terima
                    </span>
                  </li>
                </ul>

                <div className="mt-8 rounded-lg border border-[var(--hairline-dark)] bg-[var(--navy-surface)]/70 px-4 py-3.5 text-[13px] text-slate-300">
                  Sudah memiliki kode pengiriman?{" "}
                  <Link
                    href="/pantau"
                    className="font-medium text-[var(--accent-ice)] underline-offset-4 hover:underline"
                  >
                    Pantau status armada dan suhu di /pantau
                  </Link>
                  .
                </div>
              </Reveal>

              <Reveal className="lg:col-span-7" delayMs={100}>
                <QuoteForm />
              </Reveal>
            </div>
          </div>
        </section>
      </main>

      {/* Flagship Maritime Navy Footer */}
      <footer className="border-t border-[var(--hairline-dark)] bg-[var(--navy)] text-[var(--ink-on-dark)]">
        <div className="mx-auto max-w-[1360px] px-6 py-16 md:px-10">
          <div className="grid gap-10 border-b border-[var(--hairline-dark)] pb-12 md:grid-cols-12">
            <div className="md:col-span-6">
              <p className="text-[28px] font-medium tracking-[-0.025em] text-white sm:text-[34px]">
                Lintas Dingin
              </p>
              <p className="mt-3 max-w-sm text-[14px] leading-[1.6] text-[var(--ink-on-dark-muted)]">
                Distribusi dan armada berpendingin B2B untuk restoran, ritel
                pangan, dan supplier bahan segar lintas kota di Indonesia.
              </p>
            </div>
            <div className="md:col-span-3">
              <p className="text-[12px] font-medium text-[var(--ink-on-dark-muted)]">
                Navigasi
              </p>
              <ul className="mt-4 space-y-2.5 text-[14px] text-slate-300">
                <li>
                  <a href="#layanan" className="hover:text-white">
                    Kelas layanan
                  </a>
                </li>
                <li>
                  <a href="#suhu" className="hover:text-white">
                    Profil suhu
                  </a>
                </li>
                <li>
                  <a href="#armada" className="hover:text-white">
                    Spesifikasi armada
                  </a>
                </li>
                <li>
                  <a href="#rute" className="hover:text-white">
                    Cakupan rute
                  </a>
                </li>
                <li>
                  <Link href="/pantau" className="hover:text-white">
                    Pantau pengiriman
                  </Link>
                </li>
              </ul>
            </div>
            <div className="md:col-span-3">
              <p className="text-[12px] font-medium text-[var(--ink-on-dark-muted)]">
                Informasi
              </p>
              <ul className="mt-4 space-y-2.5 text-[14px] text-slate-300">
                <li>Proyek konsep portofolio</li>
                <li>
                  <a
                    href="https://github.com/uzair-alha"
                    className="hover:text-white"
                  >
                    github.com/uzair-alha
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-8 text-[12px] text-[var(--ink-on-dark-muted)]">
            <span>© 2026 Lintas Dingin · Konsep portofolio</span>
            <span>Built by uzair-alha</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
