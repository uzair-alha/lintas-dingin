"use client";

import type { PublicFleetSummary } from "@/types/coldchain";

interface FleetCapacityGaugeProps {
  fleet: PublicFleetSummary;
}

const MAX_CAPACITY_KG = 8000;
const MAX_VOLUME_M3 = 32;
const MAX_PALLETS = 14;

export function FleetCapacityGauge({ fleet }: FleetCapacityGaugeProps) {
  const weightPct = Math.min(100, Math.round((fleet.capacityKg / MAX_CAPACITY_KG) * 100));
  const volumePct = Math.min(100, Math.round((fleet.volumeM3 / MAX_VOLUME_M3) * 100));
  const palletPct = Math.min(100, Math.round((fleet.palletCapacity / MAX_PALLETS) * 100));

  const metrics = [
    {
      label: "Kapasitas berat",
      value: `${new Intl.NumberFormat("id-ID").format(fleet.capacityKg)} kg`,
      pct: weightPct,
    },
    {
      label: "Volume kabin",
      value: `${fleet.volumeM3} m³`,
      pct: volumePct,
    },
    {
      label: "Kapasitas palet",
      value: `${fleet.palletCapacity} palet`,
      pct: palletPct,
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

      <div className="mt-5 space-y-3.5 border-t border-[var(--hairline)] pt-4">
        {metrics.map((m) => (
          <div key={m.label}>
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[var(--ink-secondary)]">{m.label}</span>
              <span className="font-medium text-[var(--ink)] tabular-nums">
                {m.value}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--hairline)]">
              <div
                className="h-1.5 rounded-full bg-[var(--navy)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${Math.max(10, m.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
