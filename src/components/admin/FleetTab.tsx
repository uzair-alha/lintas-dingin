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
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { FleetStatus, FleetUnitRecord } from "@/types/coldchain";

interface FleetTabProps {
  fleetUnits: FleetUnitRecord[];
  onFleetCreated: (unit: FleetUnitRecord) => void;
  onFleetUpdated: (unit: FleetUnitRecord) => void;
  onFleetDeleted: (id: string) => void;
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

function getCalibrationAlert(
  dateStr: string,
  todayMs: number,
): "overdue" | "soon" | "ok" {
  const targetMs = Date.parse(`${dateStr}T00:00:00Z`);
  if (!Number.isFinite(targetMs)) return "ok";
  const diffDays = (targetMs - todayMs) / 86_400_000;
  if (diffDays < 0) return "overdue";
  if (diffDays <= 30) return "soon";
  return "ok";
}

function FleetUnitCard({
  unit,
  todayMs,
  onFleetUpdated,
  onFleetDeleted,
  onUnauthorized,
}: {
  unit: FleetUnitRecord;
  todayMs: number;
  onFleetUpdated: (unit: FleetUnitRecord) => void;
  onFleetDeleted: (id: string) => void;
  onUnauthorized: () => void;
}) {
  const isOnDuty = unit.status === "Bertugas";
  const calibrationAlert = getCalibrationAlert(
    unit.nextCalibrationDate,
    todayMs,
  );
  const [prevUnit, setPrevUnit] = useState(unit);
  const [draft, setDraft] = useState<FleetDraft>({
    status: unit.status === "Perawatan" ? "Perawatan" : "Tersedia",
    lastServiceDate: unit.lastServiceDate,
    nextCalibrationDate: unit.nextCalibrationDate,
    maintenanceNotes: unit.maintenanceNotes,
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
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

  async function handleDelete() {
    setError("");
    setDeleting(true);
    try {
      const response = await fetch(
        `/api/admin/fleet/${encodeURIComponent(unit.id)}`,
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
        setError(body?.error || "Gagal menghapus unit armada.");
        setConfirmDelete(false);
        return;
      }

      onFleetDeleted(unit.id);
    } catch {
      setError("Koneksi terputus saat menghapus unit armada.");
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
              {new Intl.NumberFormat("id-ID").format(unit.capacityKg)} kg
            </dd>
          </div>
          <div>
            <dt className="text-[11px] text-[var(--ink-muted)]">Volume</dt>
            <dd className="mt-0.5 font-medium text-[var(--ink)] tabular-nums">
              {unit.volumeM3} m³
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
              className={`text-[12px] font-medium ${
                calibrationAlert === "overdue"
                  ? "text-[#b91c1c]"
                  : calibrationAlert === "soon"
                    ? "text-[#b45309]"
                    : "text-[var(--ink)]"
              }`}
            >
              Kalibrasi berikutnya
              {calibrationAlert === "overdue"
                ? " (lewat)"
                : calibrationAlert === "soon"
                  ? " (segera)"
                  : ""}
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

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getPlusDaysIso(days: number): string {
  const target = new Date(Date.now() + days * 86_400_000);
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function AddFleetForm({
  onFleetCreated,
  onClose,
  onUnauthorized,
}: {
  onFleetCreated: (unit: FleetUnitRecord) => void;
  onClose: () => void;
  onUnauthorized: () => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [capacityKg, setCapacityKg] = useState("2500");
  const [volumeM3, setVolumeM3] = useState("12");
  const [palletCapacity, setPalletCapacity] = useState("6");
  const [tempRange, setTempRange] = useState("-20°C s.d. +4°C");
  const [bestFor, setBestFor] = useState("");
  const [lastServiceDate, setLastServiceDate] = useState(() => getTodayIso());
  const [nextCalibrationDate, setNextCalibrationDate] = useState(() =>
    getPlusDaysIso(180),
  );
  const [maintenanceNotes, setMaintenanceNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch("/api/admin/fleet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          capacityKg: Number.parseInt(capacityKg, 10),
          volumeM3: Number.parseFloat(volumeM3),
          palletCapacity: Number.parseInt(palletCapacity, 10),
          tempRange: tempRange.trim(),
          bestFor: bestFor.trim(),
          lastServiceDate,
          nextCalibrationDate,
          maintenanceNotes: maintenanceNotes.trim(),
        }),
      });

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        fleetUnit?: FleetUnitRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.fleetUnit) {
        setError(body?.error || "Gagal menambahkan unit armada baru.");
        return;
      }

      onFleetCreated(body.fleetUnit);
      onClose();
    } catch {
      setError("Koneksi terputus saat menambahkan unit armada.");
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
            Tambah unit armada baru
          </h3>
          <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
            Unit baru otomatis berstatus Tersedia dan langsung bisa ditugaskan
            pada pengiriman.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup form tambah armada"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--hairline-strong)] text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-stone)] hover:text-[var(--ink)]"
        >
          <X size={15} strokeWidth={1.6} />
        </button>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-code"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Kode unit
          </label>
          <input
            id="new-fleet-code"
            required
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Mis. LD-D07"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-name"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Nama / tipe unit
          </label>
          <input
            id="new-fleet-name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Mis. CDD Box Reefer"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-temp"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Rentang suhu
          </label>
          <input
            id="new-fleet-temp"
            required
            value={tempRange}
            onChange={(e) => setTempRange(e.target.value)}
            placeholder="Mis. -20°C s.d. +4°C"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-cap"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Kapasitas muatan (kg)
          </label>
          <input
            id="new-fleet-cap"
            type="number"
            min={1}
            step={1}
            required
            value={capacityKg}
            onChange={(e) => setCapacityKg(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-vol"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Volume boks (m3)
          </label>
          <input
            id="new-fleet-vol"
            type="number"
            min={0.1}
            step={0.1}
            required
            value={volumeM3}
            onChange={(e) => setVolumeM3(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-pallet"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Kapasitas palet
          </label>
          <input
            id="new-fleet-pallet"
            type="number"
            min={1}
            step={1}
            required
            value={palletCapacity}
            onChange={(e) => setPalletCapacity(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-3">
          <label
            htmlFor="new-fleet-bestfor"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Peruntukan muatan
          </label>
          <input
            id="new-fleet-bestfor"
            required
            value={bestFor}
            onChange={(e) => setBestFor(e.target.value)}
            placeholder="Mis. Distribusi daging beku dan seafood antar kota"
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-service"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Servis terakhir
          </label>
          <input
            id="new-fleet-service"
            type="date"
            required
            value={lastServiceDate}
            onChange={(e) => setLastServiceDate(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label
            htmlFor="new-fleet-cal"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Kalibrasi berikutnya
          </label>
          <input
            id="new-fleet-cal"
            type="date"
            required
            value={nextCalibrationDate}
            onChange={(e) => setNextCalibrationDate(e.target.value)}
            className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-1">
          <label
            htmlFor="new-fleet-notes"
            className="text-[12px] font-medium text-[var(--ink)]"
          >
            Catatan awal (opsional)
          </label>
          <input
            id="new-fleet-notes"
            value={maintenanceNotes}
            onChange={(e) => setMaintenanceNotes(e.target.value)}
            placeholder="Catatan sensor atau mesin"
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
              Pastikan kode unit belum dipakai oleh armada lain.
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
            {submitting ? "Menambahkan..." : "Simpan armada"}
          </button>
        </div>
      </div>
    </form>
  );
}

export function FleetTab({
  fleetUnits,
  onFleetCreated,
  onFleetUpdated,
  onFleetDeleted,
  onUnauthorized,
}: FleetTabProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"Semua" | FleetStatus>(
    "Semua",
  );
  const [todayMs] = useState(() => Date.now());

  const filters: Array<"Semua" | FleetStatus> = [
    "Semua",
    "Tersedia",
    "Bertugas",
    "Perawatan",
  ];
  const filteredUnits =
    statusFilter === "Semua"
      ? fleetUnits
      : fleetUnits.filter((unit) => unit.status === statusFilter);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--hairline)] bg-white p-4 sm:flex-row sm:items-center">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status armada"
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
          <span>{showAddForm ? "Tutup form" : "Tambah armada"}</span>
        </button>
      </div>

      {showAddForm && (
        <AddFleetForm
          onFleetCreated={onFleetCreated}
          onClose={() => setShowAddForm(false)}
          onUnauthorized={onUnauthorized}
        />
      )}

      {filteredUnits.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--hairline-strong)] bg-white p-8 text-center text-[13px] text-[var(--ink-muted)]">
          Tidak ada unit armada dengan status {statusFilter}.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {filteredUnits.map((unit) => (
            <FleetUnitCard
              key={unit.id}
              unit={unit}
              todayMs={todayMs}
              onFleetUpdated={onFleetUpdated}
              onFleetDeleted={onFleetDeleted}
              onUnauthorized={onUnauthorized}
            />
          ))}
        </div>
      )}
    </div>
  );
}
