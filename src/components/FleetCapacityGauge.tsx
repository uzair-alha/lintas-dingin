"use client";

import type { PublicFleetSummary } from "@/types/coldchain";

interface FleetCapacityGaugeProps {
  fleet: PublicFleetSummary;
  driverName?: string | null;
  coDriverName?: string | null;
}

const MAX_CAPACITY_KG = 8000;
const MAX_VOLUME_M3 = 32;
const MAX_PALLETS = 14;

function formatCompactKg(kg: number): string {
  if (kg >= 1000) {
    const tons = kg / 1000;
    return `${Number.isInteger(tons) ? tons : tons.toFixed(1)}t`;
  }
  return `${kg} kg`;
}

export function FleetCapacityGauge({
  fleet,
  driverName,
  coDriverName,
}: FleetCapacityGaugeProps) {
  const weightPct = Math.min(
    100,
    Math.round((fleet.capacityKg / MAX_CAPACITY_KG) * 100),
  );
  const volumePct = Math.min(
    100,
    Math.round((fleet.volumeM3 / MAX_VOLUME_M3) * 100),
  );
  const palletPct = Math.min(
    100,
    Math.round((fleet.palletCapacity / MAX_PALLETS) * 100),
  );

  const hasDrivers = Boolean(driverName || coDriverName);

  const verticalMetrics = [
    {
      label: "Berat",
      value: formatCompactKg(fleet.capacityKg),
      pct: weightPct,
      title: `Kapasitas berat: ${new Intl.NumberFormat("id-ID").format(fleet.capacityKg)} kg`,
    },
    {
      label: "Volume",
      value: `${fleet.volumeM3} m³`,
      pct: volumePct,
      title: `Volume kabin: ${fleet.volumeM3} m³`,
    },
    {
      label: "Palet",
      value: `${fleet.palletCapacity}`,
      pct: palletPct,
      title: `Kapasitas palet: ${fleet.palletCapacity} palet`,
    },
  ];

  return (
    <div className="rounded-lg border border-[var(--hairline)] bg-[var(--bg-stone)]/60 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[12px] font-medium text-[var(--accent)] tabular-nums">
            {fleet.code}
          </p>
          <h3 className="mt-0.5 text-[18px] font-medium text-[var(--ink)]">
            {fleet.name}
          </h3>
        </div>
        <span className="rounded-full border border-[var(--hairline-strong)] bg-white px-3 py-1 text-[13px] font-medium text-[var(--ink)] tabular-nums">
          {fleet.tempRange}
        </span>
      </div>

      <div className="mt-5 border-t border-[var(--hairline)] pt-4">
        {hasDrivers ? (
          <div className="grid items-center gap-5 sm:grid-cols-12">
            {/* Left: Assigned driver pair */}
            <div className="space-y-3 sm:col-span-6">
              <div>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  Supir Utama
                </p>
                <p className="mt-0.5 text-[14px] font-medium text-[var(--ink)]">
                  {driverName ?? "Menunggu penugasan"}
                </p>
              </div>
              <div>
                <p className="text-[12px] text-[var(--ink-muted)]">
                  Supir Pengganti
                </p>
                <p className="mt-0.5 text-[14px] font-medium text-[var(--ink)]">
                  {coDriverName ?? "Menunggu penugasan"}
                </p>
              </div>
            </div>

            {/* Right: 3 vertical capacity bars */}
            <div className="grid grid-cols-3 gap-3 border-t border-[var(--hairline)] pt-4 text-center sm:col-span-6 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
              {verticalMetrics.map((m) => (
                <div
                  key={m.label}
                  title={m.title}
                  className="flex flex-col items-center"
                >
                  <span className="text-[12px] font-semibold text-[var(--ink)] tabular-nums">
                    {m.value}
                  </span>
                  <div className="my-2 flex h-14 w-2.5 items-end overflow-hidden rounded-full bg-[var(--hairline)]">
                    <div
                      className="w-full rounded-full bg-[var(--navy)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                      style={{ height: `${Math.max(12, m.pct)}%` }}
                    />
                  </div>
                  <span className="text-[11.5px] text-[var(--ink-secondary)]">
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 text-center">
            {verticalMetrics.map((m) => (
              <div
                key={m.label}
                title={m.title}
                className="flex flex-col items-center"
              >
                <span className="text-[13px] font-semibold text-[var(--ink)] tabular-nums">
                  {m.value}
                </span>
                <div className="my-2 flex h-14 w-2.5 items-end overflow-hidden rounded-full bg-[var(--hairline)]">
                  <div
                    className="w-full rounded-full bg-[var(--navy)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{ height: `${Math.max(12, m.pct)}%` }}
                  />
                </div>
                <span className="text-[12px] text-[var(--ink-secondary)]">
                  {m.label}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
