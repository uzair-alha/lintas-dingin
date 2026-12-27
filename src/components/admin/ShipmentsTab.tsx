"use client";

import { useMemo, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import {
  Search,
  Check,
  Copy,
  ExternalLink,
  Thermometer,
  Truck,
  CalendarClock,
  FileCheck2,
  XCircle,
  AlertCircle,
  ArrowRight,
  MessageSquare,
  Mail,
  FileDown,
  Plus,
  Trash2,
  Star,
} from "lucide-react";
import { downloadShipmentAuditPdf } from "@/lib/pdf/audit-report";
import { ShipmentChatPanel } from "@/components/ShipmentChatPanel";
import {
  SHIPMENT_STAGES,
  type AdminShipment,
  type AssignmentPairInput,
  type DriverRecord,
  type FleetUnitRecord,
  type ShipmentStage,
  type ShipmentStatus,
  type TemperatureLogRecord,
} from "@/types/coldchain";
import { buildShipmentNotifications } from "@/lib/notifications";

interface ShipmentsTabProps {
  shipments: AdminShipment[];
  fleetUnits: FleetUnitRecord[];
  drivers: DriverRecord[];
  onShipmentUpdated: (shipment: AdminShipment) => void;
  onTemperatureLogged: (shipmentId: string, log: TemperatureLogRecord) => void;
  onUnauthorized: () => void;
}

type StatusFilter = "Semua" | ShipmentStatus;

const STATUS_FILTERS: StatusFilter[] = [
  "Semua",
  "Menunggu tinjauan",
  "Disetujui",
  "Selesai",
  "Ditolak",
];

function subscribeOrigin(): () => void {
  return () => {};
}

function getClientOrigin(): string {
  return window.location.origin;
}

function getServerOrigin(): string {
  return "";
}

function formatWibDateTime(iso: string | null): string {
  if (!iso) {
    return "Belum dijadwalkan";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Belum dijadwalkan";
  }
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted.replace(".", ":")} WIB`;
}

function formatIdr(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return "Belum ditentukan";
  }
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(value)}`;
}

function formatTemp(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}°C`;
}

function getStatusBadgeClasses(status: ShipmentStatus): string {
  switch (status) {
    case "Menunggu tinjauan":
      return "border-[#0284c7]/25 bg-[#0284c7]/8 text-[#0369a1]";
    case "Disetujui":
      return "border-[#0a2239]/20 bg-[#0a2239] text-white";
    case "Selesai":
      return "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#15803d]";
    case "Ditolak":
      return "border-[#dc2626]/25 bg-[#dc2626]/8 text-[#b91c1c]";
  }
}

function getDefaultScheduleFromCreatedAt(createdAt: string): {
  departure: string;
  arrival: string;
} {
  const parsed = Date.parse(createdAt);
  const baseMs = Number.isFinite(parsed)
    ? parsed + 24 * 60 * 60 * 1000
    : Date.UTC(2026, 11, 27, 1, 0, 0);
  const dateStr = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(baseMs));

  return {
    departure: `${dateStr}T08:00`,
    arrival: `${dateStr}T18:00`,
  };
}

interface ShipmentDetailPanelProps {
  shipment: AdminShipment;
  fleetUnits: FleetUnitRecord[];
  drivers: DriverRecord[];
  origin: string;
  onShipmentUpdated: (shipment: AdminShipment) => void;
  onTemperatureLogged: (shipmentId: string, log: TemperatureLogRecord) => void;
  onUnauthorized: () => void;
}

function ShipmentDetailPanel({
  shipment,
  fleetUnits,
  drivers,
  origin,
  onShipmentUpdated,
  onTemperatureLogged,
  onUnauthorized,
}: ShipmentDetailPanelProps) {
  const defaultSchedule = getDefaultScheduleFromCreatedAt(shipment.createdAt);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [assignmentPairs, setAssignmentPairs] = useState<AssignmentPairInput[]>(
    () => {
      const availFleet = fleetUnits.find((f) => f.status === "Tersedia")?.id ?? "";
      const availDrivers = drivers.filter((d) => d.status === "Tersedia");
      return [
        {
          fleetUnitId: availFleet,
          driverId: availDrivers[0]?.id ?? "",
          coDriverId: availDrivers[1]?.id ?? "",
        },
      ];
    },
  );
  const [fleetUnitId, setFleetUnitId] = useState(
    () => fleetUnits.find((f) => f.status === "Tersedia")?.id ?? "",
  );
  const [driverId, setDriverId] = useState(
    () => drivers.find((d) => d.status === "Tersedia")?.id ?? "",
  );
  const [scheduledDeparture, setScheduledDeparture] = useState(
    defaultSchedule.departure,
  );
  const [estimatedArrival, setEstimatedArrival] = useState(
    defaultSchedule.arrival,
  );
  const [estimatedTariffIdr, setEstimatedTariffIdr] = useState("4500000");
  const [adminNotes, setAdminNotes] = useState("");
  const [rejectNotes, setRejectNotes] = useState("");
  const [actionBusy, setActionBusy] = useState<
    "approve" | "reject" | "stage" | "temp" | null
  >(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const [pendingPodStage, setPendingPodStage] = useState(false);
  const [podReceivedBy, setPodReceivedBy] = useState("");
  const [podNotes, setPodNotes] = useState("");

  const [checkpointLabel, setCheckpointLabel] = useState("");
  const [temperatureC, setTemperatureC] = useState("");
  const [secondaryTempC, setSecondaryTempC] = useState("");
  const [tempNotes, setTempNotes] = useState("");

  const effectiveFleetUnitId = useMemo(() => {
    if (
      fleetUnitId &&
      fleetUnits.some((u) => u.id === fleetUnitId && u.status === "Tersedia")
    ) {
      return fleetUnitId;
    }
    return fleetUnits.find((u) => u.status === "Tersedia")?.id ?? "";
  }, [fleetUnits, fleetUnitId]);

  const effectiveDriverId = useMemo(() => {
    if (
      driverId &&
      drivers.some((d) => d.id === driverId && d.status === "Tersedia")
    ) {
      return driverId;
    }
    return drivers.find((d) => d.status === "Tersedia")?.id ?? "";
  }, [drivers, driverId]);

  const notifications = useMemo(() => {
    if (shipment.status !== "Disetujui" && shipment.status !== "Selesai") {
      return null;
    }
    return buildShipmentNotifications(shipment, origin);
  }, [shipment, origin]);

  const currentStageIndex = shipment.stage
    ? SHIPMENT_STAGES.indexOf(shipment.stage)
    : -1;

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2200);
    } catch {
      setActionError("Tidak dapat menyalin teks ke clipboard peramban.");
    }
  }

  async function handleApproveSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setActionSuccess("");

    if (assignmentPairs.length === 0) {
      setActionError("Tambahkan minimal 1 armada beserta 2 supir.");
      return;
    }

    const usedFleets = new Set<string>();
    const usedDrivers = new Set<string>();
    for (let i = 0; i < assignmentPairs.length; i += 1) {
      const pair = assignmentPairs[i];
      if (!pair.fleetUnitId || !pair.driverId || !pair.coDriverId) {
        setActionError(
          `Baris armada ${i + 1} belum lengkap (wajib 1 armada + 1 Supir Utama + 1 Supir Pengganti).`,
        );
        return;
      }
      if (pair.driverId === pair.coDriverId) {
        setActionError(
          `Armada ${i + 1}: Supir Utama dan Supir Pengganti harus orang yang berbeda.`,
        );
        return;
      }
      if (usedFleets.has(pair.fleetUnitId)) {
        setActionError(`Unit armada pada baris ${i + 1} sudah dipilih di baris lain.`);
        return;
      }
      if (usedDrivers.has(pair.driverId) || usedDrivers.has(pair.coDriverId)) {
        setActionError(`Supir pada baris ${i + 1} sudah ditugaskan di armada lain.`);
        return;
      }
      usedFleets.add(pair.fleetUnitId);
      usedDrivers.add(pair.driverId);
      usedDrivers.add(pair.coDriverId);
    }

    if (!scheduledDeparture) {
      setActionError("Jadwal keberangkatan wajib diisi.");
      return;
    }

    const depTimestamp = Date.parse(scheduledDeparture);
    if (!Number.isFinite(depTimestamp)) {
      setActionError("Format jadwal keberangkatan tidak valid.");
      return;
    }
    const departureIso = new Date(depTimestamp).toISOString();

    let arrivalIso: string | null = null;
    if (estimatedArrival.trim()) {
      const arrTimestamp = Date.parse(estimatedArrival);
      if (!Number.isFinite(arrTimestamp)) {
        setActionError("Format estimasi tiba tidak valid.");
        return;
      }
      if (arrTimestamp < depTimestamp) {
        setActionError(
          "Estimasi waktu tiba tidak boleh lebih awal dari keberangkatan.",
        );
        return;
      }
      arrivalIso = new Date(arrTimestamp).toISOString();
    }

    const tariffNumber = Number(estimatedTariffIdr);
    if (
      !Number.isFinite(tariffNumber) ||
      !Number.isInteger(tariffNumber) ||
      tariffNumber < 0
    ) {
      setActionError("Estimasi tarif harus berupa angka rupiah yang valid.");
      return;
    }

    setActionBusy("approve");
    try {
      const response = await fetch(
        `/api/admin/shipments/${encodeURIComponent(shipment.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "approve",
            assignments: assignmentPairs,
            fleetUnitId: assignmentPairs[0].fleetUnitId || effectiveFleetUnitId,
            driverId: assignmentPairs[0].driverId || effectiveDriverId,
            scheduledDeparture: departureIso,
            estimatedArrival: arrivalIso,
            estimatedTariffIdr: tariffNumber,
            adminNotes: adminNotes.trim(),
          }),
        },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        shipment?: AdminShipment;
        error?: string;
      } | null;

      if (!response.ok || !payload?.shipment) {
        setActionError(
          payload?.error || "Gagal menyetujui dan menugaskan pengiriman.",
        );
        return;
      }

      onShipmentUpdated(payload.shipment);
      setActionSuccess(
        `Pengiriman ${payload.shipment.trackingCode} disetujui dan armada telah ditugaskan.`,
      );
    } catch {
      setActionError("Terjadi gangguan koneksi saat menyimpan penugasan.");
    } finally {
      setActionBusy(null);
    }
  }

  async function handleRejectSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setActionSuccess("");
    setActionBusy("reject");

    try {
      const response = await fetch(
        `/api/admin/shipments/${encodeURIComponent(shipment.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "reject",
            adminNotes: rejectNotes.trim(),
          }),
        },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        shipment?: AdminShipment;
        error?: string;
      } | null;

      if (!response.ok || !payload?.shipment) {
        setActionError(payload?.error || "Gagal menolak permintaan.");
        return;
      }

      onShipmentUpdated(payload.shipment);
      setActionSuccess(
        `Permintaan ${payload.shipment.trackingCode} telah ditandai Ditolak.`,
      );
    } catch {
      setActionError("Terjadi gangguan koneksi saat memperbarui status.");
    } finally {
      setActionBusy(null);
    }
  }

  async function submitStageAdvance(targetStage: ShipmentStage) {
    setActionError("");
    setActionSuccess("");

    if (targetStage === "Serah terima") {
      if (podReceivedBy.trim().length < 2) {
        setActionError(
          "Masukkan nama penerima POD (minimal 2 karakter) untuk menyelesaikan serah terima.",
        );
        return;
      }
    }

    setActionBusy("stage");
    try {
      const response = await fetch(
        `/api/admin/shipments/${encodeURIComponent(shipment.id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "advance_stage",
            stage: targetStage,
            podReceivedBy:
              targetStage === "Serah terima" ? podReceivedBy.trim() : undefined,
            podNotes:
              targetStage === "Serah terima" ? podNotes.trim() : undefined,
          }),
        },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        shipment?: AdminShipment;
        error?: string;
      } | null;

      if (!response.ok || !payload?.shipment) {
        setActionError(
          payload?.error || "Gagal memperbarui tahap pengiriman.",
        );
        return;
      }

      onShipmentUpdated(payload.shipment);
      setPendingPodStage(false);
      setActionSuccess(
        targetStage === "Serah terima"
          ? `Serah terima ${payload.shipment.trackingCode} selesai. Armada dan supir kembali Tersedia.`
          : `Tahap pengiriman diperbarui ke ${targetStage}.`,
      );
    } catch {
      setActionError("Terjadi gangguan koneksi saat memperbarui tahap.");
    } finally {
      setActionBusy(null);
    }
  }

  async function handleTemperatureSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setActionError("");
    setActionSuccess("");

    const label = checkpointLabel.trim();
    if (label.length < 2) {
      setActionError("Isi nama lokasi checkpoint minimal 2 karakter.");
      return;
    }

    const tempNum = Number(temperatureC);
    if (!Number.isFinite(tempNum) || tempNum < -40 || tempNum > 30) {
      setActionError("Suhu utama harus berupa angka antara -40°C hingga +30°C.");
      return;
    }

    let secNum: number | null = null;
    if (secondaryTempC.trim() !== "") {
      const parsedSec = Number(secondaryTempC);
      if (!Number.isFinite(parsedSec) || parsedSec < -40 || parsedSec > 30) {
        setActionError(
          "Suhu kompartemen kedua harus berupa angka antara -40°C hingga +30°C.",
        );
        return;
      }
      secNum = parsedSec;
    }

    setActionBusy("temp");
    try {
      const response = await fetch(
        `/api/admin/shipments/${encodeURIComponent(shipment.id)}/temperatures`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkpointLabel: label,
            temperatureC: tempNum,
            secondaryTempC: secNum,
            notes: tempNotes.trim(),
          }),
        },
      );

      if (response.status === 401) {
        onUnauthorized();
        return;
      }

      const payload = (await response.json().catch(() => null)) as {
        log?: TemperatureLogRecord;
        error?: string;
      } | null;

      if (!response.ok || !payload?.log) {
        setActionError(
          payload?.error || "Gagal mencatat checkpoint suhu kabin.",
        );
        return;
      }

      onTemperatureLogged(shipment.id, payload.log);
      setCheckpointLabel("");
      setTemperatureC("");
      setSecondaryTempC("");
      setTempNotes("");
      setActionSuccess(
        `Checkpoint suhu "${payload.log.checkpointLabel}" tercatat.`,
      );
    } catch {
      setActionError("Terjadi gangguan koneksi saat menyimpan log suhu.");
    } finally {
      setActionBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#dc2626]/25 bg-white px-4 py-3 text-[13px] text-[#b91c1c]"
        >
          <AlertCircle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-[#16a34a]/25 bg-white px-4 py-3 text-[13px] text-[#15803d]"
        >
          <Check size={16} strokeWidth={1.8} className="mt-0.5 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Overview Card */}
      <div className="rounded-xl border border-[var(--hairline)] bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--hairline)] pb-5 md:flex-nowrap">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[15px] font-semibold text-[var(--accent)] tabular-nums">
                {shipment.trackingCode}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadgeClasses(shipment.status)}`}
              >
                {shipment.status}
              </span>
              {shipment.stage && (
                <span className="inline-flex items-center rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)]">
                  {shipment.stage}
                </span>
              )}
              {shipment.accessCode &&
                (shipment.status === "Disetujui" ||
                  shipment.status === "Selesai") && (
                  <button
                    type="button"
                    onClick={() =>
                      void copyText("accessCode", shipment.accessCode ?? "")
                    }
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[var(--ink)] tabular-nums transition-colors hover:bg-[var(--bg-stone)]"
                    title="Salin kode akses klien"
                  >
                    <span className="text-[var(--ink-muted)]">Akses:</span>
                    <span>{shipment.accessCode}</span>
                    {copiedKey === "accessCode" ? (
                      <Check
                        size={12}
                        strokeWidth={2}
                        className="text-[#16a34a]"
                      />
                    ) : (
                      <Copy
                        size={12}
                        strokeWidth={1.6}
                        className="text-[var(--ink-muted)]"
                      />
                    )}
                  </button>
                )}
            </div>
            <h2 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
              {shipment.companyName}
            </h2>
            <p className="mt-1 text-[13px] text-[var(--ink-muted)] tabular-nums">
              Masuk: {formatWibDateTime(shipment.createdAt)}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => downloadShipmentAuditPdf(shipment)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--navy)] px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
            >
              <FileDown size={14} strokeWidth={1.6} />
              <span>Unduh PDF</span>
            </button>
            <Link
              href={`/pantau/${encodeURIComponent(shipment.trackingCode)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-3.5 text-[12px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
            >
              <span>Buka portal klien</span>
              <ExternalLink size={14} strokeWidth={1.5} />
            </Link>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 text-[14px] sm:grid-cols-2">
          <div>
            <dt className="text-[12px] text-[var(--ink-muted)]">Kontak klien</dt>
            <dd className="mt-1 font-medium text-[var(--ink)] tabular-nums">
              {shipment.contact}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[var(--ink-muted)]">
              Koridor & kelas suhu
            </dt>
            <dd className="mt-1 font-medium text-[var(--ink)] tabular-nums">
              {shipment.routeCode} · {shipment.tempClass}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] text-[var(--ink-muted)]">Frekuensi</dt>
            <dd className="mt-1 text-[var(--ink)]">{shipment.frequency}</dd>
          </div>
          {(shipment.status === "Disetujui" ||
            shipment.status === "Selesai") && (
            <>
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Jadwal berangkat
                </dt>
                <dd className="mt-1 text-[var(--ink)] tabular-nums">
                  {formatWibDateTime(shipment.scheduledDeparture)}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Estimasi tiba
                </dt>
                <dd className="mt-1 text-[var(--ink)] tabular-nums">
                  {formatWibDateTime(shipment.estimatedArrival)}
                </dd>
              </div>
            </>
          )}
          <div className="sm:col-span-2">
            <dt className="text-[12px] text-[var(--ink-muted)]">
              Catatan muatan
            </dt>
            <dd className="mt-1 text-[var(--ink-secondary)]">
              {shipment.cargoNotes || "Tidak ada catatan"}
            </dd>
          </div>

          {(shipment.status === "Disetujui" ||
            shipment.status === "Selesai") && (
            <>
              {(shipment.assignments?.length ?? 0) > 0 && (
                <div className="border-t border-[var(--hairline)] pt-4 sm:col-span-2">
                  <dt className="text-[12px] text-[var(--ink-muted)]">
                    Tim armada & pengemudi ({shipment.assignments?.length} mobil
                    · {(shipment.assignments?.length ?? 0) * 2} supir)
                  </dt>
                  <dd className="mt-2.5 grid gap-3 sm:grid-cols-2">
                    {(shipment.assignments ?? []).map((pair, idx) => (
                      <div
                        key={pair.id}
                        className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)]/60 p-3.5 text-[13px]"
                      >
                        <p className="font-semibold text-[var(--ink)]">
                          Armada {idx + 1}: {pair.fleetUnit.code} (
                          {pair.fleetUnit.name})
                        </p>
                        <p className="mt-1 text-[var(--ink-secondary)]">
                          Utama:{" "}
                          <span className="font-medium text-[var(--ink)]">
                            {pair.driver.name}
                          </span>{" "}
                          ({pair.driver.code})
                        </p>
                        <p className="text-[var(--ink-secondary)]">
                          Pengganti:{" "}
                          <span className="font-medium text-[var(--ink)]">
                            {pair.coDriver.name}
                          </span>{" "}
                          ({pair.coDriver.code})
                        </p>
                      </div>
                    ))}
                  </dd>
                </div>
              )}

              {shipment.adminNotes && (
                <div className="sm:col-span-2">
                  <dt className="text-[12px] text-[var(--ink-muted)]">
                    Catatan operasional
                  </dt>
                  <dd className="mt-1 text-[var(--ink-secondary)]">
                    {shipment.adminNotes}
                  </dd>
                </div>
              )}

              <div className="flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--hairline)] pt-4 sm:col-span-2">
                <dt className="text-[13px] font-medium text-[var(--ink)]">
                  Estimasi tarif
                </dt>
                <dd className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--navy)] tabular-nums">
                  {formatIdr(shipment.estimatedTariffIdr)}
                </dd>
              </div>
            </>
          )}

          {shipment.status === "Ditolak" && (
            <div className="border-t border-[var(--hairline)] pt-4 sm:col-span-2">
              <dt className="text-[12px] text-[var(--ink-muted)]">
                Alasan penolakan
              </dt>
              <dd className="mt-1 text-[var(--ink-secondary)]">
                {shipment.adminNotes ||
                  "Tidak ada catatan penolakan tambahan."}
              </dd>
            </div>
          )}

          {shipment.status === "Selesai" && (
            <div className="rounded-lg border border-[#16a34a]/20 bg-[#16a34a]/5 p-4 sm:col-span-2">
              <div className="flex items-center gap-2 text-[13px] font-medium text-[#15803d]">
                <FileCheck2 size={16} strokeWidth={1.5} />
                <span>Bukti Serah Terima (POD)</span>
              </div>
              <p className="mt-2 text-[14px] font-medium text-[var(--ink)]">
                Diterima oleh: {shipment.podReceivedBy || "-"}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                Waktu POD: {formatWibDateTime(shipment.podReceivedAt)}
              </p>
              {shipment.podNotes && (
                <p className="mt-1.5 text-[13px] text-[var(--ink-secondary)]">
                  {shipment.podNotes}
                </p>
              )}
            </div>
          )}
        </dl>
      </div>

      {/* Pending: Approve & Assign + Reject */}
      {shipment.status === "Menunggu tinjauan" && (
        <>
          <form
            onSubmit={handleApproveSubmit}
            className="rounded-xl border border-[var(--hairline)] bg-white p-6"
          >
            <div className="flex items-center gap-2.5">
              <Truck
                size={18}
                strokeWidth={1.5}
                className="text-[var(--accent)]"
              />
              <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                Setujui & Tugaskan Armada
              </h3>
            </div>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              Unit atau supir yang sedang bertugas, perawatan, atau libur
              terkunci otomatis dan tidak dapat dipilih.
            </p>

            <div className="mt-5 space-y-4">
              {assignmentPairs.map((pair, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/45 p-4"
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-[13px] font-semibold text-[var(--ink)]">
                      Armada {idx + 1} (wajib 2 supir)
                    </span>
                    {assignmentPairs.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setAssignmentPairs((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#b91c1c] hover:underline"
                      >
                        <Trash2 size={13} strokeWidth={1.6} />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-[var(--ink)]">
                        Unit armada
                      </label>
                      <select
                        value={pair.fleetUnitId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAssignmentPairs((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, fleetUnitId: val } : row,
                            ),
                          );
                          if (idx === 0) setFleetUnitId(val);
                        }}
                        disabled={actionBusy !== null}
                        className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="">Pilih armada tersedia</option>
                        {fleetUnits.map((unit) => {
                          const locked =
                            unit.status === "Perawatan" ||
                            unit.status === "Bertugas";
                          const usedElsewhere = assignmentPairs.some(
                            (r, ri) => ri !== idx && r.fleetUnitId === unit.id,
                          );
                          return (
                            <option
                              key={unit.id}
                              value={unit.id}
                              disabled={locked || usedElsewhere}
                            >
                              {locked
                                ? `${unit.code} - ${unit.name} (${unit.status})`
                                : usedElsewhere
                                  ? `${unit.code} - ${unit.name} (dipilih)`
                                  : `${unit.code} - ${unit.name} (${unit.capacityKg} kg)`}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-[var(--ink)]">
                        Supir Utama
                      </label>
                      <select
                        value={pair.driverId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAssignmentPairs((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, driverId: val } : row,
                            ),
                          );
                          if (idx === 0) setDriverId(val);
                        }}
                        disabled={actionBusy !== null}
                        className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="">Pilih Supir Utama</option>
                        {drivers.map((driver) => {
                          const locked =
                            driver.status === "Bertugas" ||
                            driver.status === "Libur";
                          const used =
                            pair.coDriverId === driver.id ||
                            assignmentPairs.some(
                              (r, ri) =>
                                ri !== idx &&
                                (r.driverId === driver.id ||
                                  r.coDriverId === driver.id),
                            );
                          return (
                            <option
                              key={driver.id}
                              value={driver.id}
                              disabled={locked || used}
                            >
                              {locked
                                ? `${driver.code} · ${driver.name} (${driver.status})`
                                : used
                                  ? `${driver.code} · ${driver.name} (dipilih)`
                                  : `${driver.code} · ${driver.name}`}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-[12px] font-medium text-[var(--ink)]">
                        Supir Pengganti / Kru
                      </label>
                      <select
                        value={pair.coDriverId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setAssignmentPairs((prev) =>
                            prev.map((row, i) =>
                              i === idx ? { ...row, coDriverId: val } : row,
                            ),
                          );
                        }}
                        disabled={actionBusy !== null}
                        className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="">Pilih Supir Pengganti</option>
                        {drivers.map((driver) => {
                          const locked =
                            driver.status === "Bertugas" ||
                            driver.status === "Libur";
                          const used =
                            pair.driverId === driver.id ||
                            assignmentPairs.some(
                              (r, ri) =>
                                ri !== idx &&
                                (r.driverId === driver.id ||
                                  r.coDriverId === driver.id),
                            );
                          return (
                            <option
                              key={driver.id}
                              value={driver.id}
                              disabled={locked || used}
                            >
                              {locked
                                ? `${driver.code} · ${driver.name} (${driver.status})`
                                : used
                                  ? `${driver.code} · ${driver.name} (dipilih)`
                                  : `${driver.code} · ${driver.name}`}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                disabled={actionBusy !== null}
                onClick={() =>
                  setAssignmentPairs((prev) => [
                    ...prev,
                    { fleetUnitId: "", driverId: "", coDriverId: "" },
                  ])
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[12px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
              >
                <Plus size={14} strokeWidth={1.8} />
                <span>Tambah armada lain (+2 supir)</span>
              </button>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="scheduled-departure"
                  className="text-[13px] font-medium text-[var(--ink)]"
                >
                  Jadwal keberangkatan
                </label>
                <input
                  id="scheduled-departure"
                  type="datetime-local"
                  value={scheduledDeparture}
                  onChange={(e) => setScheduledDeparture(e.target.value)}
                  disabled={actionBusy !== null}
                  className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="estimated-arrival"
                  className="text-[13px] font-medium text-[var(--ink)]"
                >
                  Estimasi tiba{" "}
                  <span className="font-normal text-[var(--ink-muted)]">
                    (opsional)
                  </span>
                </label>
                <input
                  id="estimated-arrival"
                  type="datetime-local"
                  value={estimatedArrival}
                  onChange={(e) => setEstimatedArrival(e.target.value)}
                  disabled={actionBusy !== null}
                  className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="estimated-tariff"
                  className="text-[13px] font-medium text-[var(--ink)]"
                >
                  Estimasi tarif (Rp)
                </label>
                <input
                  id="estimated-tariff"
                  type="number"
                  min={0}
                  max={1000000000}
                  step={50000}
                  value={estimatedTariffIdr}
                  onChange={(e) => setEstimatedTariffIdr(e.target.value)}
                  disabled={actionBusy !== null}
                  className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label
                  htmlFor="admin-notes"
                  className="text-[13px] font-medium text-[var(--ink)]"
                >
                  Catatan operasional{" "}
                  <span className="font-normal text-[var(--ink-muted)]">
                    (opsional)
                  </span>
                </label>
                <textarea
                  id="admin-notes"
                  rows={2}
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  placeholder="Instruksi pra-pendinginan, pintu muat, atau SLA suhu"
                  disabled={actionBusy !== null}
                  className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={actionBusy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
              >
                <span>
                  {actionBusy === "approve"
                    ? "Menyimpan penugasan..."
                    : "Setujui dan tugaskan armada"}
                </span>
                <ArrowRight size={15} strokeWidth={1.5} />
              </button>
            </div>
          </form>

          <form
            onSubmit={handleRejectSubmit}
            className="rounded-xl border border-[var(--hairline)] bg-white p-6"
          >
            <div className="flex items-center gap-2.5">
              <XCircle
                size={18}
                strokeWidth={1.5}
                className="text-[#b91c1c]"
              />
              <h3 className="text-[16px] font-semibold text-[var(--ink)]">
                Tolak Permintaan
              </h3>
            </div>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
              Gunakan apabila koridor belum terjangkau atau jadwal tidak dapat
              dipenuhi.
            </p>
            <div className="mt-4 flex flex-col gap-1.5">
              <label
                htmlFor="reject-notes"
                className="text-[13px] font-medium text-[var(--ink)]"
              >
                Catatan penolakan
              </label>
              <textarea
                id="reject-notes"
                rows={2}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="Contoh: Jadwal bongkar mendesak belum tersedia pada slot koridor tersebut"
                disabled={actionBusy !== null}
                className="rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 py-2 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                disabled={actionBusy !== null}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#dc2626]/30 bg-white px-5 text-[13px] font-medium text-[#b91c1c] transition-colors hover:bg-[#dc2626]/5 disabled:opacity-60"
              >
                <span>
                  {actionBusy === "reject"
                    ? "Memproses..."
                    : "Tolak permintaan"}
                </span>
              </button>
            </div>
          </form>
        </>
      )}

      {/* Disetujui: Stage Progression */}
      {shipment.status === "Disetujui" && (
        <div className="rounded-xl border border-[var(--hairline)] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CalendarClock
                size={18}
                strokeWidth={1.5}
                className="text-[var(--accent)]"
              />
              <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                Progres Tahap Operasional
              </h3>
            </div>
            <span className="text-[12px] font-medium text-[var(--ink-secondary)]">
              Tahap aktif: {shipment.stage || "Pra-pendinginan"}
            </span>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-4">
            {SHIPMENT_STAGES.map((stage, idx) => {
              const isDoneOrCurrent = idx <= currentStageIndex;
              const isCurrent = idx === currentStageIndex;
              const canAdvance = idx > currentStageIndex;
              const isHandover = stage === "Serah terima";

              return (
                <button
                  key={stage}
                  type="button"
                  disabled={!canAdvance || actionBusy !== null}
                  onClick={() => {
                    if (isHandover) {
                      setPendingPodStage(true);
                      setActionError("");
                    } else {
                      setPendingPodStage(false);
                      void submitStageAdvance(stage);
                    }
                  }}
                  className={`flex flex-col items-start rounded-lg border px-3.5 py-3 text-left transition-colors ${
                    isCurrent
                      ? "border-[var(--navy)] bg-[var(--navy)] text-white"
                      : isDoneOrCurrent
                        ? "border-[#16a34a]/30 bg-[#16a34a]/8 text-[#15803d]"
                        : "border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 text-[var(--ink)] hover:border-[var(--accent)] hover:bg-white"
                  } disabled:cursor-default`}
                >
                  <span className="text-[11px] opacity-80 tabular-nums">
                    Tahap {idx + 1}
                  </span>
                  <span className="mt-0.5 text-[13px] font-medium">
                    {stage}
                  </span>
                  <span className="mt-1 text-[11px] opacity-80">
                    {isCurrent
                      ? "Sedang berjalan"
                      : isDoneOrCurrent
                        ? "Selesai"
                        : "Majukan ke tahap ini"}
                  </span>
                </button>
              );
            })}
          </div>

          {pendingPodStage && (
            <div className="mt-5 rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)] p-4">
              <p className="text-[14px] font-semibold text-[var(--ink)]">
                Konfirmasi Serah Terima (POD)
              </p>
              <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
                Menyelesaikan serah terima akan menutup pengiriman dan
                mengembalikan status unit armada serta supir menjadi Tersedia.
              </p>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pod-received-by"
                    className="text-[12px] font-medium text-[var(--ink)]"
                  >
                    Nama penerima POD
                  </label>
                  <input
                    id="pod-received-by"
                    type="text"
                    value={podReceivedBy}
                    onChange={(e) => setPodReceivedBy(e.target.value)}
                    placeholder="Contoh: Ibu Ratna (Kepala Gudang)"
                    disabled={actionBusy !== null}
                    className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="pod-notes"
                    className="text-[12px] font-medium text-[var(--ink)]"
                  >
                    Catatan POD{" "}
                    <span className="font-normal text-[var(--ink-muted)]">
                      (opsional)
                    </span>
                  </label>
                  <input
                    id="pod-notes"
                    type="text"
                    value={podNotes}
                    onChange={(e) => setPodNotes(e.target.value)}
                    placeholder="Segel utuh, jumlah koli sesuai"
                    disabled={actionBusy !== null}
                    className="h-10 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPendingPodStage(false)}
                  disabled={actionBusy !== null}
                  className="inline-flex h-9 items-center rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void submitStageAdvance("Serah terima")}
                  disabled={actionBusy !== null}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#16a34a] px-4 text-[12px] font-medium text-white hover:bg-[#15803d] disabled:opacity-60"
                >
                  <Check size={14} strokeWidth={1.8} />
                  <span>
                    {actionBusy === "stage"
                      ? "Menyimpan POD..."
                      : "Selesaikan serah terima"}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Disetujui or Selesai: Notifications & Portal Link Card */}
      {notifications && (
        <div className="rounded-xl border border-[var(--hairline)] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                Notifikasi Klien & Tautan Portal
              </h3>
              <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
                Salin pesan siap kirim ke WhatsApp, email konfirmasi, atau
                tautan pemantauan langsung untuk klien.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void copyText("portal", notifications.portalUrl)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-3.5 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
            >
              {copiedKey === "portal" ? (
                <Check size={14} strokeWidth={1.8} className="text-[#16a34a]" />
              ) : (
                <Copy size={14} strokeWidth={1.5} />
              )}
              <span>
                {copiedKey === "portal"
                  ? "Tautan tersalin"
                  : "Salin tautan portal"}
              </span>
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-12">
            <div className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)] px-4 py-2.5 text-[13px] tabular-nums sm:col-span-7">
              <span className="text-[var(--ink-muted)]">Tautan: </span>
              <Link
                href={notifications.portalPath}
                className="font-medium text-[var(--accent)] hover:underline"
              >
                {notifications.portalUrl}
              </Link>
            </div>
            {shipment.accessCode && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)] px-4 py-2 text-[13px] tabular-nums sm:col-span-5">
                <div>
                  <span className="text-[var(--ink-muted)]">Kode akses: </span>
                  <span className="font-semibold text-[var(--ink)]">
                    {shipment.accessCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => void copyText("access", shipment.accessCode ?? "")}
                  className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--hairline-strong)] bg-white px-2.5 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
                >
                  {copiedKey === "access" ? (
                    <Check size={13} strokeWidth={1.8} className="text-[#16a34a]" />
                  ) : (
                    <Copy size={13} strokeWidth={1.5} />
                  )}
                  <span>{copiedKey === "access" ? "Tersalin" : "Salin"}</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            {/* WhatsApp preview */}
            <div className="flex flex-col rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]">
                  <MessageSquare
                    size={15}
                    strokeWidth={1.5}
                    className="text-[#16a34a]"
                  />
                  <span>Pesan WhatsApp</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText("wa", notifications.whatsappMessage)
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-3 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
                >
                  {copiedKey === "wa" ? (
                    <Check
                      size={13}
                      strokeWidth={1.8}
                      className="text-[#16a34a]"
                    />
                  ) : (
                    <Copy size={13} strokeWidth={1.5} />
                  )}
                  <span>
                    {copiedKey === "wa" ? "Tersalin" : "Salin pesan WhatsApp"}
                  </span>
                </button>
              </div>
              <pre className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-[12px] leading-[1.6] text-[var(--ink-secondary)]">
                {notifications.whatsappMessage}
              </pre>
            </div>

            {/* Email preview */}
            <div className="flex flex-col rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink)]">
                  <Mail
                    size={15}
                    strokeWidth={1.5}
                    className="text-[var(--accent)]"
                  />
                  <span>Isi Email Konfirmasi</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      "email",
                      `Subjek: ${notifications.emailSubject}\n\n${notifications.emailBody}`,
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-white px-3 text-[12px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
                >
                  {copiedKey === "email" ? (
                    <Check
                      size={13}
                      strokeWidth={1.8}
                      className="text-[#16a34a]"
                    />
                  ) : (
                    <Copy size={13} strokeWidth={1.5} />
                  )}
                  <span>
                    {copiedKey === "email" ? "Tersalin" : "Salin isi email"}
                  </span>
                </button>
              </div>
              <p className="mt-3 text-[12px] font-medium text-[var(--ink)]">
                Subjek: {notifications.emailSubject}
              </p>
              <pre className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap font-sans text-[12px] leading-[1.6] text-[var(--ink-secondary)]">
                {notifications.emailBody}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Disetujui or Selesai: Cabin Temperature Checkpoints */}
      {(shipment.status === "Disetujui" || shipment.status === "Selesai") && (
        <div className="rounded-xl border border-[var(--hairline)] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Thermometer
                size={18}
                strokeWidth={1.5}
                className="text-[var(--accent)]"
              />
              <h3 className="text-[17px] font-semibold text-[var(--ink)]">
                Log Suhu Kabin & Checkpoint
              </h3>
            </div>
            <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
              {shipment.temperatureLogs.length} checkpoint tercatat
            </span>
          </div>

          {shipment.status === "Disetujui" && (
            <form
              onSubmit={handleTemperatureSubmit}
              className="mt-5 rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)]/60 p-4"
            >
              <p className="text-[13px] font-medium text-[var(--ink)]">
                Tambah checkpoint suhu baru
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="temp-checkpoint-label"
                    className="text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
                    Lokasi / checkpoint
                  </label>
                  <input
                    id="temp-checkpoint-label"
                    type="text"
                    value={checkpointLabel}
                    onChange={(e) => setCheckpointLabel(e.target.value)}
                    placeholder="Contoh: Gerbang Tol Cikarang"
                    disabled={actionBusy !== null}
                    className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="temp-primary"
                    className="text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
                    Suhu kabin (°C)
                  </label>
                  <input
                    id="temp-primary"
                    type="number"
                    step="0.1"
                    min={-40}
                    max={30}
                    value={temperatureC}
                    onChange={(e) => setTemperatureC(e.target.value)}
                    placeholder="-19.5"
                    disabled={actionBusy !== null}
                    className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="temp-secondary"
                    className="text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
                    Suhu zona 2 (°C){" "}
                    <span className="font-normal text-[var(--ink-muted)]">
                      {shipment.tempClass === "Multi-Temp"
                        ? "(zona kedua)"
                        : "(opsional)"}
                    </span>
                  </label>
                  <input
                    id="temp-secondary"
                    type="number"
                    step="0.1"
                    min={-40}
                    max={30}
                    value={secondaryTempC}
                    onChange={(e) => setSecondaryTempC(e.target.value)}
                    placeholder="+3.2"
                    disabled={actionBusy !== null}
                    className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] tabular-nums focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label
                    htmlFor="temp-notes"
                    className="text-[12px] font-medium text-[var(--ink-secondary)]"
                  >
                    Catatan inspeksi{" "}
                    <span className="font-normal text-[var(--ink-muted)]">
                      (opsional)
                    </span>
                  </label>
                  <input
                    id="temp-notes"
                    type="text"
                    value={tempNotes}
                    onChange={(e) => setTempNotes(e.target.value)}
                    placeholder="Kondisi kompresor stabil, pintu tersegel"
                    disabled={actionBusy !== null}
                    className="h-9 rounded-lg border border-[var(--hairline-strong)] bg-white px-3 text-[13px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div className="flex items-end">
                  <button
                    type="submit"
                    disabled={actionBusy !== null}
                    className="inline-flex h-9 w-full items-center justify-center rounded-full bg-[var(--navy)] px-4 text-[12px] font-medium text-white hover:bg-[var(--navy-surface)] disabled:opacity-60"
                  >
                    {actionBusy === "temp"
                      ? "Mencatat..."
                      : "Simpan checkpoint"}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Chronological temperature list */}
          <div className="mt-5">
            {shipment.temperatureLogs.length === 0 ? (
              <p className="rounded-lg border border-dashed border-[var(--hairline-strong)] px-4 py-6 text-center text-[13px] text-[var(--ink-muted)]">
                Belum ada checkpoint suhu kabin yang tercatat.
              </p>
            ) : (
              <div className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)]">
                {shipment.temperatureLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <p className="text-[14px] font-medium text-[var(--ink)]">
                        {log.checkpointLabel}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                        {formatWibDateTime(log.recordedAt)}
                        {log.notes ? ` · ${log.notes}` : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--accent)] tabular-nums">
                      <span>{formatTemp(log.temperatureC)}</span>
                      {log.secondaryTempC !== null && (
                        <span className="rounded-full bg-[var(--bg-stone)] px-2.5 py-0.5 text-[12px] text-[var(--ink)]">
                          Zona 2: {formatTemp(log.secondaryTempC)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Read-only Client <-> Driver Chat Log */}
      {(shipment.status === "Disetujui" || shipment.status === "Selesai") && (
        <ShipmentChatPanel
          title="Pantauan obrolan klien & supir"
          subtitle="Tampilan baca saja untuk pemantauan tim dispatch."
          messages={shipment.messages ?? []}
          selfRole="admin"
          readOnly
        />
      )}

      {/* Feedback Summary */}
      {(shipment.feedbacks?.length ?? 0) > 0 && (
        <div className="rounded-xl border border-[var(--hairline)] bg-white p-6">
          <h3 className="text-[16px] font-semibold text-[var(--ink)]">
            Feedback & evaluasi ({shipment.feedbacks?.length})
          </h3>
          <div className="mt-4 space-y-3">
            {(shipment.feedbacks ?? []).map((fb) => (
              <div
                key={fb.id}
                className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)]/50 p-4 text-[13px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-[var(--ink)]">
                    {fb.feedbackType === "client_service"
                      ? `Ulasan Klien: ${fb.authorName}`
                      : `Evaluasi Rekan: ${fb.authorName} ke ${fb.targetName ?? "rekan"}`}
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        strokeWidth={1.6}
                        className={
                          star <= fb.rating
                            ? "fill-[#d97706] text-[#d97706]"
                            : "text-slate-300"
                        }
                      />
                    ))}
                  </div>
                </div>
                {fb.comment && (
                  <p className="mt-2 text-[var(--ink-secondary)]">{fb.comment}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ShipmentsTab({
  shipments,
  fleetUnits,
  drivers,
  onShipmentUpdated,
  onTemperatureLogged,
  onUnauthorized,
}: ShipmentsTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>(shipments[0]?.id ?? "");

  const origin = useSyncExternalStore(
    subscribeOrigin,
    getClientOrigin,
    getServerOrigin,
  );

  const filteredShipments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return shipments.filter((item) => {
      if (statusFilter !== "Semua" && item.status !== statusFilter) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        item.trackingCode.toLowerCase().includes(query) ||
        item.companyName.toLowerCase().includes(query) ||
        item.routeCode.toLowerCase().includes(query)
      );
    });
  }, [shipments, statusFilter, searchQuery]);

  const selectedShipment = useMemo(() => {
    return (
      filteredShipments.find((s) => s.id === selectedId) ??
      filteredShipments[0] ??
      null
    );
  }, [filteredShipments, selectedId]);

  return (
    <div className="space-y-6">
      {/* Filter pills & search bar */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--hairline)] bg-white p-4 sm:flex-row sm:items-center">
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Filter status pengiriman"
        >
          {STATUS_FILTERS.map((filter) => {
            const active = statusFilter === filter;
            const displayLabel =
              filter === "Menunggu tinjauan" ? "Menunggu" : filter;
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
                {displayLabel}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari kode, perusahaan, atau rute"
            aria-label="Cari permintaan atau pengiriman"
            className="h-9 w-full rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 pr-3.5 pl-9 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Main split master-detail */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Shipment list */}
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[var(--hairline)] bg-white">
            <div className="border-b border-[var(--hairline)] px-5 py-3.5">
              <p className="text-[13px] font-medium text-[var(--ink-secondary)] tabular-nums">
                Menampilkan {filteredShipments.length} dari {shipments.length}{" "}
                data
              </p>
            </div>

            {filteredShipments.length === 0 ? (
              <div className="px-6 py-12 text-center text-[14px] text-[var(--ink-muted)]">
                Tidak ada permintaan atau pengiriman yang cocok dengan filter.
              </div>
            ) : (
              <div className="divide-y divide-[var(--hairline)]">
                {filteredShipments.map((item) => {
                  const selected = selectedShipment?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`flex w-full flex-col gap-2 px-5 py-4 text-left transition-colors ${
                        selected
                          ? "bg-[var(--bg-stone)]"
                          : "bg-white hover:bg-[var(--bg-stone)]/50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[14px] font-semibold text-[var(--accent)] tabular-nums">
                          {item.trackingCode}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${getStatusBadgeClasses(item.status)}`}
                        >
                          {item.status}
                        </span>
                      </div>

                      <p className="text-[15px] font-medium text-[var(--ink)]">
                        {item.companyName}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink-muted)]">
                        <span className="tabular-nums">
                          {item.routeCode} · {item.tempClass}
                        </span>
                        {item.stage ? (
                          <span className="font-medium text-[var(--ink-secondary)]">
                            Tahap: {item.stage}
                          </span>
                        ) : (
                          <span className="tabular-nums">
                            {formatWibDateTime(item.createdAt)}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right: Detail & action panel */}
        <div className="lg:col-span-7">
          {!selectedShipment ? (
            <div className="rounded-xl border border-[var(--hairline)] bg-white p-10 text-center text-[14px] text-[var(--ink-muted)]">
              Pilih salah satu pengiriman di sebelah kiri untuk melihat detail
              dan melakukan tindakan operasional.
            </div>
          ) : (
            <ShipmentDetailPanel
              key={selectedShipment.id}
              shipment={selectedShipment}
              fleetUnits={fleetUnits}
              drivers={drivers}
              origin={origin}
              onShipmentUpdated={onShipmentUpdated}
              onTemperatureLogged={onTemperatureLogged}
              onUnauthorized={onUnauthorized}
            />
          )}
        </div>
      </div>
    </div>
  );
}
