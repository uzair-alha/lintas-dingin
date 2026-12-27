"use client";

import { useMemo } from "react";
import { Star } from "lucide-react";
import type { AdminDashboardData, TempClass } from "@/types/coldchain";

interface AdminAnalyticsPanelProps {
  data: AdminDashboardData;
}

function formatIdrCompact(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function AdminAnalyticsPanel({ data }: AdminAnalyticsPanelProps) {
  const stats = useMemo(() => {
    const totalShipments = data.shipments.length;

    const tempCounts: Record<TempClass, number> = {
      Frozen: 0,
      Chilled: 0,
      "Multi-Temp": 0,
    };
    const corridorMap = new Map<string, number>();
    let totalTariffIdr = 0;
    let totalLogs = 0;
    let totalCapacityKg = 0;
    let activeCapacityKg = 0;
    let clientRatingSum = 0;
    let clientRatingCount = 0;

    for (const s of data.shipments) {
      tempCounts[s.tempClass] = (tempCounts[s.tempClass] ?? 0) + 1;
      corridorMap.set(s.routeCode, (corridorMap.get(s.routeCode) ?? 0) + 1);
      if (
        (s.status === "Disetujui" || s.status === "Selesai") &&
        typeof s.estimatedTariffIdr === "number"
      ) {
        totalTariffIdr += s.estimatedTariffIdr;
      }
      totalLogs += s.temperatureLogs.length;

      for (const fb of s.feedbacks ?? []) {
        if (fb.feedbackType === "client_service") {
          clientRatingSum += fb.rating;
          clientRatingCount += 1;
        }
      }
    }

    let fleetAvailable = 0;
    let fleetActive = 0;
    let fleetMaintenance = 0;
    for (const f of data.fleetUnits) {
      totalCapacityKg += f.capacityKg;
      if (f.status === "Tersedia") fleetAvailable += 1;
      else if (f.status === "Bertugas") {
        fleetActive += 1;
        activeCapacityKg += f.capacityKg;
      } else fleetMaintenance += 1;
    }

    let driverAvailable = 0;
    let driverActive = 0;
    let driverOff = 0;
    for (const d of data.drivers) {
      if (d.status === "Tersedia") driverAvailable += 1;
      else if (d.status === "Bertugas") driverActive += 1;
      else driverOff += 1;
    }

    const topCorridors = Array.from(corridorMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const payloadUtilPct =
      totalCapacityKg > 0
        ? Math.round((activeCapacityKg / totalCapacityKg) * 100)
        : 0;

    const avgClientRating =
      clientRatingCount > 0 ? clientRatingSum / clientRatingCount : null;

    return {
      totalShipments,
      tempCounts,
      topCorridors,
      totalTariffIdr,
      totalLogs,
      fleetAvailable,
      fleetActive,
      fleetMaintenance,
      fleetTotal: data.fleetUnits.length,
      totalCapacityKg,
      activeCapacityKg,
      payloadUtilPct,
      driverAvailable,
      driverActive,
      driverOff,
      driverTotal: data.drivers.length,
      avgClientRating,
      clientRatingCount,
    };
  }, [data]);

  const tempRows: { label: TempClass; count: number; color: string }[] = [
    { label: "Frozen", count: stats.tempCounts.Frozen, color: "bg-[#0a2239]" },
    { label: "Chilled", count: stats.tempCounts.Chilled, color: "bg-[#0284c7]" },
    {
      label: "Multi-Temp",
      count: stats.tempCounts["Multi-Temp"],
      color: "bg-[#38bdf8]",
    },
  ];

  const ringRadius = 30;
  const circumference = 2 * Math.PI * ringRadius;
  const strokeDashoffset =
    circumference - (stats.payloadUtilPct / 100) * circumference;

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-12">
      {/* Left: Cargo Temperature Mix & Top Corridors (compact) */}
      <div className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-5 lg:col-span-7">
        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-medium text-[var(--ink)]">
                Analitik muatan dan koridor
              </h2>
              <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
                Komposisi kelas suhu · {stats.totalLogs} log suhu tercatat
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] text-[var(--ink-muted)]">
                Total estimasi tarif
              </p>
              <p className="mt-0.5 text-[18px] font-semibold tracking-[-0.02em] text-[var(--ink)] tabular-nums">
                {formatIdrCompact(stats.totalTariffIdr)}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {tempRows.map((row) => {
              const pct =
                stats.totalShipments > 0
                  ? Math.round((row.count / stats.totalShipments) * 100)
                  : 0;
              return (
                <div key={row.label}>
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="font-medium text-[var(--ink)]">
                      {row.label}
                    </span>
                    <span className="text-[var(--ink-secondary)] tabular-nums">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
                    <div
                      className={`h-1.5 rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3.5">
          <span className="text-[12px] text-[var(--ink-muted)]">
            Koridor terpadat:
          </span>
          {stats.topCorridors.map(([code, count]) => (
            <span
              key={code}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-stone)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--ink)] tabular-nums"
            >
              <span>{code}</span>
              <span className="text-[var(--ink-muted)]">{count}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Right: Payload Utilization + Rating + Legend-backed status bars */}
      <div className="flex flex-col justify-between rounded-xl border border-[var(--hairline)] bg-white p-5 lg:col-span-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[15px] font-medium text-[var(--ink)]">
              Utilisasi kapasitas armada
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--ink-muted)] tabular-nums">
              {new Intl.NumberFormat("id-ID").format(stats.activeCapacityKg)} kg
              dari{" "}
              {new Intl.NumberFormat("id-ID").format(stats.totalCapacityKg)} kg
              bertugas
            </p>
            <div className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] text-[var(--ink-secondary)]">
              <Star
                size={13}
                strokeWidth={1.7}
                className={
                  stats.avgClientRating !== null
                    ? "fill-[#d97706] text-[#d97706]"
                    : "text-slate-300"
                }
              />
              <span className="font-medium text-[var(--ink)] tabular-nums">
                {stats.avgClientRating !== null
                  ? stats.avgClientRating.toFixed(1)
                  : "-"}
              </span>
              <span className="text-[var(--ink-muted)] tabular-nums">
                ({stats.clientRatingCount} ulasan klien)
              </span>
            </div>
          </div>

          <div className="relative flex h-[74px] w-[74px] shrink-0 items-center justify-center">
            <svg
              width="74"
              height="74"
              viewBox="0 0 74 74"
              className="-rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="37"
                cy="37"
                r={ringRadius}
                fill="none"
                stroke="#f1f5f9"
                strokeWidth="6"
              />
              <circle
                cx="37"
                cy="37"
                r={ringRadius}
                fill="none"
                stroke="#0284c7"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              />
            </svg>
            <span className="absolute text-[14px] font-semibold text-[var(--ink)] tabular-nums">
              {stats.payloadUtilPct}%
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-[var(--hairline)] pt-3.5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="font-medium text-[var(--ink)]">Armada</span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                  Siap {stats.fleetAvailable}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                  Bertugas {stats.fleetActive}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#d97706]" />
                  Perawatan {stats.fleetMaintenance}
                </span>
              </div>
            </div>
            <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
              <div
                className="h-1.5 bg-[#16a34a] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.fleetAvailable / Math.max(1, stats.fleetTotal)) * 100}%`,
                }}
              />
              <div
                className="h-1.5 bg-[#0284c7] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.fleetActive / Math.max(1, stats.fleetTotal)) * 100}%`,
                }}
              />
              <div
                className="h-1.5 bg-[#d97706] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.fleetMaintenance / Math.max(1, stats.fleetTotal)) * 100}%`,
                }}
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="font-medium text-[var(--ink)]">Supir</span>
              <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--ink-muted)] tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                  Siap {stats.driverAvailable}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#0284c7]" />
                  Bertugas {stats.driverActive}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#94a3b8]" />
                  Libur {stats.driverOff}
                </span>
              </div>
            </div>
            <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
              <div
                className="h-1.5 bg-[#16a34a] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.driverAvailable / Math.max(1, stats.driverTotal)) * 100}%`,
                }}
              />
              <div
                className="h-1.5 bg-[#0284c7] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.driverActive / Math.max(1, stats.driverTotal)) * 100}%`,
                }}
              />
              <div
                className="h-1.5 bg-[#94a3b8] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${(stats.driverOff / Math.max(1, stats.driverTotal)) * 100}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
