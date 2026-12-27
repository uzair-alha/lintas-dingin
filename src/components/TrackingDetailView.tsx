"use client";

import { useState, type CSSProperties } from "react";
import {
  Check,
  Copy,
  Clock,
  AlertCircle,
  Info,
  FileDown,
  Snowflake,
  Package,
  Truck,
  FileCheck2,
} from "lucide-react";
import { CORRIDOR_ROUTES } from "@/data/coldchain";
import { FleetCapacityGauge } from "@/components/FleetCapacityGauge";
import { TemperatureTrendChart } from "@/components/TemperatureTrendChart";
import { FeedbackCardForm } from "@/components/FeedbackCardForm";
import { FloatingChatButton } from "@/components/FloatingChatButton";
import { downloadShipmentAuditPdf } from "@/lib/pdf/audit-report";
import {
  SHIPMENT_STAGES,
  type PublicShipmentTracking,
  type ShipmentStage,
  type ShipmentStatus,
} from "@/types/coldchain";

interface TrackingDetailViewProps {
  shipment: PublicShipmentTracking;
}

const STAGE_ICONS = {
  "Pra-pendinginan": Snowflake,
  Muat: Package,
  "Dalam transit": Truck,
  "Serah terima": FileCheck2,
} as const;

const STAGE_DESCRIPTIONS: Record<ShipmentStage, string> = {
  "Pra-pendinginan": "Kabin diturunkan hingga suhu target sebelum muat.",
  Muat: "Pemeriksaan kondisi muatan dan segel pintu gudang asal.",
  "Dalam transit": "Perjalanan koridor dengan pemantauan sensor berkala.",
  "Serah terima": "Bongkar muatan dan tanda tangan bukti terima digital.",
};

function formatWibDateTime(iso: string | null): string {
  if (!iso) {
    return "Menunggu penjadwalan";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Menunggu penjadwalan";
  }
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
  const timePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
  return `${datePart}, ${timePart} WIB`;
}

function formatIdr(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) {
    return "Menunggu penetapan";
  }
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

function formatTemperature(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded * 10)
    ? rounded.toFixed(1)
    : rounded.toFixed(2);
  if (rounded > 0) {
    return `+${text}°C`;
  }
  return `${text}°C`;
}

function getStatusBadgeClasses(status: ShipmentStatus): string {
  switch (status) {
    case "Selesai":
      return "border-[#16a34a]/25 bg-[#16a34a]/10 text-[#16a34a]";
    case "Disetujui":
      return "border-[#0a2239] bg-[#0a2239] text-white";
    case "Ditolak":
      return "border-[#dc2626]/25 bg-[#dc2626]/8 text-[#dc2626]";
    case "Menunggu tinjauan":
    default:
      return "border-[#0284c7]/25 bg-[#0284c7]/10 text-[#0284c7]";
  }
}

function getHeaderSurfaceClasses(status: ShipmentStatus): string {
  switch (status) {
    case "Selesai":
      return "border-[var(--hairline)] bg-gradient-to-r from-[#f0fdf4] via-white to-white";
    case "Ditolak":
      return "border-[var(--hairline)] bg-gradient-to-r from-[#fef2f2] via-white to-white";
    case "Disetujui":
    case "Menunggu tinjauan":
    default:
      return "border-[var(--hairline)] bg-gradient-to-r from-[#f0f9ff] via-white to-white";
  }
}

function getTimelineBackgroundStyle(
  status: ShipmentStatus,
  activeStageIndex: number,
): CSSProperties {
  if (status === "Selesai") {
    return {
      background:
        "linear-gradient(90deg, #f0fdf4 0%, #f7fef9 100%)",
    };
  }
  if (status === "Ditolak") {
    return {
      background:
        "linear-gradient(90deg, #fef2f2 0%, #ffffff 70%)",
    };
  }
  if (status === "Disetujui" && activeStageIndex >= 0) {
    // 0 -> 25%, 1 -> 50%, 2 -> 75%, 3 -> 100%
    const pct = Math.min(100, (activeStageIndex + 1) * 25);
    const fadeEnd = Math.min(100, pct + 14);
    return {
      background: `linear-gradient(90deg, #f0f9ff 0%, #f5fbff ${pct}%, #ffffff ${fadeEnd}%)`,
    };
  }
  return {
    background:
      "linear-gradient(90deg, #f0f9ff 0%, #ffffff 45%)",
  };
}

export function TrackingDetailView({ shipment }: TrackingDetailViewProps) {
  const [copied, setCopied] = useState(false);
  const initialUnreadCount = (shipment.messages ?? []).filter(
    (m) =>
      (m.senderRole === "driver" ||
        m.senderRole === "co_driver" ||
        m.senderRole === "admin") &&
      !m.isRead &&
      !m.isDeleted,
  ).length;
  const assignments = shipment.assignments ?? [];

  const corridor = CORRIDOR_ROUTES.find(
    (item) => item.code === shipment.routeCode,
  );
  const corridorLabel = corridor
    ? `${corridor.code} (${corridor.origin} ke ${corridor.destination})`
    : shipment.routeCode === "LAINNYA"
      ? "LAINNYA (Rute khusus antar kota)"
      : shipment.routeCode;

  const logs = shipment.temperatureLogs ?? [];
  const hasLogs = logs.length > 0;
  const primaryTemps = logs.map((l) => l.temperatureC);
  const secondaryTemps = logs
    .map((l) => l.secondaryTempC)
    .filter((v): v is number => v !== null);

  const minTemp = hasLogs ? Math.min(...primaryTemps) : null;
  const maxTemp = hasLogs ? Math.max(...primaryTemps) : null;
  const avgTemp = hasLogs
    ? primaryTemps.reduce((acc, v) => acc + v, 0) / primaryTemps.length
    : null;

  const hasSecondary = secondaryTemps.length > 0;
  const secMin = hasSecondary ? Math.min(...secondaryTemps) : null;
  const secMax = hasSecondary ? Math.max(...secondaryTemps) : null;
  const secAvg = hasSecondary
    ? secondaryTemps.reduce((acc, v) => acc + v, 0) / secondaryTemps.length
    : null;

  const activeStageIndex = shipment.stage
    ? SHIPMENT_STAGES.indexOf(shipment.stage)
    : -1;

  const isCompleted = shipment.status === "Selesai";
  const isApproved = shipment.status === "Disetujui";
  const isPending = shipment.status === "Menunggu tinjauan";
  const isRejected = shipment.status === "Ditolak";
  const hasPod = Boolean(shipment.podReceivedBy && shipment.podReceivedAt);

  async function handleCopyCode() {
    try {
      await navigator.clipboard.writeText(shipment.trackingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header summary card (soft status-aware tint) */}
      <section
        className={`rounded-xl border p-6 sm:p-8 ${getHeaderSurfaceClasses(shipment.status)}`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-[var(--ink)] sm:text-[34px] tabular-nums">
                {shipment.trackingCode}
              </h1>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-[12px] font-medium ${getStatusBadgeClasses(shipment.status)}`}
              >
                {shipment.status}
              </span>
            </div>
            <p className="mt-1.5 text-[17px] font-medium text-[var(--ink)]">
              {shipment.companyName}
            </p>
            <p className="mt-1 text-[13px] text-[var(--ink-muted)] tabular-nums">
              {corridor
                ? `${corridor.origin} ke ${corridor.destination}`
                : corridorLabel}{" "}
              · Dibuat {formatWibDateTime(shipment.createdAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/70 px-3.5 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-stone)] hover:text-[var(--ink)]"
            >
              {copied ? (
                <>
                  <Check
                    size={14}
                    strokeWidth={1.6}
                    className="text-[#16a34a]"
                  />
                  <span>Tersalin</span>
                </>
              ) : (
                <>
                  <Copy size={14} strokeWidth={1.5} />
                  <span>Salin kode</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadShipmentAuditPdf(shipment)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--navy)] px-4 text-[12px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)]"
            >
              <FileDown size={14} strokeWidth={1.6} />
              <span>Unduh PDF</span>
            </button>
          </div>
        </div>
      </section>

      {/* Operational status notice for pending / rejected */}
      {isPending && (
        <section
          className="flex items-start gap-3.5 rounded-xl border border-[#0284c7]/25 bg-[#0284c7]/6 p-5 text-[var(--ink)]"
          aria-live="polite"
        >
          <Info
            size={18}
            strokeWidth={1.5}
            className="mt-0.5 shrink-0 text-[var(--accent)]"
          />
          <div>
            <h2 className="text-[15px] font-medium text-[var(--ink)]">
              Permintaan sedang ditinjau tim dispatch
            </h2>
            <p className="mt-1 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
              Kami sedang menyiapkan alokasi unit armada reefer, supir bertugas,
              jadwal keberangkatan, dan estimasi tarif untuk koridor{" "}
              <span className="font-medium text-[var(--ink)] tabular-nums">
                {shipment.routeCode}
              </span>
              . Detail penugasan dan catatan suhu akan muncul otomatis di halaman
              ini setelah permintaan disetujui.
            </p>
          </div>
        </section>
      )}

      {isRejected && (
        <section
          className="flex items-start gap-3.5 rounded-xl border border-[#dc2626]/25 bg-[#dc2626]/6 p-5 text-[var(--ink)]"
          aria-live="polite"
        >
          <AlertCircle
            size={18}
            strokeWidth={1.5}
            className="mt-0.5 shrink-0 text-[#dc2626]"
          />
          <div>
            <h2 className="text-[15px] font-medium text-[var(--ink)]">
              Permintaan tidak dapat dijadwalkan
            </h2>
            <p className="mt-1 text-[14px] leading-[1.6] text-[var(--ink-secondary)]">
              Permintaan pengiriman ini berstatus ditolak oleh tim dispatch.
              Anda masih dapat meninjau rincian spesifikasi muatan di bawah atau
              mengajukan permintaan jadwal baru melalui halaman beranda.
            </p>
          </div>
        </section>
      )}

      {/* 4-stage operational timeline (background fills smoothly with stage progress) */}
      <section
        className="rounded-xl border border-[var(--hairline)] p-6 transition-all duration-700 sm:p-8"
        style={getTimelineBackgroundStyle(shipment.status, activeStageIndex)}
      >
        <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[var(--ink)]">
          Tahapan operasional pengiriman
        </h2>

        <ol className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {SHIPMENT_STAGES.map((stageName, idx) => {
            const state = isCompleted
              ? "completed"
              : isApproved && activeStageIndex >= 0
                ? idx < activeStageIndex
                  ? "completed"
                  : idx === activeStageIndex
                    ? "active"
                    : "upcoming"
                : "upcoming";
            const StageIcon = STAGE_ICONS[stageName];

            return (
              <li key={stageName}>
                <div className="mb-3 flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                      state === "completed"
                        ? "bg-[#16a34a] text-white"
                        : state === "active"
                          ? "frost-circle text-white"
                          : "border border-[var(--hairline-strong)] bg-[var(--bg-stone)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {state === "completed" ? (
                      <Check size={16} strokeWidth={2} />
                    ) : (
                      <StageIcon size={16} strokeWidth={1.7} />
                    )}
                  </span>
                  <div
                    className={`h-0.5 flex-1 rounded-full ${
                      state === "completed"
                        ? "bg-[#16a34a]"
                        : state === "active"
                          ? "frost-line"
                          : "bg-[var(--hairline)]"
                    }`}
                  />
                </div>

                <h3
                  className={`text-[15px] font-medium ${
                    state === "upcoming"
                      ? "text-[var(--ink-secondary)]"
                      : "text-[var(--ink)]"
                  }`}
                >
                  {stageName}
                </h3>
                <p
                  className={`mt-0.5 text-[12px] font-medium ${
                    state === "completed"
                      ? "text-[#16a34a]"
                      : state === "active"
                        ? "text-[var(--accent)]"
                        : "text-[var(--ink-muted)]"
                  }`}
                >
                  {state === "completed"
                    ? "Selesai"
                    : state === "active"
                      ? "Berlangsung"
                      : "Menunggu"}
                </p>
                <p className="mt-1.5 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
                  {STAGE_DESCRIPTIONS[stageName]}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Fleet assignment, schedule, tariff & cargo specifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-[var(--hairline)] bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[var(--ink)]">
              Penugasan armada
            </h2>
            {assignments.length > 0 && (
              <span className="text-[13px] text-[var(--ink-muted)] tabular-nums">
                {assignments.length} armada · {assignments.length * 2} supir
              </span>
            )}
          </div>

          {shipment.fleetUnit ? (
            <div className="mt-6 space-y-4">
              {assignments.length > 0 ? (
                assignments.map((pair) => (
                  <FleetCapacityGauge
                    key={pair.id}
                    fleet={pair.fleetUnit}
                    driverName={pair.driver.name}
                    coDriverName={pair.coDriver.name}
                  />
                ))
              ) : (
                <FleetCapacityGauge
                  fleet={shipment.fleetUnit}
                  driverName={shipment.driverName}
                />
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-lg border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 p-6 text-[14px] text-[var(--ink-secondary)]">
              <div className="flex items-start gap-3">
                <Clock
                  size={17}
                  strokeWidth={1.5}
                  className="mt-0.5 shrink-0 text-[var(--ink-muted)]"
                />
                <p>
                  {isRejected
                    ? "Tidak ada armada yang ditugaskan karena permintaan tidak dilanjutkan."
                    : "Unit armada dan pasangan supir bertugas akan ditampilkan setelah tim dispatch menyetujui permintaan."}
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Schedule, tariff & submitted cargo specs */}
        <section className="rounded-xl border border-[var(--hairline)] bg-white p-6 sm:p-8 lg:col-span-5">
          <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Jadwal dan muatan
          </h2>

          <dl className="mt-6 divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] text-[14px]">
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[var(--ink-muted)]">Koridor</dt>
              <dd className="text-right font-medium text-[var(--ink)] tabular-nums">
                {shipment.routeCode}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[var(--ink-muted)]">Kelas suhu</dt>
              <dd className="text-right font-medium text-[var(--ink)]">
                {shipment.tempClass}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-3.5">
              <dt className="text-[var(--ink-muted)]">Frekuensi</dt>
              <dd className="text-right text-[var(--ink)]">
                {shipment.frequency}
              </dd>
            </div>
            {shipment.fleetUnit && (
              <>
                <div className="flex flex-wrap justify-between gap-3 py-3.5">
                  <dt className="text-[var(--ink-muted)]">Jadwal berangkat</dt>
                  <dd className="text-right font-medium text-[var(--ink)] tabular-nums">
                    {formatWibDateTime(shipment.scheduledDeparture)}
                  </dd>
                </div>
                <div className="flex flex-wrap justify-between gap-3 py-3.5">
                  <dt className="text-[var(--ink-muted)]">Estimasi tiba</dt>
                  <dd className="text-right font-medium text-[var(--ink)] tabular-nums">
                    {shipment.estimatedArrival
                      ? formatWibDateTime(shipment.estimatedArrival)
                      : "Menyesuaikan kondisi rute"}
                  </dd>
                </div>
              </>
            )}
            <div className="py-3.5">
              <dt className="text-[var(--ink-muted)]">Catatan muatan</dt>
              <dd className="mt-1.5 text-[14px] leading-[1.6] text-[var(--ink)]">
                {shipment.cargoNotes.trim()
                  ? shipment.cargoNotes
                  : "Tidak ada catatan muatan tambahan."}
              </dd>
            </div>
            {shipment.fleetUnit && (
              <div className="flex flex-wrap items-baseline justify-between gap-3 py-4">
                <dt className="font-medium text-[var(--ink)]">Estimasi tarif</dt>
                <dd className="text-right text-[18px] font-semibold tracking-[-0.015em] text-[var(--navy)] tabular-nums">
                  {formatIdr(shipment.estimatedTariffIdr)}
                </dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      {/* Cabin temperature checkpoints */}
      <section className="rounded-xl border border-[var(--hairline)] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Riwayat suhu kabin
          </h2>
          <p className="text-[13px] text-[var(--ink-muted)] tabular-nums">
            {logs.length} titik pencatatan
          </p>
        </div>

        {/* Temperature-reactive summary & interactive trend curve */}
        <div className="mt-6">
          <TemperatureTrendChart tempClass={shipment.tempClass} logs={logs} />
        </div>

        {hasSecondary && secMin !== null && secMax !== null && secAvg !== null && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)] px-4 py-3 text-[13px] text-[var(--ink-secondary)]">
            <span className="font-medium text-[var(--ink)]">
              Kompartemen kedua (Multi-Temp)
            </span>
            <span className="tabular-nums">
              Minimum {formatTemperature(secMin)} · Maksimum{" "}
              {formatTemperature(secMax)} · Rata-rata{" "}
              {formatTemperature(secAvg)}
            </span>
          </div>
        )}

        {hasLogs ? (
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left text-[14px]">
              <thead>
                <tr className="border-b border-[var(--hairline-strong)] text-[12px] font-medium text-[var(--ink-muted)]">
                  <th className="pb-3 pr-4 font-medium">Waktu (WIB)</th>
                  <th className="pb-3 pr-4 font-medium">Titik kontrol</th>
                  <th className="pb-3 pr-4 font-medium">Suhu kabin</th>
                  {hasSecondary && (
                    <th className="pb-3 pr-4 font-medium">Zona 2</th>
                  )}
                  <th className="pb-3 font-medium">Catatan operasional</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {logs.map((log) => (
                  <tr key={log.id} className="align-top">
                    <td className="whitespace-nowrap py-3.5 pr-4 text-[13px] text-[var(--ink-secondary)] tabular-nums">
                      {formatWibDateTime(log.recordedAt)}
                    </td>
                    <td className="py-3.5 pr-4 font-medium text-[var(--ink)]">
                      {log.checkpointLabel}
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-4 font-semibold text-[var(--accent)] tabular-nums">
                      {formatTemperature(log.temperatureC)}
                    </td>
                    {hasSecondary && (
                      <td className="whitespace-nowrap py-3.5 pr-4 font-medium text-[var(--ink)] tabular-nums">
                        {log.secondaryTempC !== null
                          ? formatTemperature(log.secondaryTempC)
                          : "-"}
                      </td>
                    )}
                    <td className="py-3.5 text-[13px] text-[var(--ink-secondary)]">
                      {log.notes.trim() ? log.notes : "Kondisi stabil"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-6 rounded-lg border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 p-6 text-[14px] text-[var(--ink-secondary)]">
            Belum ada catatan suhu kabin yang direkam untuk pengiriman ini.
          </div>
        )}
      </section>

      {/* Proof of Delivery & temperature audit summary */}
      <section className="rounded-xl border border-[var(--hairline)] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[18px] font-medium tracking-[-0.015em] text-[var(--ink)]">
            Bukti serah terima dan ringkasan audit suhu
          </h2>
          {hasPod && (
            <span className="inline-flex items-center gap-2 text-[13px] font-medium text-[var(--ink)]">
              <span className="h-2 w-2 rounded-full bg-[#16a34a]" aria-hidden="true" />
              <span>Serah terima selesai</span>
            </span>
          )}
        </div>

        {hasPod ? (
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <dl className="divide-y divide-[var(--hairline)] rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)]/50 px-5 text-[14px]">
              <div className="flex justify-between gap-4 py-3.5">
                <dt className="text-[var(--ink-muted)]">Diterima oleh</dt>
                <dd className="text-right font-medium text-[var(--ink)]">
                  {shipment.podReceivedBy}
                </dd>
              </div>
              <div className="flex justify-between gap-4 py-3.5">
                <dt className="text-[var(--ink-muted)]">Waktu serah terima</dt>
                <dd className="text-right font-medium text-[var(--ink)] tabular-nums">
                  {formatWibDateTime(shipment.podReceivedAt)}
                </dd>
              </div>
              <div className="py-3.5">
                <dt className="text-[var(--ink-muted)]">Catatan penerima</dt>
                <dd className="mt-1 text-[14px] leading-[1.6] text-[var(--ink)]">
                  {shipment.podNotes.trim()
                    ? shipment.podNotes
                    : "Muatan diterima lengkap sesuai kondisi suhu."}
                </dd>
              </div>
            </dl>

            <div className="flex flex-col justify-between rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)]/50 p-5">
              <div>
                <p className="text-[13px] font-medium text-[var(--ink-muted)]">
                  Ringkasan audit mutu rantai dingin
                </p>
                <p className="mt-2 text-[15px] font-medium text-[var(--ink)]">
                  {hasLogs
                    ? `Tercatat ${logs.length} titik pemeriksaan suhu untuk kelas ${shipment.tempClass}.`
                    : `Pengiriman kelas ${shipment.tempClass} telah diserahterimakan.`}
                </p>
                {minTemp !== null && maxTemp !== null && avgTemp !== null && (
                  <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-secondary)] tabular-nums">
                    Rentang tercatat {formatTemperature(minTemp)} hingga{" "}
                    {formatTemperature(maxTemp)} dengan rata-rata{" "}
                    {formatTemperature(avgTemp)}.
                  </p>
                )}
              </div>
              <p className="mt-4 border-t border-[var(--hairline)] pt-3 text-[12px] text-[var(--ink-muted)] tabular-nums">
                Diperbarui terakhir: {formatWibDateTime(shipment.updatedAt)}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-5 rounded-lg border border-dashed border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 p-5 text-[14px] text-[var(--ink-secondary)]">
            Dokumen serah terima digital (POD) dan ringkasan audit suhu akan
            tersedia setelah armada menyelesaikan tahap{" "}
            <span className="font-medium text-[var(--ink)]">Serah terima</span>{" "}
            di lokasi tujuan.
          </div>
        )}
      </section>

      {/* Post-Delivery Client Feedback */}
      {isCompleted && (
        <FeedbackCardForm
          title="Ulasan layanan pengiriman"
          description="Bagikan penilaian Anda atas kondisi suhu barang, ketepatan waktu, dan pelayanan tim pengantar."
          submitLabel="Kirim ulasan"
          endpoint={`/api/shipments/${encodeURIComponent(shipment.trackingCode)}/feedback`}
          existing={shipment.clientFeedback ?? null}
        />
      )}

      {/* Isolated floating chat button (only the button polls for unread count) */}
      {(isApproved || isCompleted) && (
        <FloatingChatButton
          href={`/pantau/${encodeURIComponent(shipment.trackingCode)}/chat`}
          label="Chat tim supir"
          pollEndpoint={`/api/shipments/${encodeURIComponent(shipment.trackingCode)}`}
          viewerRole="client"
          initialUnreadCount={initialUnreadCount}
        />
      )}
    </div>
  );
}
