import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import {
  getPublicShipmentTracking,
  markClientMessagesRead,
} from "@/lib/supabase/server";
import { ClientChatPageClient } from "@/components/ClientChatPageClient";

export const metadata: Metadata = {
  title: "Obrolan Pengiriman | Portal Pantau Lintas Dingin",
  description:
    "Ruang koordinasi pesan langsung antara klien dan tim supir Lintas Dingin.",
};

async function ClientChatGate({
  paramsPromise,
}: {
  paramsPromise: Promise<{ kode: string }>;
}) {
  await connection();
  const { kode } = await paramsPromise;
  const normalizedCode = kode.trim().toUpperCase();
  const authorized = await isClientAuthorizedForTrackingCode(normalizedCode);

  if (!authorized) {
    redirect(`/pantau/${encodeURIComponent(normalizedCode)}`);
  }

  let shipment = null;
  try {
    await markClientMessagesRead(normalizedCode);
    shipment = await getPublicShipmentTracking(normalizedCode);
  } catch {
    shipment = null;
  }

  if (!shipment) {
    redirect(`/pantau/${encodeURIComponent(normalizedCode)}`);
  }

  return <ClientChatPageClient shipment={shipment} />;
}

export default function ClientChatPage(context: {
  params: Promise<{ kode: string }>;
}) {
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
      <ClientChatGate paramsPromise={context.params} />
    </Suspense>
  );
}
