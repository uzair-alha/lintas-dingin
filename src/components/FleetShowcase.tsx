"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { FLEET_UNITS } from "@/data/coldchain";

export function FleetShowcase() {
  const [selectedCode, setSelectedCode] = useState(FLEET_UNITS[2].code);
  const selected =
    FLEET_UNITS.find((u) => u.code === selectedCode) ?? FLEET_UNITS[0];

  return (
    <div>
      {/* Panoramic architectural fleet photo */}
      <div className="relative aspect-[16/7] w-full overflow-hidden rounded-xl bg-[var(--bg-stone)]">
        <Image
          src="/images/fleet-showcase.jpg"
          alt="Barisan armada van dan truk boks berpendingin putih terparkir rapi di hub distribusi"
          fill
          sizes="(min-width: 1360px) 1280px, 100vw"
          className="object-cover object-center"
        />
      </div>

      {/* Interactive Split Selector + Detail Readout */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Left: selectable unit rows */}
        <div
          className="divide-y divide-[var(--hairline)] border-y border-[var(--hairline)] lg:col-span-7"
          role="tablist"
          aria-label="Pilih tipe armada"
        >
          {FLEET_UNITS.map((unit) => {
            const active = unit.code === selectedCode;
            return (
              <button
                key={unit.code}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCode(unit.code)}
                className={`group flex w-full items-center justify-between gap-4 px-4 py-5 text-left transition-colors ${
                  active
                    ? "bg-[var(--bg-stone)]"
                    : "bg-white hover:bg-[var(--bg-stone)]/60"
                }`}
              >
                <div className="flex items-baseline gap-4">
                  <span
                    className={`w-16 shrink-0 text-[13px] font-medium tabular-nums ${
                      active ? "text-[var(--accent)]" : "text-[var(--ink-muted)]"
                    }`}
                  >
                    {unit.code}
                  </span>
                  <div>
                    <p className="text-[17px] font-medium text-[var(--ink)]">
                      {unit.name}
                    </p>
                    <p className="mt-0.5 text-[13px] text-[var(--ink-muted)] tabular-nums">
                      {unit.capacity} · {unit.volume} · {unit.pallet}
                    </p>
                  </div>
                </div>

                <ArrowRight
                  size={16}
                  strokeWidth={1.5}
                  className={`shrink-0 transition-transform duration-300 ${
                    active
                      ? "translate-x-0 text-[var(--accent)]"
                      : "-translate-x-1 text-[var(--ink-muted)] opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Right: selected unit architectural specification panel */}
        <div className="flex flex-col justify-between rounded-xl bg-[var(--bg-stone)] p-7 sm:p-8 lg:col-span-5">
          <div>
            <p className="text-[13px] font-medium text-[var(--accent)] tabular-nums">
              Unit {selected.code}
            </p>
            <h3 className="mt-2 text-[26px] font-medium leading-[1.15] tracking-[-0.02em] text-[var(--ink)]">
              {selected.name}
            </h3>
            <p className="mt-3 text-[15px] leading-[1.6] text-[var(--ink-secondary)]">
              {selected.bestFor}.
            </p>

            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-[var(--hairline)] pt-7">
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Kapasitas muat
                </dt>
                <dd className="mt-1 text-[22px] font-medium text-[var(--ink)] tabular-nums">
                  {selected.capacity}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Volume kabin
                </dt>
                <dd className="mt-1 text-[22px] font-medium text-[var(--ink)] tabular-nums">
                  {selected.volume}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Kapasitas palet
                </dt>
                <dd className="mt-1 text-[17px] font-medium text-[var(--ink)] tabular-nums">
                  {selected.pallet}
                </dd>
              </div>
              <div>
                <dt className="text-[12px] text-[var(--ink-muted)]">
                  Rentang suhu
                </dt>
                <dd className="mt-1 whitespace-nowrap text-[17px] font-medium text-[var(--accent)] tabular-nums">
                  {selected.tempRange}
                </dd>
              </div>
            </dl>
          </div>

          <a
            href="#penawaran"
            className="mt-8 inline-flex items-center gap-2 text-[14px] font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            <span>Tanyakan ketersediaan unit ini</span>
            <ArrowRight size={15} strokeWidth={1.6} />
          </a>
        </div>
      </div>
    </div>
  );
}
