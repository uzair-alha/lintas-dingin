"use client";

import { useState } from "react";
import type { TempClass, TemperatureLogRecord } from "@/types/coldchain";

interface TemperatureTrendChartProps {
  tempClass: TempClass;
  logs: TemperatureLogRecord[];
}

const ICE_PARTICLES = [
  { left: "14%", size: 2.5, delay: "0s", duration: "8s" },
  { left: "31%", size: 2, delay: "2.1s", duration: "9.4s" },
  { left: "52%", size: 3, delay: "1.1s", duration: "8.2s" },
  { left: "73%", size: 2.5, delay: "3.2s", duration: "9.1s" },
  { left: "88%", size: 2, delay: "0.7s", duration: "8.6s" },
];

const DEW_DROPLETS = [
  { cx: 560, cy: 36, r: 4, delay: "0s" },
  { cx: 598, cy: 62, r: 2.5, delay: "1.4s" },
  { cx: 632, cy: 32, r: 4.8, delay: "2.3s" },
  { cx: 668, cy: 74, r: 3, delay: "0.9s" },
  { cx: 694, cy: 44, r: 3.5, delay: "1.9s" },
];

function formatTemp(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded * 10)
    ? rounded.toFixed(1)
    : rounded.toFixed(2);
  return rounded > 0 ? `+${text}°C` : `${text}°C`;
}

function formatShortTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return `${new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":")} WIB`;
}

function FrostGlyph({ className, size = 104 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <g stroke="currentColor" strokeWidth="1" strokeLinecap="round">
        <line x1="60" y1="8" x2="60" y2="112" />
        <line x1="15" y1="34" x2="105" y2="86" />
        <line x1="105" y1="34" x2="15" y2="86" />
        <polygon points="60,42 75.5,51 75.5,69 60,78 44.5,69 44.5,51" />
        <path d="M53 20L60 28L67 20" />
        <path d="M53 100L60 92L67 100" />
        <path d="M22 46L32 44L29 34" />
        <path d="M98 74L88 76L91 86" />
      </g>
    </svg>
  );
}

export function TemperatureTrendChart({
  tempClass,
  logs,
}: TemperatureTrendChartProps) {
  const [activeIdx, setActiveIdx] = useState<number>(Math.max(0, logs.length - 1));
  const clampedIdx = logs.length > 0 ? Math.min(activeIdx, logs.length - 1) : 0;
  const activeLog = logs[clampedIdx] ?? null;

  const isFrozen = tempClass === "Frozen";
  const isChilled = tempClass === "Chilled";
  const isDual = tempClass === "Multi-Temp";

  const primaryTemps = logs.map((l) => l.temperatureC);
  const secondaryTemps = logs
    .map((l) => l.secondaryTempC)
    .filter((v): v is number => v !== null);
  const hasSecondary = secondaryTemps.length > 0;

  const minTemp = primaryTemps.length > 0 ? Math.min(...primaryTemps) : null;
  const maxTemp = primaryTemps.length > 0 ? Math.max(...primaryTemps) : null;
  const avgTemp =
    primaryTemps.length > 0
      ? primaryTemps.reduce((sum, v) => sum + v, 0) / primaryTemps.length
      : null;

  // Target band for visual reference
  const safeBand = isChilled
    ? { min: 2, max: 4, label: "Target +2°C s.d. +4°C" }
    : { min: -22, max: -18, label: "Target -22°C s.d. -18°C" };

  // Compute chart domain smoothly around observed points + safe band
  const allPlotted = [
    ...primaryTemps,
    ...secondaryTemps,
    safeBand.min,
    safeBand.max,
  ];
  const rawMin = allPlotted.length > 0 ? Math.min(...allPlotted) : -24;
  const rawMax = allPlotted.length > 0 ? Math.max(...allPlotted) : 8;
  const pad = Math.max(2, (rawMax - rawMin) * 0.2);
  const domainMin = Math.floor(rawMin - pad);
  const domainMax = Math.ceil(rawMax + pad);
  const domainSpan = Math.max(1, domainMax - domainMin);

  const W = 720;
  const H = 200;
  const padX = 64;
  const padRight = 32;
  const padTop = 20;
  const padBottom = 34;
  const plotW = W - padX - padRight;
  const plotH = H - padTop - padBottom;

  function xFor(idx: number): number {
    if (logs.length <= 1) return padX + plotW / 2;
    return padX + (idx / (logs.length - 1)) * plotW;
  }

  function yFor(temp: number): number {
    const ratio = (temp - domainMin) / domainSpan;
    return padTop + (1 - ratio) * plotH;
  }

  const primaryPoints = logs.map((l, idx) => ({
    x: xFor(idx),
    y: yFor(l.temperatureC),
    log: l,
    idx,
  }));

  const primaryPolyline = primaryPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const secondaryPoints = logs
    .map((l, idx) =>
      l.secondaryTempC !== null
        ? { x: xFor(idx), y: yFor(l.secondaryTempC), val: l.secondaryTempC }
        : null,
    )
    .filter((p): p is { x: number; y: number; val: number } => p !== null);
  const secondaryPolyline = secondaryPoints.map((p) => `${p.x},${p.y}`).join(" ");

  const bandTop = yFor(safeBand.max);
  const bandBottom = yFor(safeBand.min);
  const bandHeight = Math.max(6, bandBottom - bandTop);

  const yTicks = [domainMax, Math.round((domainMax + domainMin) / 2), domainMin];

  return (
    <div
      className={`relative overflow-hidden rounded-xl border text-white transition-all duration-500 ${
        isFrozen
          ? "border-[#bae6fd]/25 bg-[#0a2239] shadow-[inset_0_0_48px_rgba(186,230,253,0.1)]"
          : isChilled
            ? "border-[#38bdf8]/25 bg-[#0c2742] shadow-[inset_0_0_40px_rgba(56,189,248,0.08)]"
            : "border-[#7dd3fc]/25 bg-[#0b243d] shadow-[inset_0_0_44px_rgba(125,211,252,0.09)]"
      }`}
    >
      {/* Temperature-reactive background atmosphere */}
      {isFrozen && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at 90% 15%, rgba(224,242,254,0.14) 0%, transparent 62%)",
            }}
          />
          <FrostGlyph
            size={128}
            className="absolute -right-6 -top-6 text-[#e0f2fe]/15"
          />
          {ICE_PARTICLES.map((p, i) => (
            <span
              key={i}
              className="animate-ice-fall absolute top-0 rounded-full bg-[#e0f2fe]"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDelay: p.delay,
                animationDuration: p.duration,
              }}
            />
          ))}
        </div>
      )}

      {isChilled && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="animate-mist-drift absolute -right-12 -top-12 h-52 w-72 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(56,189,248,0.16) 0%, transparent 72%)",
            }}
          />
          <svg
            className="absolute inset-0 h-full w-full"
            viewBox="0 0 720 320"
            preserveAspectRatio="xMaxYMin slice"
          >
            {DEW_DROPLETS.map((d, i) => (
              <circle
                key={i}
                cx={d.cx}
                cy={d.cy}
                r={d.r}
                fill="rgba(186,230,253,0.16)"
                stroke="rgba(224,242,254,0.3)"
                strokeWidth="0.75"
                className="animate-dew-shimmer"
                style={{ animationDelay: d.delay }}
              />
            ))}
          </svg>
        </div>
      )}

      {isDual && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-y-0 left-0 w-1/2"
            style={{
              background:
                "linear-gradient(135deg, rgba(224,242,254,0.08) 0%, transparent 70%)",
            }}
          />
          <div
            className="absolute inset-y-0 right-0 w-1/2"
            style={{
              background:
                "linear-gradient(225deg, rgba(56,189,248,0.12) 0%, transparent 70%)",
            }}
          />
          <div className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-gradient-to-b from-transparent via-white/18 to-transparent" />
          <FrostGlyph
            size={96}
            className="absolute -left-5 top-8 text-[#e0f2fe]/14"
          />
        </div>
      )}

      {/* Foreground telemetry content */}
      <div className="relative z-10 p-5 sm:p-6">
        {/* Top KPI strip */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
              Jumlah checkpoint
            </p>
            <p className="mt-1 text-[22px] font-medium tabular-nums">
              {logs.length} titik
            </p>
          </div>
          <div>
            <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
              Suhu minimum
            </p>
            <p
              className={`mt-1 text-[22px] font-medium tabular-nums ${
                isFrozen ? "text-[#e0f2fe]" : "text-[var(--accent-ice)]"
              }`}
            >
              {minTemp !== null ? formatTemp(minTemp) : "-"}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
              Suhu maksimum
            </p>
            <p
              className={`mt-1 text-[22px] font-medium tabular-nums ${
                isFrozen ? "text-[#bae6fd]" : "text-[var(--accent-ice)]"
              }`}
            >
              {maxTemp !== null ? formatTemp(maxTemp) : "-"}
            </p>
          </div>
          <div>
            <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
              Rata-rata kabin
            </p>
            <p className="mt-1 text-[22px] font-medium tabular-nums">
              {avgTemp !== null ? formatTemp(avgTemp) : "-"}
            </p>
          </div>
        </div>

        {/* Live SVG temperature trend curve */}
        {logs.length > 0 && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <span className="text-[var(--ink-on-dark-muted)]">
                Kurva suhu antar titik kontrol · {safeBand.label}
              </span>
              {activeLog && (
                <span className="font-medium text-white tabular-nums">
                  {activeLog.checkpointLabel} ({formatShortTime(activeLog.recordedAt)}):{" "}
                  <span className="text-[var(--accent-ice)]">
                    {formatTemp(activeLog.temperatureC)}
                  </span>
                  {activeLog.secondaryTempC !== null && (
                    <span className="ml-2 text-[#bae6fd]">
                      Zona 2: {formatTemp(activeLog.secondaryTempC)}
                    </span>
                  )}
                </span>
              )}
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="h-[170px] w-full min-w-[460px]"
                role="img"
                aria-label="Grafik riwayat suhu kabin per checkpoint"
              >
                {/* Safe temperature target band */}
                <rect
                  x={padX}
                  y={bandTop}
                  width={plotW}
                  height={bandHeight}
                  fill="rgba(56, 189, 248, 0.1)"
                  rx="2"
                />

                {/* Horizontal grid hairlines & Y labels */}
                {yTicks.map((tick) => {
                  const y = yFor(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={W - padRight}
                        y2={y}
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="1"
                      />
                      <text
                        x={padX - 10}
                        y={y + 4}
                        textAnchor="end"
                        fill="#9eb3c8"
                        fontSize="11"
                      >
                        {tick > 0 ? `+${tick}°` : `${tick}°`}
                      </text>
                    </g>
                  );
                })}

                {/* Secondary zone line for Multi-Temp */}
                {hasSecondary && secondaryPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    points={secondaryPolyline}
                  />
                )}

                {/* Primary temperature curve */}
                {primaryPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke={isFrozen ? "#e0f2fe" : "#38bdf8"}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={primaryPolyline}
                  />
                )}

                {/* Interactive checkpoint nodes */}
                {primaryPoints.map((pt) => {
                  const isSelected = pt.idx === clampedIdx;
                  return (
                    <g
                      key={pt.log.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setActiveIdx(pt.idx)}
                      onClick={() => setActiveIdx(pt.idx)}
                    >
                      {isSelected && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="10"
                          fill="rgba(56, 189, 248, 0.22)"
                        />
                      )}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isSelected ? "5" : "3.5"}
                        fill={isSelected ? "#ffffff" : "#38bdf8"}
                        stroke="#0a2239"
                        strokeWidth="1.5"
                      />
                      <text
                        x={pt.x}
                        y={H - 4}
                        textAnchor="middle"
                        fill={isSelected ? "#ffffff" : "#9eb3c8"}
                        fontSize="10.5"
                      >
                        {pt.log.checkpointLabel.length > 14
                          ? `${pt.log.checkpointLabel.slice(0, 13)}…`
                          : pt.log.checkpointLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
