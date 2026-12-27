"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  RefreshCw,
  ExternalLink,
  AlertCircle,
  Inbox,
  Navigation,
  Truck,
  UserCheck,
  Package,
  Users,
} from "lucide-react";
import type {
  AdminDashboardData,
  AdminShipment,
  DriverRecord,
  FleetUnitRecord,
  TemperatureLogRecord,
} from "@/types/coldchain";
import { ShipmentsTab } from "@/components/admin/ShipmentsTab";
import { FleetTab } from "@/components/admin/FleetTab";
import { DriversTab } from "@/components/admin/DriversTab";
import { AdminAnalyticsPanel } from "@/components/admin/AdminAnalyticsPanel";

type AdminTabId = "shipments" | "fleet" | "drivers";

interface AdminDashboardClientProps {
  initialData: AdminDashboardData;
}

export function AdminDashboardClient({
  initialData,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [prevInitialData, setPrevInitialData] =
    useState<AdminDashboardData>(initialData);
  const [dashboardData, setDashboardData] =
    useState<AdminDashboardData>(initialData);
  const [activeTab, setActiveTab] = useState<AdminTabId>("shipments");
  const [refreshing, setRefreshing] = useState(false);
  const [globalError, setGlobalError] = useState("");

  if (prevInitialData !== initialData) {
    setPrevInitialData(initialData);
    setDashboardData(initialData);
  }

  async function refreshDashboard(silent = false) {
    if (!silent) {
      setRefreshing(true);
    }
    setGlobalError("");

    try {
      const response = await fetch("/api/admin/dashboard", {
        method: "GET",
        cache: "no-store",
      });

      if (response.status === 401) {
        router.refresh();
        return;
      }

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        if (!silent) {
          setGlobalError(
            body?.error || "Gagal memuat ulang data dashboard operasional.",
          );
        }
        return;
      }

      const fresh = (await response.json()) as AdminDashboardData;
      setDashboardData(fresh);
    } catch {
      if (!silent) {
        setGlobalError("Koneksi terputus saat memuat ulang data dashboard.");
      }
    } finally {
      if (!silent) {
        setRefreshing(false);
      }
    }
  }

  function handleUnauthorized() {
    router.refresh();
  }

  function handleShipmentUpdated(updatedShipment: AdminShipment) {
    setDashboardData((prev) => {
      const nextShipments = prev.shipments.map((item) =>
        item.id === updatedShipment.id ? updatedShipment : item,
      );

      const nextFleetUnits = prev.fleetUnits.map((unit) => {
        if (updatedShipment.fleetUnitId === unit.id) {
          if (updatedShipment.status === "Disetujui") {
            return {
              ...unit,
              status: "Bertugas" as const,
              activeShipmentCode: updatedShipment.trackingCode,
            };
          }
          if (
            updatedShipment.status === "Selesai" &&
            unit.status === "Bertugas"
          ) {
            return {
              ...unit,
              status: "Tersedia" as const,
              activeShipmentCode: null,
            };
          }
        }
        return unit;
      });

      const nextDrivers = prev.drivers.map((driver) => {
        if (updatedShipment.driverId === driver.id) {
          if (updatedShipment.status === "Disetujui") {
            return {
              ...driver,
              status: "Bertugas" as const,
              activeShipmentCode: updatedShipment.trackingCode,
            };
          }
          if (
            updatedShipment.status === "Selesai" &&
            driver.status === "Bertugas"
          ) {
            return {
              ...driver,
              status: "Tersedia" as const,
              activeShipmentCode: null,
            };
          }
        }
        return driver;
      });

      return {
        shipments: nextShipments,
        fleetUnits: nextFleetUnits,
        drivers: nextDrivers,
      };
    });

    void refreshDashboard(true);
  }

  function handleTemperatureLogged(
    shipmentId: string,
    log: TemperatureLogRecord,
  ) {
    setDashboardData((prev) => ({
      ...prev,
      shipments: prev.shipments.map((shipment) => {
        if (shipment.id !== shipmentId) {
          return shipment;
        }
        const merged = [...shipment.temperatureLogs, log].sort(
          (a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt),
        );
        return {
          ...shipment,
          temperatureLogs: merged,
        };
      }),
    }));
  }

  function handleFleetCreated(createdUnit: FleetUnitRecord) {
    setDashboardData((prev) => ({
      ...prev,
      fleetUnits: [...prev.fleetUnits, createdUnit].sort((a, b) =>
        a.code.localeCompare(b.code),
      ),
    }));
  }

  function handleFleetDeleted(fleetUnitId: string) {
    setDashboardData((prev) => ({
      ...prev,
      fleetUnits: prev.fleetUnits.filter((unit) => unit.id !== fleetUnitId),
    }));
  }

  function handleDriverCreated(createdDriver: DriverRecord) {
    setDashboardData((prev) => ({
      ...prev,
      drivers: [...prev.drivers, createdDriver].sort((a, b) =>
        a.code.localeCompare(b.code),
      ),
    }));
  }

  function handleDriverDeleted(driverId: string) {
    setDashboardData((prev) => ({
      ...prev,
      drivers: prev.drivers.filter((driver) => driver.id !== driverId),
    }));
  }

  function handleFleetUpdated(updatedUnit: FleetUnitRecord) {
    setDashboardData((prev) => ({
      ...prev,
      fleetUnits: prev.fleetUnits.map((unit) =>
        unit.id === updatedUnit.id
          ? {
              ...updatedUnit,
              activeShipmentCode:
                updatedUnit.activeShipmentCode ?? unit.activeShipmentCode,
            }
          : unit,
      ),
      shipments: prev.shipments.map((shipment) => {
        if (shipment.fleetUnit?.id !== updatedUnit.id) {
          return shipment;
        }
        return {
          ...shipment,
          fleetUnit: {
            ...shipment.fleetUnit,
            status: updatedUnit.status,
          },
        };
      }),
    }));
  }

  function handleDriverUpdated(updatedDriver: DriverRecord) {
    setDashboardData((prev) => ({
      ...prev,
      drivers: prev.drivers.map((driver) =>
        driver.id === updatedDriver.id
          ? {
              ...updatedDriver,
              activeShipmentCode:
                updatedDriver.activeShipmentCode ?? driver.activeShipmentCode,
            }
          : driver,
      ),
      shipments: prev.shipments.map((shipment) => {
        if (shipment.driver?.id !== updatedDriver.id) {
          return shipment;
        }
        return {
          ...shipment,
          driver: {
            ...shipment.driver,
            status: updatedDriver.status,
          },
        };
      }),
    }));
  }

  const pendingCount = dashboardData.shipments.filter(
    (s) => s.status === "Menunggu tinjauan",
  ).length;
  const activeShipmentCount = dashboardData.shipments.filter(
    (s) => s.status === "Disetujui",
  ).length;
  const availableFleetCount = dashboardData.fleetUnits.filter(
    (f) => f.status === "Tersedia",
  ).length;
  const availableDriverCount = dashboardData.drivers.filter(
    (d) => d.status === "Tersedia",
  ).length;

  const tabs: {
    id: AdminTabId;
    label: string;
    icon: typeof Package;
  }[] = [
    {
      id: "shipments",
      label: "Permintaan & Pengiriman",
      icon: Package,
    },
    {
      id: "fleet",
      label: "Armada & Perawatan",
      icon: Truck,
    },
    {
      id: "drivers",
      label: "Supir",
      icon: Users,
    },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-6 py-8 md:px-10 md:py-10">
      {/* Clean solid Maritime Navy Header Band (no blur glow) */}
      <div className="rounded-2xl bg-[var(--navy)] p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <h1 className="text-[28px] font-medium tracking-[-0.025em] text-white sm:text-[34px]">
              Operasional Lintas Dingin
            </h1>
            <p className="mt-1.5 text-[14px] text-slate-300">
              Peninjauan penawaran, penugasan armada dan supir, pencatatan suhu
              kabin, serta arsip laporan audit PDF.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void refreshDashboard(false)}
              disabled={refreshing}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 text-[13px] font-medium text-white transition-colors hover:bg-white/15 disabled:opacity-60"
            >
              <RefreshCw
                size={15}
                strokeWidth={1.5}
                className={refreshing ? "animate-spin" : ""}
              />
              <span>{refreshing ? "Memuat" : "Muat ulang"}</span>
            </button>

            <Link
              href="/pantau"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-[var(--navy)] transition-colors hover:bg-slate-100"
            >
              <span>Portal pantau</span>
              <ExternalLink size={15} strokeWidth={1.5} />
            </Link>
          </div>
        </div>
      </div>

      {globalError && (
        <div
          role="alert"
          className="mt-5 flex items-center gap-2.5 rounded-xl border border-[#dc2626]/20 bg-white px-4 py-3 text-[13px] text-[#b91c1c]"
        >
          <AlertCircle size={16} strokeWidth={1.5} className="shrink-0" />
          <span>{globalError}</span>
        </div>
      )}

      {/* Uniform 4-column KPI strip with consistent progress bars & no Live pill */}
      <div className="mt-6 grid divide-y divide-[var(--hairline)] overflow-hidden rounded-xl border border-[var(--hairline)] bg-white sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        <div className="p-5 transition-colors hover:bg-[var(--bg-stone)]/40 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-[var(--ink-muted)]">Permintaan baru</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0284c7]/10 text-[var(--accent)]">
              <Inbox size={15} strokeWidth={1.6} />
            </span>
          </div>
          <p className="mt-3 text-[34px] font-medium leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
            {pendingCount}
            <span className="text-[16px] font-normal text-[var(--ink-muted)]">
              {" "}
              / {dashboardData.shipments.length}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${
                  dashboardData.shipments.length > 0
                    ? Math.round(
                        (pendingCount / dashboardData.shipments.length) * 100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="p-5 transition-colors hover:bg-[var(--bg-stone)]/40 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-[var(--ink-muted)]">Pengiriman aktif</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--navy)]/8 text-[var(--navy)]">
              <Navigation size={15} strokeWidth={1.6} />
            </span>
          </div>
          <p className="mt-3 text-[34px] font-medium leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
            {activeShipmentCount}
            <span className="text-[16px] font-normal text-[var(--ink-muted)]">
              {" "}
              / {dashboardData.shipments.length}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
            <div
              className="h-full rounded-full bg-[var(--navy)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${
                  dashboardData.shipments.length > 0
                    ? Math.round(
                        (activeShipmentCount / dashboardData.shipments.length) *
                          100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="p-5 transition-colors hover:bg-[var(--bg-stone)]/40 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-[var(--ink-muted)]">Armada tersedia</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#16a34a]/10 text-[#15803d]">
              <Truck size={15} strokeWidth={1.6} />
            </span>
          </div>
          <p className="mt-3 text-[34px] font-medium leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
            {availableFleetCount}
            <span className="text-[16px] font-normal text-[var(--ink-muted)]">
              {" "}
              / {dashboardData.fleetUnits.length}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
            <div
              className="h-full rounded-full bg-[#16a34a] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${
                  dashboardData.fleetUnits.length > 0
                    ? Math.round(
                        (availableFleetCount / dashboardData.fleetUnits.length) *
                          100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>

        <div className="p-5 transition-colors hover:bg-[var(--bg-stone)]/40 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-[var(--ink-muted)]">Supir tersedia</p>
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#16a34a]/10 text-[#15803d]">
              <UserCheck size={15} strokeWidth={1.6} />
            </span>
          </div>
          <p className="mt-3 text-[34px] font-medium leading-none tracking-[-0.025em] text-[var(--ink)] tabular-nums">
            {availableDriverCount}
            <span className="text-[16px] font-normal text-[var(--ink-muted)]">
              {" "}
              / {dashboardData.drivers.length}
            </span>
          </p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-stone)]">
            <div
              className="h-full rounded-full bg-[#16a34a] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                width: `${
                  dashboardData.drivers.length > 0
                    ? Math.round(
                        (availableDriverCount / dashboardData.drivers.length) *
                          100,
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Live operational analytics */}
      <AdminAnalyticsPanel data={dashboardData} />

      {/* Editorial tab bar */}
      <div className="mt-8 border-b border-[var(--hairline)]">
        <div
          className="flex flex-wrap gap-7"
          role="tablist"
          aria-label="Navigasi modul admin"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-2 pb-4 text-[14px] transition-colors ${
                  active
                    ? "font-medium text-[var(--ink)]"
                    : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={active ? 1.8 : 1.5}
                  className={active ? "text-[var(--accent)]" : ""}
                />
                <span>{tab.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 bottom-[-1px] h-[2px] bg-[var(--navy)] transition-opacity ${
                    active ? "opacity-100" : "opacity-0"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab content */}
      <div className="mt-6">
        {activeTab === "shipments" && (
          <ShipmentsTab
            shipments={dashboardData.shipments}
            fleetUnits={dashboardData.fleetUnits}
            drivers={dashboardData.drivers}
            onShipmentUpdated={handleShipmentUpdated}
            onTemperatureLogged={handleTemperatureLogged}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "fleet" && (
          <FleetTab
            fleetUnits={dashboardData.fleetUnits}
            onFleetCreated={handleFleetCreated}
            onFleetUpdated={handleFleetUpdated}
            onFleetDeleted={handleFleetDeleted}
            onUnauthorized={handleUnauthorized}
          />
        )}

        {activeTab === "drivers" && (
          <DriversTab
            drivers={dashboardData.drivers}
            onDriverCreated={handleDriverCreated}
            onDriverUpdated={handleDriverUpdated}
            onDriverDeleted={handleDriverDeleted}
            onUnauthorized={handleUnauthorized}
          />
        )}
      </div>
    </div>
  );
}
