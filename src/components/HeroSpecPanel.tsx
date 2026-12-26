"use client";

import { useState } from "react";
import { TEMP_PROFILES, type TempClassId } from "@/data/coldchain";

const ICE_PARTICLES = [
  { left: "12%", size: 3, delay: "0s", duration: "7.5s" },
  { left: "24%", size: 2, delay: "1.8s", duration: "9.2s" },
  { left: "38%", size: 3.5, delay: "3.1s", duration: "8.4s" },
  { left: "54%", size: 2.5, delay: "0.9s", duration: "10.1s" },
  { left: "68%", size: 3, delay: "2.6s", duration: "7.8s" },
  { left: "81%", size: 2, delay: "4.2s", duration: "8.9s" },
  { left: "90%", size: 3, delay: "1.2s", duration: "9.5s" },
];

const DEW_DROPLETS = [
  { cx: 640, cy: 52, r: 4.5, delay: "0s" },
  { cx: 672, cy: 84, r: 2.8, delay: "1.2s" },
  { cx: 706, cy: 46, r: 5.5, delay: "2.1s" },
  { cx: 742, cy: 96, r: 3.2, delay: "0.7s" },
  { cx: 618, cy: 112, r: 2.5, delay: "2.9s" },
  { cx: 768, cy: 62, r: 4, delay: "1.6s" },
  { cx: 690, cy: 128, r: 3.5, delay: "3.4s" },
  { cx: 580, cy: 68, r: 2.2, delay: "1.9s" },
];

function FrostCrystal({
  className,
  size = 110,
}: {
  className?: string;
  size?: number;
}) {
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
        {/* 6-fold geometric frost crystal */}
        <line x1="60" y1="8" x2="60" y2="112" />
        <line x1="15" y1="34" x2="105" y2="86" />
        <line x1="105" y1="34" x2="15" y2="86" />
        {/* Inner hexagon */}
        <polygon points="60,42 75.5,51 75.5,69 60,78 44.5,69 44.5,51" />
        {/* Branch tips */}
        <path d="M53 20L60 28L67 20" />
        <path d="M53 100L60 92L67 100" />
        <path d="M22 46L32 44L29 34" />
        <path d="M98 74L88 76L91 86" />
        <path d="M91 34L88 44L98 46" />
        <path d="M29 86L32 76L22 74" />
      </g>
    </svg>
  );
}

export function HeroSpecPanel() {
  const [activeId, setActiveId] = useState<TempClassId>("frozen");
  const active =
    TEMP_PROFILES.find((item) => item.id === activeId) ?? TEMP_PROFILES[0];

  const isChilled = activeId === "chilled";
  const isFrozen = activeId === "frozen";
  const isDual = activeId === "dual";

  const panelFrameStyle = isFrozen
    ? "border-[#bae6fd]/30 bg-[#0d243b] shadow-[inset_0_0_52px_rgba(186,230,253,0.12)]"
    : isChilled
      ? "border-[#38bdf8]/25 bg-[#0f2b46] shadow-[inset_0_0_44px_rgba(56,189,248,0.09)]"
      : "border-[#7dd3fc]/28 bg-[#0e263f] shadow-[inset_0_0_44px_rgba(125,211,252,0.09)]";

  return (
    <div
      className={`relative overflow-hidden rounded-xl border transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${panelFrameStyle}`}
    >
      {/* Atmosphere Layer 1: Chilled (Cool vapor mist + glass condensation droplets) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isChilled ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="animate-mist-drift absolute -right-16 -top-16 h-64 w-80 rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(56, 189, 248, 0.16) 0%, rgba(14, 165, 233, 0.04) 55%, transparent 75%)",
          }}
        />
        <div
          className="animate-mist-drift absolute -bottom-20 left-1/4 h-52 w-96 rounded-full"
          style={{
            animationDelay: "-3.5s",
            background:
              "radial-gradient(circle, rgba(125, 211, 252, 0.11) 0%, transparent 70%)",
          }}
        />
        <svg
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 800 440"
          preserveAspectRatio="xMaxYMin slice"
        >
          {DEW_DROPLETS.map((drop, idx) => (
            <g
              key={idx}
              className="animate-dew-shimmer"
              style={{ animationDelay: drop.delay }}
            >
              <circle
                cx={drop.cx}
                cy={drop.cy}
                r={drop.r}
                fill="rgba(186, 230, 253, 0.18)"
                stroke="rgba(224, 242, 254, 0.32)"
                strokeWidth="0.75"
              />
              <circle
                cx={drop.cx - drop.r * 0.32}
                cy={drop.cy - drop.r * 0.32}
                r={Math.max(0.8, drop.r * 0.25)}
                fill="rgba(255, 255, 255, 0.65)"
              />
            </g>
          ))}
        </svg>
      </div>

      {/* Atmosphere Layer 2: Frozen (Frost crystals + icy rim + slow falling ice motes) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isFrozen ? "opacity-100" : "opacity-0"
        }`}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 88% 14%, rgba(224, 242, 254, 0.16) 0%, rgba(186, 230, 253, 0.04) 45%, transparent 72%)",
          }}
        />
        <FrostCrystal
          size={150}
          className="absolute -right-8 -top-6 text-[#e0f2fe]/18"
        />
        <FrostCrystal
          size={88}
          className="absolute right-24 top-16 text-[#bae6fd]/12"
        />
        <FrostCrystal
          size={116}
          className="absolute -bottom-10 -left-8 text-[#bae6fd]/12"
        />
        {ICE_PARTICLES.map((p, idx) => (
          <span
            key={idx}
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

      {/* Atmosphere Layer 3: Multi-Temp (Physical Dual-Zone Thermal Partition Split) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
          isDual ? "opacity-100" : "opacity-0"
        }`}
      >
        {/* Left half: Frozen zone tint + frost */}
        <div
          className="absolute inset-y-0 left-0 w-1/2"
          style={{
            background:
              "linear-gradient(135deg, rgba(224, 242, 254, 0.1) 0%, rgba(186, 230, 253, 0.02) 70%, transparent 100%)",
          }}
        />
        <FrostCrystal
          size={112}
          className="absolute -left-6 top-16 text-[#e0f2fe]/15"
        />

        {/* Thermal partition center seam */}
        <div className="absolute inset-y-0 left-1/2 w-[1px] -translate-x-1/2 bg-gradient-to-b from-transparent via-white/20 to-transparent" />

        {/* Right half: Chilled zone mist + droplets */}
        <div
          className="absolute inset-y-0 right-0 w-1/2"
          style={{
            background:
              "linear-gradient(225deg, rgba(56, 189, 248, 0.13) 0%, rgba(14, 165, 233, 0.02) 70%, transparent 100%)",
          }}
        />
        <svg
          className="absolute inset-y-0 right-0 h-full w-1/2"
          viewBox="400 0 400 440"
          preserveAspectRatio="xMaxYMin slice"
        >
          {DEW_DROPLETS.slice(0, 5).map((drop, idx) => (
            <circle
              key={idx}
              cx={drop.cx}
              cy={drop.cy + 16}
              r={drop.r}
              fill="rgba(125, 211, 252, 0.15)"
              stroke="rgba(186, 230, 253, 0.28)"
              strokeWidth="0.75"
              className="animate-dew-shimmer"
              style={{ animationDelay: drop.delay }}
            />
          ))}
        </svg>
      </div>

      {/* Foreground interactive content */}
      <div className="relative z-10">
        {/* Selector tabs */}
        <div
          className="flex flex-wrap items-center justify-between border-b border-[var(--hairline-dark)]"
          role="tablist"
          aria-label="Pilih kelas suhu"
        >
          <div className="flex flex-wrap">
            {TEMP_PROFILES.map((profile) => {
              const isSelected = profile.id === activeId;
              return (
                <button
                  key={profile.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveId(profile.id)}
                  className={`relative px-6 py-4 text-[14px] font-medium transition-colors ${
                    isSelected
                      ? "text-white"
                      : "text-[var(--ink-on-dark-muted)] hover:text-white"
                  }`}
                >
                  <span>{profile.label}</span>
                  <span className="ml-2 hidden text-[12px] font-normal text-[var(--ink-on-dark-muted)] sm:inline tabular-nums">
                    {profile.target}
                  </span>
                  <span
                    className={`absolute inset-x-0 bottom-0 h-[2px] transition-all duration-300 ${
                      isSelected
                        ? isFrozen
                          ? "bg-[#e0f2fe] opacity-100"
                          : "bg-[var(--accent-ice)] opacity-100"
                        : "opacity-0"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <span className="hidden pr-6 text-[12px] text-[var(--ink-on-dark-muted)] sm:inline">
            {isFrozen
              ? "Mode beku dalam"
              : isChilled
                ? "Mode dingin segar"
                : "Sekat 2 zona aktif"}
          </span>
        </div>

        {/* Main readout */}
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="text-[13px] text-[var(--ink-on-dark-muted)]">
                Target suhu kabin
              </p>
              <p
                className={`mt-2 text-[44px] font-medium leading-none tracking-[-0.03em] transition-colors duration-500 sm:text-[56px] tabular-nums ${
                  isFrozen ? "text-[#e0f2fe]" : "text-white"
                }`}
              >
                {active.target}
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[13px] text-[var(--ink-on-dark-muted)]">
                Rentang terjaga
              </p>
              <p
                className={`mt-1.5 text-[18px] font-medium transition-colors duration-500 tabular-nums ${
                  isFrozen ? "text-[#bae6fd]" : "text-[var(--accent-ice)]"
                }`}
              >
                {active.range}
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-on-dark-muted)] tabular-nums">
                {active.corridorSample}
              </p>
            </div>
          </div>

          {/* Calibrated linear scale (-25°C to +15°C) */}
          <div className="mt-9">
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-white/10">
              {active.bars.map((bar, i) => (
                <div
                  key={`${active.id}-${i}`}
                  className={`absolute top-0 h-2 rounded-full transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isFrozen || (isDual && i === 0)
                      ? "bg-[#e0f2fe]"
                      : "bg-[var(--accent-ice)]"
                  }`}
                  style={{
                    left: `${bar.leftPct}%`,
                    width: `${bar.widthPct}%`,
                  }}
                />
              ))}
            </div>
            <div className="mt-3 flex justify-between text-[12px] text-[var(--ink-on-dark-muted)] tabular-nums">
              <span>-25°C</span>
              <span>-15°C</span>
              <span>-5°C</span>
              <span>+5°C</span>
              <span>+15°C</span>
            </div>
          </div>

          {/* Spec summary */}
          <div className="mt-9 grid gap-6 border-t border-[var(--hairline-dark)] pt-7 sm:grid-cols-3">
            <div>
              <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
                Armada
              </p>
              <p className="mt-1.5 text-[15px] font-medium text-white">
                {active.fleet}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
                Pra-pendinginan
              </p>
              <p className="mt-1.5 text-[15px] font-medium text-white">
                {active.preCool}
              </p>
            </div>
            <div>
              <p className="text-[12px] text-[var(--ink-on-dark-muted)]">
                Toleransi SLA
              </p>
              <p className="mt-1.5 text-[15px] font-medium text-white">
                {active.sla}
              </p>
            </div>
          </div>

          {/* Route checkpoints */}
          <div className="mt-8 border-t border-[var(--hairline-dark)] pt-7">
            <p className="mb-5 text-[13px] text-[var(--ink-on-dark-muted)]">
              Contoh pencatatan suhu selama transit
            </p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
              {active.checkpoints.map((cp, idx) => (
                <div
                  key={cp.label}
                  className={`border-l-2 pl-4 ${
                    idx === active.checkpoints.length - 1
                      ? "border-[#4ade80]"
                      : "border-white/20"
                  }`}
                >
                  <p className="text-[12px] text-[var(--ink-on-dark-muted)] tabular-nums">
                    {cp.time} WIB
                  </p>
                  <p className="mt-1 whitespace-nowrap text-[15px] font-medium text-white tabular-nums">
                    {cp.temp}
                  </p>
                  <p className="mt-0.5 truncate text-[13px] text-[var(--ink-on-dark-muted)]">
                    {cp.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
