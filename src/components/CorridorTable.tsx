"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { CORRIDOR_ROUTES, type CorridorRegion } from "@/data/coldchain";

const REGIONS: CorridorRegion[] = ["Semua", "Jawa", "Sumatera", "Bali"];

export function CorridorTable() {
  const [region, setRegion] = useState<CorridorRegion>("Semua");

  const visibleRoutes =
    region === "Semua"
      ? CORRIDOR_ROUTES
      : CORRIDOR_ROUTES.filter((r) => r.region === region);

  return (
    <div>
      {/* Minimal underline tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--hairline)]">
        <div
          className="flex gap-7"
          role="tablist"
          aria-label="Filter wilayah koridor"
        >
          {REGIONS.map((item) => {
            const active = region === item;
            return (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setRegion(item)}
                className={`relative pb-4 text-[14px] transition-colors ${
                  active
                    ? "font-medium text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {item}
                <span
                  className={`absolute inset-x-0 bottom-[-1px] h-[2px] bg-[var(--ink)] transition-opacity duration-300 ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        <p className="pb-4 text-[13px] text-[var(--ink-muted)] tabular-nums">
          {visibleRoutes.length} koridor aktif
        </p>
      </div>

      {/* Open editorial ledger */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[var(--hairline)] text-[12px] font-medium text-[var(--ink-muted)]">
              <th className="py-4 pr-6 font-medium">Kode</th>
              <th className="px-4 py-4 font-medium">Asal & tujuan</th>
              <th className="px-4 py-4 font-medium">Estimasi transit</th>
              <th className="px-4 py-4 font-medium">Jadwal muat</th>
              <th className="px-4 py-4 font-medium">Kelas suhu</th>
              <th className="py-4 pl-4 text-right font-medium">Frekuensi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {visibleRoutes.map((route) => (
              <tr
                key={route.code}
                className="transition-colors duration-200 hover:bg-white"
              >
                <td className="whitespace-nowrap py-5 pr-6 text-[13px] font-medium text-[var(--accent)] tabular-nums">
                  {route.code}
                </td>
                <td className="whitespace-nowrap px-4 py-5 text-[15px] font-medium text-[var(--ink)]">
                  <span className="inline-flex items-center gap-2.5">
                    <span>{route.origin}</span>
                    <ArrowRight
                      size={14}
                      strokeWidth={1.5}
                      className="text-[var(--ink-muted)]"
                    />
                    <span>{route.destination}</span>
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-5 text-[14px] text-[var(--ink-secondary)] tabular-nums">
                  {route.transit}
                </td>
                <td className="whitespace-nowrap px-4 py-5 text-[14px] text-[var(--ink-secondary)]">
                  {route.schedule}
                </td>
                <td className="px-4 py-5 text-[13px] text-[var(--ink-secondary)]">
                  {route.classes.join(" · ")}
                </td>
                <td className="whitespace-nowrap py-5 pl-4 text-right">
                  <span className="inline-flex items-center gap-2 text-[13px] text-[var(--ink)]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        route.mode === "Harian"
                          ? "bg-[var(--positive)]"
                          : "bg-[var(--ink-muted)]"
                      }`}
                      aria-hidden="true"
                    />
                    {route.mode}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
