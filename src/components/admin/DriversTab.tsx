"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  UserCheck,
  Check,
  AlertCircle,
  ExternalLink,
  Lock,
  Phone,
  MapPin,
  IdCard,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { DriverRecord, DriverStatus } from "@/types/coldchain";

interface DriversTabProps {
  drivers: DriverRecord[];
  onDriverCreated: (driver: DriverRecord) => void;
  onDriverUpdated: (driver: DriverRecord) => void;
  onDriverDeleted: (id: string) => void;
  onUnauthorized: () => void;
}

function getDriverBadgeClasses(status: DriverStatus): string {
  switch (status) {
    case "Tersedia":
      return "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d]";
    case "Bertugas":
      return "border-[#0284c7]/25 bg-[#0284c7]/10 text-[#0369a1]";
    case "Libur":
      return "border-[#d97706]/25 bg-[#d97706]/10 text-[#b45309]";
  }
}

function DriverCard({
  driver,
  onDriverUpdated,
  onDriverDeleted,
  onUnauthorized,
}: {
  driver: DriverRecord;
  onDriverUpdated: (driver: DriverRecord) => void;
  onDriverDeleted: (id: string) => void;
  onUnauthorized: () => void;
}) {
  const isOnDuty = driver.status === "Bertugas";
  const [prevDriver, setPrevDriver] = useState(driver);
  const [status, setStatus] = useState<"Tersedia" | "Libur">(
    driver.status === "Libur" ? "Libur" : "Tersedia",
  );
  const [notes, setNotes] = useState(driver.notes);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  if (prevDriver !== driver) {
    setPrevDriver(driver);
    setStatus(driver.status === "Libur" ? "Libur" : "Tersedia");
    setNotes(driver.notes);
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSavedNotice(false);
    setSaving(true);

    try {
      const payload: { status?: "Tersedia" | "Libur"; notes: string } = {
        notes: notes.trim(),
      };
      if (!isOnDuty) {
        payload.status = status;
      }

      const response = await fetch(
        `/api/admin/drivers/${encodeURIComponent(driver.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        driver?: DriverRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.driver) {
        setError(body?.error || "Gagal memperbarui data supir.");
        return;
      }

      onDriverUpdated(body.driver);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch {
      setError("Koneksi terputus saat menyimpan pembaruan supir.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setError("");
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/admin/drivers/${encodeURIComponent(driver.id)}`,
        { method: "DELETE" },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        deleted?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !body?.deleted) {
        setError(body?.error || "Gagal menghapus data supir.");
        setConfirmDelete(false);
        return;
      }

      onDriverDeleted(driver.id);
    } catch {
      setError("Koneksi terputus saat menghapus data supir.");
      setConfirmDelete(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-6"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-[13px] font-semibold text-[var(--accent)] tabular-nums">
                {driver.code}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getDriverBadgeClasses(driver.status)}`}
              >
                {driver.status}
              </span>
            </div>
            <h3 className="mt-1.5 text-[18px] font-semibold text-[var(--ink)]">
              {driver.name}
            </h3>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--ink)]">
            <UserCheck size={16} strokeWidth={1.5} />
          </span>
        </div>

        <div className="mt-4 grid gap-2.5 text-[13px] text-[var(--ink-secondary)] sm:grid-cols-3">
          <div className="flex items-center gap-2 tabular-nums">
            <Phone size={14} strokeWidth={1.5} className="text-[var(--ink-muted)]" />
            <span>{driver.phone}</span>
          </div>
          <div className="flex items-center gap-2">
            <IdCard size={14} strokeWidth={1.5} className="text-[var(--ink-muted)]" />
            <span>{driver.licenseType}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin size={14} strokeWidth={1.5} className="text-[var(--ink-muted)]" />
            <span>{driver.homeHub}</span>
          </div>
        </div>

        {isOnDuty && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#0284c7]/20 bg-[#0284c7]/5 px-3.5 py-2.5 text-[12px] text-[var(--ink)]">
            <div className="flex items-center gap-2">
              <Lock size={14} strokeWidth={1.5} className="text-[#0369a1]" />
              <span>
                Status terkunci karena supir sedang bertugas pada pengiriman
                aktif.
              </span>
            </div>
            {driver.activeShipmentCode && (
              <Link
                href={`/pantau/${encodeURIComponent(driver.activeShipmentCode)}`}
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] tabular-nums hover:underline"
              >
                <span>{driver.activeShipmentCode}</span>
                <ExternalLink size={12} strokeWidth={1.6} />
              </Link>
            )}
          </div>
        )}

        <div className="mt-5 space-y-3.5">
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`driver-status-${driver.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Status ketersediaan
            </label>
            <select
              id={`driver-status-${driver.id}`}
              value={isOnDuty ? "Bertugas" : status}
              disabled={isOnDuty || saving}
              onChange={(e) =>
                setStatus(e.target.value as "Tersedia" | "Libur")
              }
              className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isOnDuty ? (
                <option value="Bertugas">Bertugas (terkunci)</option>
              ) : null}
              <option value="Tersedia">Tersedia</option>
              <option value="Libur">Libur</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`driver-notes-${driver.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Catatan operasional supir
            </label>
            <textarea
              id={`driver-notes-${driver.id}`}
              rows={2}
              value={notes}
              disabled={saving}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Sertifikasi rute, shift kerja, atau jadwal istirahat"
              className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
        <div className="text-[12px]">
          {error ? (
            <span className="inline-flex items-center gap-1.5 text-[#b91c1c]">
              <AlertCircle size={14} strokeWidth={1.5} />
              <span>{error}</span>
            </span>
          ) : savedNotice ? (
            <span className="inline-flex items-center gap-1.5 text-[#15803d]">
              <Check size={14} strokeWidth={1.8} />
              <span>Data supir tersimpan</span>
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isOnDuty &&
            (confirmDelete ? (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleDelete()}
                  className="inline-flex h-9 items-center justify-center rounded-full border border-[#dc2626]/30 bg-[#dc2626]/10 px-3.5 text-[12px] font-medium text-[#b91c1c] transition-colors hover:bg-[#dc2626]/15 disabled:opacity-60"
                >
                  {deleting ? "Menghapus..." : "Yakin hapus"}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-white px-3 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-stone)]"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={saving || deleting}
                onClick={() => {
                  setError("");
                  setConfirmDelete(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-3.5 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[#dc2626]/30 hover:text-[#b91c1c] disabled:opacity-60"
              >
                <Trash2 size={13} strokeWidth={1.5} />
                <span>Hapus</span>
              </button>
            ))}

          <button
            type="submit"
            disabled={saving || deleting}
            className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--navy)] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
          >
            {saving ? "Menyimpan..." : "Simpan pembaruan"}
          </button>
        </div>
      </div>
    </form>
  );
}

function AddDriverForm({
  onDriverCreated,
  onClose,
  onUnauthorized,
}: {
  onDriverCreated: (driver: DriverRecord) => void;
  onClose: () => void;
  onUnauthorized: () => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [licenseType, setLicenseType] = useState("SIM B1 Umum");
  const [homeHub, setHomeHub] = useState("Hub Jakarta Timur");
  const [accessPin, setAccessPin] = useState("1234");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/drivers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          phone: phone.trim(),
          licenseType: licenseType.trim(),
          homeHub: homeHub.trim(),
          accessPin: accessPin.trim() || "1234",
          notes: notes.trim(),
        }),
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        driver?: DriverRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.driver) {
        setError(body?.error || "Gagal menambahkan data supir baru.");
        return;
      }

      onDriverCreated(body.driver);
      onClose();
    } catch {
      setError("Koneksi terputus saat menambahkan data supir.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-[var(--navy)]/20 bg-white p-6"
    >
      <div className="flex items-start justify-between gap-4 border-b border-[var(--hairline)] pb-4">
        <div>
          <h3 className="text-[17px] font-semibold text-[var(--ink)]">
            Tambah supir baru
          </h3>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            Supir baru otomatis berstatus Tersedia dan bisa masuk ke aplikasi
            /supir menggunakan kode supir serta PIN.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup form tambah supir"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-stone)] hover:text-[var(--ink)]"
        >
          <X size={15} strokeWidth={1.6} />
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-code"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Kode supir
          </label>
          <input
            id="new-driver-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Mis. DRV-07"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-name"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Nama lengkap
          </label>
          <input
            id="new-driver-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mis. Andi Firmansyah"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-phone"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Nomor telepon
          </label>
          <input
            id="new-driver-phone"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Mis. 0812-3456-7890"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-license"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Jenis SIM
          </label>
          <select
            id="new-driver-license"
            value={licenseType}
            onChange={(e) => setLicenseType(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          >
            <option value="SIM B1 Umum">SIM B1 Umum</option>
            <option value="SIM B2 Umum">SIM B2 Umum</option>
            <option value="SIM B1">SIM B1</option>
            <option value="SIM A Umum">SIM A Umum</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-hub"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Hub asal
          </label>
          <input
            id="new-driver-hub"
            required
            value={homeHub}
            onChange={(e) => setHomeHub(e.target.value)}
            placeholder="Mis. Hub Surabaya"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-driver-pin"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            PIN aplikasi /supir
          </label>
          <input
            id="new-driver-pin"
            required
            minLength={4}
            maxLength={12}
            value={accessPin}
            onChange={(e) => setAccessPin(e.target.value)}
            placeholder="4 hingga 12 karakter"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
          <label
            htmlFor="new-driver-notes"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Catatan operasional (opsional)
          </label>
          <input
            id="new-driver-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Sertifikasi rute, shift kerja, atau preferensi koridor"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--hairline)] pt-4">
        <div className="text-[12px]">
          {error ? (
            <span className="inline-flex items-center gap-1.5 text-[#b91c1c]">
              <AlertCircle size={14} strokeWidth={1.5} />
              <span>{error}</span>
            </span>
          ) : (
            <span className="text-[var(--ink-muted)]">
              PIN disimpan aman dan tidak ditampilkan ulang di daftar supir.
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-stone)]"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--navy)] px-5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
          >
            {submitting ? "Menambahkan..." : "Simpan supir"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function DriversTab({
  drivers,
  onDriverCreated,
  onDriverUpdated,
  onDriverDeleted,
  onUnauthorized,
}: DriversTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"Semua" | DriverStatus>(
    "Semua",
  );

  const filters: Array<"Semua" | DriverStatus> = [
    "Semua",
    "Tersedia",
    "Bertugas",
    "Libur",
  ];
  const filteredDrivers =
    statusFilter === "Semua"
      ? drivers
      : drivers.filter((driver) => driver.status === statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--hairline)] bg-white p-4 sm:flex-row sm:items-center">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status supir"
        >
          {filters.map((filter) => {
            const active = statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`inline-flex h-9 items-center rounded-full px-4 text-[13px] transition-colors ${
                  active
                    ? "bg-[var(--navy)] font-medium text-white"
                    : "border border-[var(--hairline)] bg-[var(--bg-stone)]/60 text-[var(--ink-secondary)] hover:bg-[var(--bg-stone)] hover:text-[var(--ink)]"
                }`}
              >
                {filter}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[var(--navy)] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
        >
          <Plus size={14} strokeWidth={1.8} />
          <span>{showAddForm ? "Tutup form" : "Tambah supir"}</span>
        </button>
      </div>

      {showAddForm && (
        <AddDriverForm
          onDriverCreated={onDriverCreated}
          onClose={() => setShowAddForm(false)}
          onUnauthorized={onUnauthorized}
        />
      )}

      {filteredDrivers.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--hairline-strong)] bg-white p-8 text-center text-[13px] text-[var(--ink-muted)]">
          Tidak ada data supir dengan status {statusFilter}.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredDrivers.map((driver) => (
            <DriverCard
              key={driver.id}
              driver={driver}
              onDriverUpdated={onDriverUpdated}
              onDriverDeleted={onDriverDeleted}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </div>
      )}
    </div>
  );
}
