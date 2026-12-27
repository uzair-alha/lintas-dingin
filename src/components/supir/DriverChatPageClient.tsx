"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { DriverWorkspaceData } from "@/types/coldchain";
import { FullScreenMessenger } from "@/components/FullScreenMessenger";

interface DriverChatPageClientProps {
  initialData: DriverWorkspaceData;
}

export function DriverChatPageClient({
  initialData,
}: DriverChatPageClientProps) {
  const shipment =
    initialData.activeShipment ?? initialData.latestCompletedShipment;

  if (!shipment) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-[var(--bg-stone)] px-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-[var(--hairline)] bg-white p-8">
          <h1 className="text-[18px] font-semibold text-[var(--ink)]">
            Belum ada ruang obrolan aktif
          </h1>
          <p className="mt-2 text-[14px] text-[var(--ink-secondary)]">
            Obrolan dengan klien terbuka otomatis setelah Anda mendapatkan
            penugasan pengiriman.
          </p>
          <Link
            href="/supir"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[13px] font-medium text-white hover:bg-[var(--navy-surface)]"
          >
            <ArrowLeft size={15} strokeWidth={1.6} />
            <span>Kembali ke tugas</span>
          </Link>
        </div>
      </div>
    );
  }

  const subtitleParts = [shipment.trackingCode];
  if (shipment.fleetUnit) subtitleParts.push(shipment.fleetUnit.code);
  if (initialData.teammate) {
    subtitleParts.push(`Rekan: ${initialData.teammate.name}`);
  }

  return (
    <FullScreenMessenger
      backHref="/supir"
      title={shipment.companyName}
      subtitle={subtitleParts.join(" · ")}
      statusLabel={
        shipment.status === "Selesai"
          ? "Selesai"
          : (shipment.stage ?? shipment.status)
      }
      messages={shipment.messages ?? []}
      selfRole="driver"
      selfDriverId={initialData.driver.id}
      endpoint={`/api/supir/shipments/${encodeURIComponent(shipment.id)}/messages`}
      placeholder="Tulis pesan koordinasi ke klien..."
    />
  );
}
