import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { getDriverSession } from "@/lib/auth/driver-session";
import {
  getDriverWorkspace,
  markDriverMessagesRead,
} from "@/lib/supabase/server";
import { DriverLoginCard } from "@/components/supir/DriverLoginCard";
import { DriverChatPageClient } from "@/components/supir/DriverChatPageClient";

export const metadata: Metadata = {
  title: "Obrolan Pengiriman | Aplikasi Supir Lintas Dingin",
  description:
    "Ruang koordinasi pesan antara tim supir dan klien untuk pengiriman Lintas Dingin.",
};

async function DriverChatGate() {
  await connection();
  const session = await getDriverSession();
  if (!session) {
    return <DriverLoginCard />;
  }

  let workspace = null;
  try {
    workspace = await getDriverWorkspace(session.driverId);
    const targetShipment =
      workspace.activeShipment ?? workspace.latestCompletedShipment;
    if (targetShipment) {
      await markDriverMessagesRead(session.driverId, targetShipment.id);
    }
  } catch {
    workspace = null;
  }

  if (!workspace) {
    return <DriverLoginCard />;
  }

  return <DriverChatPageClient initialData={workspace} />;
}

export default function DriverChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex h-dvh flex-col bg-[var(--bg-stone)]">
          <div className="h-16 bg-[var(--navy)]" />
          <div className="flex-1" />
          <div className="h-16 border-t border-[var(--hairline)] bg-white" />
        </div>
      }
    >
      <DriverChatGate />
    </Suspense>
  );
}
