"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import type { ShipmentMessageRecord } from "@/types/coldchain";

interface FloatingChatButtonProps {
  href: string;
  label: string;
  initialUnreadCount: number;
  pollEndpoint: string;
  viewerRole: "client" | "driver";
}

function countUnread(
  messages: ShipmentMessageRecord[],
  viewerRole: "client" | "driver",
): number {
  return messages.filter((m) => {
    if (m.isRead || m.isDeleted) return false;
    if (viewerRole === "driver") {
      return m.senderRole === "client" || m.senderRole === "admin";
    }
    return (
      m.senderRole === "driver" ||
      m.senderRole === "co_driver" ||
      m.senderRole === "admin"
    );
  }).length;
}

export function FloatingChatButton({
  href,
  label,
  initialUnreadCount,
  pollEndpoint,
  viewerRole,
}: FloatingChatButtonProps) {
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);

  useEffect(() => {
    let active = true;

    async function syncUnreadOnly() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(pollEndpoint, { cache: "no-store" });
        if (!response.ok || !active) return;
        const body = (await response.json().catch(() => null)) as {
          messages?: ShipmentMessageRecord[];
          shipment?: { messages?: ShipmentMessageRecord[] };
          activeShipment?: { messages?: ShipmentMessageRecord[] } | null;
          latestCompletedShipment?: {
            messages?: ShipmentMessageRecord[];
          } | null;
        } | null;

        const msgs =
          body?.messages ??
          body?.shipment?.messages ??
          body?.activeShipment?.messages ??
          body?.latestCompletedShipment?.messages;

        if (active && Array.isArray(msgs)) {
          setUnreadCount(countUnread(msgs, viewerRole));
        }
      } catch {
        // Silent retry on next interval
      }
    }

    const timer = window.setInterval(() => {
      void syncUnreadOnly();
    }, 5000);

    const onVisibility = () => {
      if (document.visibilityState === "visible") void syncUnreadOnly();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pollEndpoint, viewerRole]);

  return (
    <Link
      href={href}
      className="fixed right-5 bottom-5 z-50 inline-flex h-12 items-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[13px] font-medium text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[var(--navy-surface)]"
    >
      <MessageSquare size={16} strokeWidth={1.6} />
      <span>{label}</span>
      {unreadCount > 0 && (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--accent)] px-1.5 text-[11px] font-semibold text-white tabular-nums">
          {unreadCount}
        </span>
      )}
    </Link>
  );
}
