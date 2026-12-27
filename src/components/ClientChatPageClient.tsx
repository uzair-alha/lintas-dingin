"use client";

import type { PublicShipmentTracking } from "@/types/coldchain";
import { FullScreenMessenger } from "@/components/FullScreenMessenger";

interface ClientChatPageClientProps {
  shipment: PublicShipmentTracking;
}

export function ClientChatPageClient({ shipment }: ClientChatPageClientProps) {
  const assignments = shipment.assignments ?? [];
  const teamNames = assignments
    .flatMap((a) => [a.driver.name, a.coDriver.name])
    .join(", ");

  const subtitleParts = [shipment.trackingCode, shipment.routeCode];
  if (teamNames) {
    subtitleParts.push(`Tim: ${teamNames}`);
  }

  return (
    <FullScreenMessenger
      backHref={`/pantau/${encodeURIComponent(shipment.trackingCode)}`}
      title={`Tim pengantaran ${shipment.trackingCode}`}
      subtitle={subtitleParts.join(" · ")}
      statusLabel={
        shipment.status === "Selesai"
          ? "Selesai"
          : (shipment.stage ?? shipment.status)
      }
      messages={shipment.messages ?? []}
      selfRole="client"
      endpoint={`/api/shipments/${encodeURIComponent(shipment.trackingCode)}/messages`}
      placeholder="Sampaikan patokan pintu bongkar atau info kedatangan..."
    />
  );
}
