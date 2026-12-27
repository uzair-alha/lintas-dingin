"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  LogOut,
  RefreshCw,
  Check,
  AlertCircle,
  Loader2,
  Thermometer,
  Truck,
  ArrowRight,
  FileCheck2,
} from "lucide-react";
import {
  SHIPMENT_STAGES,
  type DriverShipment,
  type DriverWorkspaceData,
  type ShipmentStage,
  type TemperatureLogRecord,
} from "@/types/coldchain";
import { FeedbackCardForm } from "@/components/FeedbackCardForm";
import { FloatingChatButton } from "@/components/FloatingChatButton";

interface DriverWorkspaceClientProps {
  initialData: DriverWorkspaceData;
}

function formatWibDateTime(iso: string | null): string {
  if (!iso) return "Menunggu jadwal";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Menunggu jadwal";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted.replace(".", ":")} WIB`;
}

function formatTemp(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}°C`;
}

export function DriverWorkspaceClient({
  initialData,
}: DriverWorkspaceClientProps) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState<DriverWorkspaceData>(initialData);
  const [refreshing, setRefreshing] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  // Stage transition state
  const [stageLoading, setStageLoading] = useState(false);
  const [stageError, setStageError] = useState("");
  const [stageSuccess, setStageSuccess] = useState("");
  const [podRecipient, setPodRecipient] = useState("");
  const [podNotes, setPodNotes] = useState("");
  const [showPodForm, setShowPodForm] = useState(false);

  // Temperature form state
  const [checkpointLabel, setCheckpointLabel] = useState("");
  const [tempPrimary, setTempPrimary] = useState("");
  const [tempSecondary, setTempSecondary] = useState("");
  const [tempNotes, setTempNotes] = useState("");
  const [tempLoading, setTempLoading] = useState(false);
  const [tempError, setTempError] = useState("");
  const [tempSuccess, setTempSuccess] = useState("");

  const activeShipment: DriverShipment | null = workspace.activeShipment;
  const currentStageIndex = activeShipment?.stage
    ? SHIPMENT_STAGES.indexOf(activeShipment.stage)
    : -1;
  const nextStage: ShipmentStage | null =
    currentStageIndex >= 0 && currentStageIndex < SHIPMENT_STAGES.length - 1
      ? SHIPMENT_STAGES[currentStageIndex + 1]
      : null;

  async function refreshWorkspace() {
    setRefreshing(true);
    try {
      const response = await fetch("/api/supir/workspace", {
        cache: "no-store",
      });
      if (response.status === 401) {
        router.refresh();
        return;
      }
      if (response.ok) {
        const fresh = (await response.json()) as DriverWorkspaceData;
        setWorkspace(fresh);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/supir/auth", { method: "DELETE" });
    } finally {
      router.refresh();
    }
  }

  async function submitStageUpdate(targetStage: ShipmentStage) {
    if (!activeShipment) return;
    setStageError("");
    setStageSuccess("");
    setStageLoading(true);

    try {
      const response = await fetch(
        `/api/supir/shipments/${encodeURIComponent(activeShipment.id)}/stage`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stage: targetStage,
            podReceivedBy:
              targetStage === "Serah terima" ? podRecipient.trim() : null,
            podNotes: targetStage === "Serah terima" ? podNotes.trim() : "",
          }),
        },
      );

      if (response.status === 401) {
        router.refresh();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        shipment?: DriverShipment;
        error?: string;
      } | null;

      if (!response.ok || !body?.shipment) {
        setStageError(body?.error || "Gagal memperbarui tahap perjalanan.");
        return;
      }

      setShowPodForm(false);
      setPodRecipient("");
      setPodNotes("");
      setStageSuccess(`Tahap diperbarui ke ${targetStage}.`);
      await refreshWorkspace();
    } catch {
      setStageError("Koneksi terputus saat memperbarui tahap.");
    } finally {
      setStageLoading(false);
    }
  }

  async function handleLogTemp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeShipment) return;

    const label = checkpointLabel.trim();
    const parsedTemp = Number(tempPrimary);
    const parsedSecondary =
      tempSecondary.trim() === "" ? null : Number(tempSecondary);

    if (label.length < 2) {
      setTempError("Isi nama checkpoint minimal 2 karakter.");
      return;
    }
    if (!Number.isFinite(parsedTemp)) {
      setTempError("Masukkan angka suhu kabin yang valid.");
      return;
    }
    if (parsedSecondary !== null && !Number.isFinite(parsedSecondary)) {
      setTempError("Masukkan angka suhu Zona 2 yang valid.");
      return;
    }

    setTempError("");
    setTempSuccess("");
    setTempLoading(true);

    try {
      const response = await fetch(
        `/api/supir/shipments/${encodeURIComponent(activeShipment.id)}/temperatures`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkpointLabel: label,
            temperatureC: parsedTemp,
            secondaryTempC: parsedSecondary,
            notes: tempNotes.trim(),
          }),
        },
      );

      if (response.status === 401) {
        router.refresh();
        return;
      }

      const body = (await response.json().catch(() => null)) as {
        temperatureLog?: TemperatureLogRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.temperatureLog) {
        setTempError(body?.error || "Gagal menyimpan log suhu.");
        return;
      }

      const newLog = body.temperatureLog;
      setWorkspace((prev) => {
        if (!prev.activeShipment) return prev;
        return {
          ...prev,
          activeShipment: {
            ...prev.activeShipment,
            temperatureLogs: [
              ...prev.activeShipment.temperatureLogs,
              newLog,
            ],
          },
        };
      });
      setCheckpointLabel("");
      setTempPrimary("");
      setTempSecondary("");
      setTempNotes("");
      setTempSuccess("Catatan suhu tersimpan dan sinkron ke portal klien.");
    } catch {
      setTempError("Koneksi terputus saat menyimpan suhu.");
    } finally {
      setTempLoading(false);
    }
  }

  const driverStatusDot =
    workspace.driver.status === "Tersedia"
      ? "bg-[#16a34a]"
      : workspace.driver.status === "Bertugas"
        ? "bg-[var(--accent)]"
        : "bg-[#d97706]";

  return (
    <div className="mx-auto max-w-[580px] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
      {/* Driver identity bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--hairline)] bg-white p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-[var(--accent)] tabular-nums">
              {workspace.driver.code}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
              <span className={`h-1.5 w-1.5 rounded-full ${driverStatusDot}`} />
              {workspace.driver.status}
            </span>
          </div>
          <h1 className="mt-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[var(--ink)]">
            {workspace.driver.name}
          </h1>
          <p className="text-[12px] text-[var(--ink-muted)]">
            {workspace.driver.licenseType} · Hub {workspace.driver.homeHub}
            {workspace.myRole ? ` · ${workspace.myRole}` : ""}
          </p>
          {workspace.teammate && (
            <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
              Rekan bertugas:{" "}
              <span className="font-medium text-[var(--ink)]">
                {workspace.teammate.name}
              </span>{" "}
              ({workspace.teammate.code} · {workspace.teammate.role})
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshWorkspace()}
            disabled={refreshing}
            aria-label="Muat ulang tugas"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--hairline-strong)] text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)] disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              strokeWidth={1.5}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={loggingOut}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--hairline-strong)] px-3.5 text-[13px] font-medium text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)] disabled:opacity-50"
          >
            <LogOut size={15} strokeWidth={1.5} />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {activeShipment ? (
        <>
          {/* Active shipment summary card (Maritime Navy with cold-chain ambient glow) */}
          <section className="relative overflow-hidden rounded-2xl bg-[var(--navy)] p-5 text-white sm:p-6">
            <div
              className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-[#38bdf8]/20 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[12px] text-[var(--accent-ice)]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-ice)] animate-pulse" />
                  <span>Tugas aktif</span>
                </div>
                <p className="mt-1 text-[26px] font-semibold tracking-[-0.025em] tabular-nums">
                  {activeShipment.trackingCode}
                </p>
                <p className="mt-0.5 text-[15px] text-slate-200">
                  {activeShipment.companyName}
                </p>
              </div>
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[12px] font-medium text-white backdrop-blur-sm tabular-nums">
                {activeShipment.routeCode} · {activeShipment.tempClass}
              </span>
            </div>

            {activeShipment.fleetUnit && (
              <div className="relative z-10 mt-5 flex items-center justify-between gap-3 border-t border-white/15 pt-4 text-[13px]">
                <div className="flex items-center gap-2.5 text-slate-200">
                  <Truck size={16} strokeWidth={1.5} className="text-[var(--accent-ice)]" />
                  <span>
                    {activeShipment.fleetUnit.code} ·{" "}
                    {activeShipment.fleetUnit.name}
                  </span>
                </div>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white tabular-nums">
                  {activeShipment.fleetUnit.tempRange}
                </span>
              </div>
            )}

            <div className="relative z-10 mt-3 flex flex-wrap justify-between gap-2 text-[12px] text-slate-300 tabular-nums">
              <span>
                Berangkat: {formatWibDateTime(activeShipment.scheduledDeparture)}
              </span>
              <span>Tahap: {activeShipment.stage}</span>
            </div>
          </section>

          {/* 1-Tap Stage Progression */}
          <section className="rounded-2xl border border-[var(--hairline)] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                Progres tahap perjalanan
              </h2>
              <span className="text-[12px] font-medium text-[var(--accent)] tabular-nums">
                {Math.max(0, currentStageIndex + 1)} / {SHIPMENT_STAGES.length}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-4 gap-2">
              {SHIPMENT_STAGES.map((stageName, idx) => {
                const done = idx < currentStageIndex;
                const active = idx === currentStageIndex;
                return (
                  <div key={stageName} className="space-y-2">
                    <div
                      className={`h-1.5 w-full rounded-full transition-colors ${
                        done
                          ? "bg-[#16a34a]"
                          : active
                            ? "bg-[var(--accent)]"
                            : "bg-[var(--bg-stone)]"
                      }`}
                    />
                    <div className="flex items-center gap-1">
                      {done && (
                        <Check
                          size={12}
                          strokeWidth={2.2}
                          className="shrink-0 text-[#16a34a]"
                        />
                      )}
                      <p
                        className={`text-[11px] font-medium leading-tight ${
                          done
                            ? "text-[#16a34a]"
                            : active
                              ? "text-[var(--accent)]"
                              : "text-[var(--ink-muted)]"
                        }`}
                      >
                        {stageName}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {nextStage && !showPodForm && (
              <div className="mt-5">
                <button
                  type="button"
                  disabled={stageLoading}
                  onClick={() => {
                    if (nextStage === "Serah terima") {
                      setShowPodForm(true);
                    } else {
                      void submitStageUpdate(nextStage);
                    }
                  }}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
                >
                  {stageLoading ? (
                    <>
                      <Loader2 size={16} strokeWidth={1.6} className="animate-spin" />
                      <span>Memperbarui</span>
                    </>
                  ) : (
                    <>
                      <span>Lanjut ke tahap {nextStage}</span>
                      <ArrowRight size={16} strokeWidth={1.5} />
                    </>
                  )}
                </button>
              </div>
            )}

            {showPodForm && nextStage === "Serah terima" && (
              <div className="mt-5 space-y-3 rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)] p-4">
                <p className="text-[13px] font-semibold text-[var(--ink)]">
                  Konfirmasi bukti serah terima (POD)
                </p>
                <input
                  type="text"
                  placeholder="Nama penerima di lokasi bongkar"
                  value={podRecipient}
                  onChange={(e) => setPodRecipient(e.target.value)}
                  className="h-11 w-full rounded-lg border border-[var(--hairline-strong)] bg-white px-3.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Catatan serah terima (opsional)"
                  value={podNotes}
                  onChange={(e) => setPodNotes(e.target.value)}
                  className="w-full rounded-lg border border-[var(--hairline-strong)] bg-white px-3.5 py-2.5 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={stageLoading || podRecipient.trim().length < 2}
                    onClick={() => void submitStageUpdate("Serah terima")}
                    className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#16a34a] px-4 text-[13px] font-medium text-white disabled:opacity-50"
                  >
                    <Check size={15} strokeWidth={1.8} />
                    <span>Selesaikan pengiriman</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPodForm(false)}
                    className="inline-flex h-11 items-center justify-center rounded-full border border-[var(--hairline-strong)] bg-white px-4 text-[13px] font-medium text-[var(--ink)]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}

            {stageError && (
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-[#b91c1c]">
                <AlertCircle size={14} strokeWidth={1.6} />
                <span>{stageError}</span>
              </p>
            )}
            {stageSuccess && (
              <p className="mt-3 flex items-center gap-1.5 text-[13px] text-[#15803d]">
                <Check size={14} strokeWidth={1.8} />
                <span>{stageSuccess}</span>
              </p>
            )}
          </section>

          {/* Quick Temperature Checkpoint Form */}
          <section className="rounded-2xl border border-[var(--hairline)] bg-white p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Thermometer
                size={17}
                strokeWidth={1.5}
                className="text-[var(--accent)]"
              />
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                Catat suhu checkpoint
              </h2>
            </div>

            <form onSubmit={handleLogTemp} className="mt-4 space-y-3.5" noValidate>
              <input
                type="text"
                placeholder="Lokasi / titik kontrol (mis. Rest Area KM 207)"
                value={checkpointLabel}
                onChange={(e) => setCheckpointLabel(e.target.value)}
                disabled={tempLoading}
                className="h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
              />

              <div
                className={`grid gap-3 ${
                  activeShipment.tempClass === "Multi-Temp"
                    ? "grid-cols-2"
                    : "grid-cols-1"
                }`}
              >
                <input
                  type="number"
                  step="0.1"
                  placeholder={
                    activeShipment.tempClass === "Multi-Temp"
                      ? "Suhu Zona 1 (°C)"
                      : "Suhu kabin (°C)"
                  }
                  value={tempPrimary}
                  onChange={(e) => setTempPrimary(e.target.value)}
                  disabled={tempLoading}
                  className="h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                />

                {activeShipment.tempClass === "Multi-Temp" && (
                  <input
                    type="number"
                    step="0.1"
                    placeholder="Suhu Zona 2 (°C)"
                    value={tempSecondary}
                    onChange={(e) => setTempSecondary(e.target.value)}
                    disabled={tempLoading}
                    className="h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] tabular-nums placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                  />
                )}
              </div>

              {/* Quick-tap temperature presets tailored to tempClass */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] text-[var(--ink-muted)]">
                  Isi cepat:
                </span>
                {(activeShipment.tempClass === "Frozen"
                  ? [
                      { label: "-20.0°C", value: "-20.0" },
                      { label: "-19.5°C", value: "-19.5" },
                      { label: "-18.5°C", value: "-18.5" },
                      { label: "-18.0°C", value: "-18.0" },
                    ]
                  : activeShipment.tempClass === "Chilled"
                    ? [
                        { label: "+2.0°C", value: "2.0" },
                        { label: "+3.0°C", value: "3.0" },
                        { label: "+3.5°C", value: "3.5" },
                        { label: "+4.0°C", value: "4.0" },
                      ]
                    : [
                        { label: "-19.0°C", value: "-19.0" },
                        { label: "-18.0°C", value: "-18.0" },
                        { label: "+2.5°C", value: "2.5" },
                        { label: "+4.0°C", value: "4.0" },
                      ]
                ).map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    disabled={tempLoading}
                    onClick={() => setTempPrimary(preset.value)}
                    className="rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/70 px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)] tabular-nums transition-colors hover:border-[var(--accent)]/40 hover:bg-[#0284c7]/8 hover:text-[var(--accent)]"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <input
                type="text"
                placeholder="Catatan singkat (opsional)"
                value={tempNotes}
                onChange={(e) => setTempNotes(e.target.value)}
                disabled={tempLoading}
                className="h-11 w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
              />

              {tempError && (
                <p className="flex items-center gap-1.5 text-[13px] text-[#b91c1c]">
                  <AlertCircle size={14} strokeWidth={1.6} />
                  <span>{tempError}</span>
                </p>
              )}
              {tempSuccess && (
                <p className="flex items-center gap-1.5 text-[13px] text-[#15803d]">
                  <Check size={14} strokeWidth={1.8} />
                  <span>{tempSuccess}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={tempLoading}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                <span>{tempLoading ? "Menyimpan suhu" : "Simpan catatan suhu"}</span>
              </button>
            </form>
          </section>

          {/* Recent checkpoint logs */}
          <section className="rounded-2xl border border-[var(--hairline)] bg-white p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[16px] font-semibold text-[var(--ink)]">
                Riwayat suhu tercatat
              </h2>
              <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                {activeShipment.temperatureLogs.length} titik
              </span>
            </div>

            {activeShipment.temperatureLogs.length > 0 ? (
              <ul className="mt-4 divide-y divide-[var(--hairline)]">
                {[...activeShipment.temperatureLogs].reverse().map((log) => (
                  <li
                    key={log.id}
                    className="flex items-start justify-between gap-3 py-3 text-[13px]"
                  >
                    <div>
                      <p className="font-medium text-[var(--ink)]">
                        {log.checkpointLabel}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                        {formatWibDateTime(log.recordedAt)}
                      </p>
                      {log.notes && (
                        <p className="mt-1 text-[12px] text-[var(--ink-secondary)]">
                          {log.notes}
                        </p>
                      )}
                    </div>
                    <div className="text-right font-semibold text-[var(--accent)] tabular-nums">
                      <p>{formatTemp(log.temperatureC)}</p>
                      {log.secondaryTempC !== null && (
                        <p className="text-[12px] font-medium text-[var(--ink)]">
                          {formatTemp(log.secondaryTempC)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[13px] text-[var(--ink-muted)]">
                Belum ada catatan suhu yang direkam untuk tugas ini.
              </p>
            )}
          </section>
        </>
      ) : (
        <div className="space-y-5">
          <section className="rounded-2xl border border-[var(--hairline)] bg-white p-6 text-center">
            <p className="text-[16px] font-semibold text-[var(--ink)]">
              Tidak ada tugas aktif saat ini
            </p>
            <p className="mt-1.5 text-[14px] text-[var(--ink-secondary)]">
              Tugas pengiriman baru akan muncul otomatis di sini setelah
              ditugaskan oleh tim dispatch di dashboard admin.
            </p>

            {workspace.latestCompletedShipment && (
              <div className="mt-6 rounded-xl border border-[var(--hairline)] bg-[var(--bg-stone)] p-4 text-left text-[13px]">
                <div className="flex items-center gap-2 font-medium text-[#15803d]">
                  <FileCheck2 size={15} strokeWidth={1.6} />
                  <span>Pengiriman terakhir selesai</span>
                </div>
                <p className="mt-2 font-semibold text-[var(--ink)] tabular-nums">
                  {workspace.latestCompletedShipment.trackingCode} ·{" "}
                  {workspace.latestCompletedShipment.companyName}
                </p>
                <p className="mt-0.5 text-[var(--ink-secondary)]">
                  Diterima oleh{" "}
                  {workspace.latestCompletedShipment.podReceivedBy ?? "-"}
                </p>
              </div>
            )}
          </section>

          {workspace.latestCompletedShipment && workspace.teammate && (
            <FeedbackCardForm
              title={`Feedback untuk rekan: ${workspace.teammate.name}`}
              description={`Nilai kerja sama ${workspace.teammate.role} (${workspace.teammate.code}) pada pengiriman ${workspace.latestCompletedShipment.trackingCode}.`}
              submitLabel="Kirim feedback rekan"
              endpoint={`/api/supir/shipments/${encodeURIComponent(workspace.latestCompletedShipment.id)}/feedback`}
              placeholder="Catatan kerja sama, ketepatan waktu, atau kerapihan cek suhu..."
              existing={
                workspace.latestCompletedShipment.feedbacks?.find(
                  (fb) =>
                    fb.feedbackType === "driver_peer" &&
                    fb.fromDriverId === workspace.driver.id,
                ) ?? null
              }
            />
          )}
        </div>
      )}

      {/* Isolated floating chat button (only the button polls for unread count) */}
      {(activeShipment || workspace.latestCompletedShipment) && (
        <FloatingChatButton
          href="/supir/chat"
          label="Chat klien"
          pollEndpoint="/api/supir/workspace"
          viewerRole="driver"
          initialUnreadCount={
            (
              (activeShipment ?? workspace.latestCompletedShipment)
                ?.messages ?? []
            ).filter(
              (m) =>
                (m.senderRole === "client" || m.senderRole === "admin") &&
                !m.isRead &&
                !m.isDeleted,
            ).length
          }
        />
      )}
    </div>
  );
}
