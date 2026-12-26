"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Truck,
  Wrench,
  Check,
  AlertCircle,
  ExternalLink,
  Lock,
} from "lucide-react";
import type { FleetStatus, FleetUnitRecord } from "@/types/coldchain";

interface FleetTabProps {
  fleetUnits: FleetUnitRecord[];
  onFleetUpdated: (unit: FleetUnitRecord) => void;
  onUnauthorized: () => void;
}

interface FleetDraft {
  status: "Tersedia" | "Perawatan";
  lastServiceDate: string;
  nextCalibrationDate: string;
  maintenanceNotes: string;
}

function getFleetBadgeClasses(status: FleetStatus): string {
  switch (status) {
    case "Tersedia":
      return "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d]";
    case "Bertugas":
      return "border-[#0284c7]/25 bg-[#0284c7]/10 text-[#0369a1]";
    case "Perawatan":
      return "border-[#d97706]/25 bg-[#d97706]/10 text-[#b45309]";
  }
}

function FleetUnitCard({
  unit,
  onFleetUpdated,
  onUnauthorized,
}: {
  unit: FleetUnitRecord;
  onFleetUpdated: (unit: FleetUnitRecord) => void;
  onUnauthorized: () => void;
}) {
  const isOnDuty = unit.status === "Bertugas";
  const [prevUnit, setPrevUnit] = useState(unit);
  const [draft, setDraft] = useState<FleetDraft>({
    status: unit.status === "Perawatan" ? "Perawatan" : "Tersedia",
    lastServiceDate: unit.lastServiceDate,
    nextCalibrationDate: unit.nextCalibrationDate,
    maintenanceNotes: unit.maintenanceNotes,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  if (prevUnit !== unit) {
    setPrevUnit(unit);
    setDraft({
      status: unit.status === "Perawatan" ? "Perawatan" : "Tersedia",
      lastServiceDate: unit.lastServiceDate,
      nextCalibrationDate: unit.nextCalibrationDate,
      maintenanceNotes: unit.maintenanceNotes,
    });
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSavedNotice(false);
    setSaving(true);

    try {
      const payload: {
        status?: "Tersedia" | "Perawatan";
        lastServiceDate: string;
        nextCalibrationDate: string;
        maintenanceNotes: string;
      } = {
        lastServiceDate: draft.lastServiceDate,
        nextCalibrationDate: draft.nextCalibrationDate,
        maintenanceNotes: draft.maintenanceNotes.trim(),
      };

      if (!isOnDuty) {
        payload.status = draft.status;
      }

      const response = await fetch(
        `/api/admin/fleet/${encodeURIComponent(unit.id)}`,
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
        fleetUnit?: FleetUnitRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.fleetUnit) {
        setError(body?.error || "Gagal memperbarui status armada.");
        return;
      }

      onFleetUpdated(body.fleetUnit);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2400);
    } catch {
      setError("Koneksi terputus saat menyimpan pembaruan armada.");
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
              <span className="text-[14px] font-semibold text-[var(--accent)] tabular-nums">
                {unit.code}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getFleetBadgeClasses(unit.status)}`}
              >
                {unit.status}
              </span>
            </div>
            <h3 className="mt-1.5 text-[18px] font-semibold text-[var(--ink)]">
              {unit.name}
            </h3>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              {unit.bestFor}
            </p>
          </div>

          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--ink)]">
            {unit.status === "Perawatan" ? (
              <Wrench size={16} strokeWidth={1.5} />
            ) : (
              <Truck size={16} strokeWidth={1.5} />
            )}
          </span>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-4">
          <div>
            <dt className="text-[11px] text-[var(--ink-muted)]">Kapasitas</dt>
            <dd className="mt-0.5 font-medium text-[var(--ink)] tabular-nums">
              {unit.capacityKg} kg
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--ink-muted)]">Volume</dt>
            <dd className="mt-0.5 font-medium text-[var(--ink)] tabular-nums">
              {unit.volumeM3} m3
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--ink-muted)]">Palet</dt>
            <dd className="mt-0.5 font-medium text-[var(--ink)] tabular-nums">
              {unit.palletCapacity} palet
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--ink-muted)]">Rentang suhu</dt>
            <dd className="mt-0.5 font-medium text-[var(--accent)] tabular-nums">
              {unit.tempRange}
            </dd>
          </div>
        </dl>

        {isOnDuty && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#0284c7]/20 bg-[#0284c7]/5 px-3.5 py-2.5 text-[12px] text-[var(--ink)]">
            <div className="flex items-center gap-2">
              <Lock size={14} strokeWidth={1.5} className="text-[#0369a1]" />
              <span>
                Status terkunci karena unit sedang bertugas pada pengiriman
                aktif.
              </span>
            </div>
            {unit.activeShipmentCode && (
              <Link
                href={`/pantau/${encodeURIComponent(unit.activeShipmentCode)}`}
                className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] tabular-nums hover:underline"
              >
                <span>{unit.activeShipmentCode}</span>
                <ExternalLink size={12} strokeWidth={1.6} />
              </Link>
            )}
          </div>
        )}

        <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <label
              htmlFor={`fleet-status-${unit.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Status ketersediaan
            </label>
            <select
              id={`fleet-status-${unit.id}`}
              value={isOnDuty ? "Bertugas" : draft.status}
              disabled={isOnDuty || saving}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  status: e.target.value as "Tersedia" | "Perawatan",
                }))
              }
              className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isOnDuty ? (
                <option value="Bertugas">Bertugas (terkunci)</option>
              ) : null}
              <option value="Tersedia">Tersedia</option>
              <option value="Perawatan">Perawatan</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`fleet-service-${unit.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Servis terakhir
            </label>
            <input
              id={`fleet-service-${unit.id}`}
              type="date"
              value={draft.lastServiceDate}
              disabled={saving}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  lastServiceDate: e.target.value,
                }))
              }
              className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`fleet-calibration-${unit.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Kalibrasi berikutnya
            </label>
            <input
              id={`fleet-calibration-${unit.id}`}
              type="date"
              value={draft.nextCalibrationDate}
              disabled={saving}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  nextCalibrationDate: e.target.value,
                }))
              }
              className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-1 sm:col-span-3">
            <label
              htmlFor={`fleet-notes-${unit.id}`}
              className="text-[12px] font-medium text-[var(--ink)]"
            >
              Catatan perawatan & sensor
            </label>
            <textarea
              id={`fleet-notes-${unit.id}`}
              rows={2}
              value={draft.maintenanceNotes}
              disabled={saving}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  maintenanceNotes: e.target.value,
                }))
              }
              placeholder="Catatan servis mesin pendingin atau jadwal kalibrasi"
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
              <span>Data armada tersimpan</span>
            </span>
          ) : (
            <span className="text-[var(--ink-muted)]">
              Status Bertugas dikelola otomatis oleh alur pengiriman.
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

export function FleetTab({
  fleetUnits,
  onFleetUpdated,
  onUnauthorized,
}: FleetTabProps) {
  return (
    <div className="space-y-5">
      <p className="text-[13px] text-[var(--ink-secondary)]">
        Unit berstatus <span className="font-medium text-[var(--ink)]">Perawatan</span> atau{" "}
        <span className="font-medium text-[var(--ink)]">Bertugas</span> otomatis
        terkunci saat penugasan pengiriman.
      </p>

      <div className="grid gap-5 lg:grid-cols-2">
        {fleetUnits.map((unit) => (
          <FleetUnitCard
            key={unit.id}
            unit={unit}
            onFleetUpdated={onFleetUpdated}
            onUnauthorized={onUnauthorized}
          />
        ))}
      </div>
    </div>
  );
}
