import {
  Building2,
  Globe,
  LayoutDashboard,
  Database,
  Lock,
  Truck,
  UserCheck,
  ArrowRight,
  ArrowDown,
} from "lucide-react";

export function SystemFlowDiagram() {
  return (
    <div className="rounded-2xl border border-[var(--hairline)] bg-white p-6 sm:p-8 lg:p-10">
      {/* Row 1: Main End-to-End Entity & System Flow */}
      <div className="grid items-stretch gap-4 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr]">
        {/* Node 1: Klien B2B -> /beranda */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/70 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[var(--accent)] border border-[var(--hairline)]">
                <Building2 size={16} strokeWidth={1.5} />
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] border border-[var(--hairline)]">
                Klien B2B
              </span>
            </div>
            <h3 className="mt-4 text-[16px] font-semibold text-[var(--ink)]">
              Ajukan penawaran
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
              Isi koridor, kelas suhu, dan frekuensi muatan.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-[var(--hairline)] pt-3 text-[12px] font-medium text-[var(--accent)]">
            <Globe size={14} strokeWidth={1.5} />
            <span>/beranda</span>
          </div>
        </div>

        {/* Arrow 1 -> 2 */}
        <div className="flex items-center justify-center text-[var(--ink-muted)]" aria-hidden="true">
          <ArrowRight size={18} strokeWidth={1.5} className="hidden lg:block" />
          <ArrowDown size={18} strokeWidth={1.5} className="lg:hidden" />
        </div>

        {/* Node 2: Admin -> /admin (Approve & Lock) */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--navy)]/15 bg-[var(--navy)] p-5 text-white">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 text-[var(--accent-ice)]">
                <LayoutDashboard size={16} strokeWidth={1.5} />
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                Admin Dispatch
              </span>
            </div>
            <h3 className="mt-4 text-[16px] font-semibold text-white">
              Setujui & tugaskan
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-slate-300">
              Pilih 1 atau lebih armada (wajib 2 supir per mobil), terbitkan
              kode akses 6 karakter, serta kelola CRUD armada dan supir.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-white/15 pt-3 text-[12px] font-medium text-[var(--accent-ice)]">
            <LayoutDashboard size={14} strokeWidth={1.5} />
            <span>/admin</span>
          </div>
        </div>

        {/* Arrow 2 -> 3 */}
        <div className="flex items-center justify-center text-[var(--ink-muted)]" aria-hidden="true">
          <ArrowRight size={18} strokeWidth={1.5} className="hidden lg:block" />
          <ArrowDown size={18} strokeWidth={1.5} className="lg:hidden" />
        </div>

        {/* Node 3: Driver Field App & Supabase Operational State */}
        <div className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/70 p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[var(--accent)] border border-[var(--hairline)]">
                <Truck size={16} strokeWidth={1.5} />
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] border border-[var(--hairline)]">
                Supir & DB
              </span>
            </div>
            <h3 className="mt-4 text-[16px] font-semibold text-[var(--ink)]">
              Tahap, suhu & chat
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
              Supir Utama & Pengganti memperbarui tahap, mencatat suhu, dan
              koordinasi lewat chat privat. Saat POD selesai, semua armada &
              supir kembali Tersedia.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-[var(--hairline)] pt-3 text-[12px] font-medium text-[var(--accent)]">
            <Truck size={14} strokeWidth={1.5} />
            <span>/supir</span>
          </div>
        </div>

        {/* Arrow 3 -> 4 */}
        <div className="flex items-center justify-center text-[var(--ink-muted)]" aria-hidden="true">
          <ArrowRight size={18} strokeWidth={1.5} className="hidden lg:block" />
          <ArrowDown size={18} strokeWidth={1.5} className="lg:hidden" />
        </div>

        {/* Node 4: Klien B2B -> /pantau */}
        <div className="flex flex-col justify-between rounded-xl border border-[#16a34a]/25 bg-[#16a34a]/[0.04] p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#16a34a] border border-[#16a34a]/25">
                <Lock size={16} strokeWidth={1.5} />
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#15803d] border border-[#16a34a]/25">
                Akses Privat
              </span>
            </div>
            <h3 className="mt-4 text-[16px] font-semibold text-[var(--ink)]">
              Pantau, PDF & ulasan
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
              Pantau progres & kurva suhu secara privat, unduh laporan audit
              PDF, chat tim supir, dan beri ulasan setelah pengiriman selesai.
            </p>
          </div>
          <div className="mt-4 flex items-center gap-1.5 border-t border-[#16a34a]/20 pt-3 text-[12px] font-medium text-[#15803d]">
            <Lock size={14} strokeWidth={1.5} />
            <span>/pantau/[kode]</span>
          </div>
        </div>
      </div>

      {/* Row 2: Entity Relationships (Database & Business Rules) */}
      <div className="mt-8 border-t border-[var(--hairline)] pt-7">
        <p className="mb-4 text-[13px] font-medium text-[var(--ink-secondary)]">
          Relasi entitas inti dan aturan penguncian otomatis
        </p>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="flex items-start gap-3.5 rounded-xl border border-[var(--hairline)] bg-white p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--accent)]">
              <Database size={16} strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[var(--ink)]">
                Pengiriman & Log Suhu
              </p>
              <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
                Satu pengiriman memiliki banyak catatan checkpoint suhu. Status berpindah dari Menunggu tinjauan ke Disetujui lalu Selesai (atau Ditolak).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-xl border border-[var(--hairline)] bg-white p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--accent)]">
              <Truck size={16} strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[var(--ink)]">
                Armada & Perawatan
              </p>
              <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
                Terikat satu pengiriman aktif. Unit berstatus Bertugas atau Perawatan otomatis terkunci pada UI dan ditolak server (HTTP 409).
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5 rounded-xl border border-[var(--hairline)] bg-white p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--accent)]">
              <UserCheck size={16} strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold text-[var(--ink)]">
                Tim 2 Supir & Feedback
              </p>
              <p className="mt-1 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
                Setiap mobil wajib diisi 1 Supir Utama dan 1 Supir Pengganti.
                Keduanya otomatis terkunci anti double-booking dan saling
                memberi feedback setelah POD selesai.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
