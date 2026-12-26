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
} from "lucide-react";
import type { DriverRecord, DriverStatus } from "@/types/coldchain";

interface DriversTabProps {
  drivers: DriverRecord[];
  onDriverUpdated: (driver: DriverRecord) => void;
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
  onUnauthorized,
}: {
  driver: DriverRecord;
  onDriverUpdated: (driver: DriverRecord) => void;
  onUnauthorized: () => void;
}) {
  const isOnDuty = driver.status === "Bertugas";
  const [prevDriver, setPrevDriver] = useState(driver);
  const [status, setStatus] = useState<"Tersedia" | "Libur">(
    driver.status === "Libur" ? "Libur" : "Tersedia",
  );
  const [notes, setNotes] = useState(driver.notes);
  const [saving, setSaving] = useState(false);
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
          ) : (
            <span className="text-[var(--ink-muted)]">
              Status Bertugas dikelola otomatis oleh sistem.
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex h-9 items-center justify-center rounded-full bg-[var(--navy)] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
        >
          {saving ? "Menyimpan..." : "Simpan pembaruan"}
        </button>
      </div>
    </form>
  );
}

export function DriversTab({
  drivers,
  onDriverUpdated,
  onUnauthorized,
}: DriversTabProps) {
  return (
    <div className="space-y-5">
      <p className="text-[13px] text-[var(--ink-secondary)]">
        Supir berstatus <span className="font-medium text-[var(--ink)]">Libur</span> atau{" "}
        <span className="font-medium text-[var(--ink)]">Bertugas</span> otomatis
        terkunci saat penugasan pengiriman.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        {drivers.map((driver) => (
          <DriverCard
            key={driver.id}
            driver={driver}
            onDriverUpdated={onDriverUpdated}
            onUnauthorized={onUnauthorized}
          />
        ))}
      </div>
    </div>
  );
}
