"use client";

import { useState, type FormEvent } from "react";
import { MessageSquare, Send, AlertCircle, Loader2 } from "lucide-react";
import type { ShipmentMessageRecord } from "@/types/coldchain";

interface ShipmentChatPanelProps {
  title?: string;
  subtitle?: string;
  messages: ShipmentMessageRecord[];
  selfRole: "client" | "driver" | "admin";
  endpoint?: string;
  readOnly?: boolean;
  placeholder?: string;
  onMessageSent?: (message: ShipmentMessageRecord) => void;
}

function formatTimeWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted.replace(".", ":")} WIB`;
}

function getRoleLabel(role: ShipmentMessageRecord["senderRole"]): string {
  switch (role) {
    case "client":
      return "Klien";
    case "driver":
      return "Supir Utama";
    case "co_driver":
      return "Supir Pengganti";
    case "admin":
      return "Dispatch";
  }
}

export function ShipmentChatPanel({
  title = "Obrolan koordinasi pengiriman",
  subtitle = "Pesan terenkripsi per pengiriman tanpa membuka nomor HP pribadi.",
  messages,
  selfRole,
  endpoint,
  readOnly = false,
  placeholder = "Tulis pesan koordinasi bongkar muat atau info lokasi...",
  onMessageSent,
}: ShipmentChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (readOnly || !endpoint) return;
    const text = draft.trim();
    if (!text) return;

    setSending(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const body = (await response.json().catch(() => null)) as {
        message?: ShipmentMessageRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.message) {
        setError(body?.error || "Gagal mengirim pesan.");
        return;
      }

      setDraft("");
      onMessageSent?.(body.message);
    } catch {
      setError("Koneksi terputus saat mengirim pesan.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--hairline)] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--hairline)] pb-4">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-stone)] text-[var(--accent)]">
            <MessageSquare size={15} strokeWidth={1.6} />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--ink)]">
              {title}
            </h2>
            <p className="mt-0.5 text-[12px] text-[var(--ink-muted)]">
              {subtitle}
            </p>
          </div>
        </div>
        <span className="shrink-0 text-[12px] text-[var(--ink-muted)] tabular-nums">
          {messages.length} pesan
        </span>
      </div>

      <div className="mt-4 max-h-[300px] space-y-3 overflow-y-auto pr-1">
        {messages.length > 0 ? (
          messages.map((msg) => {
            const isSelf =
              (selfRole === "client" && msg.senderRole === "client") ||
              (selfRole === "driver" &&
                (msg.senderRole === "driver" || msg.senderRole === "co_driver"));

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isSelf ? "items-end" : "items-start"}`}
              >
                <div className="mb-1 flex items-center gap-2 text-[11px] text-[var(--ink-muted)]">
                  <span className="font-medium text-[var(--ink-secondary)]">
                    {msg.senderName}
                  </span>
                  <span>{getRoleLabel(msg.senderRole)}</span>
                  <span className="tabular-nums">{formatTimeWib(msg.createdAt)}</span>
                </div>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[13px] leading-[1.55] ${
                    isSelf
                      ? "bg-[var(--navy)] text-white"
                      : "border border-[var(--hairline)] bg-[var(--bg-stone)] text-[var(--ink)]"
                  }`}
                >
                  {msg.isDeleted ? (
                    <span
                      className={`italic ${
                        isSelf ? "text-slate-300/85" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      Pesan ini telah dihapus
                    </span>
                  ) : (
                    msg.message
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <p className="py-4 text-center text-[13px] text-[var(--ink-muted)]">
            Belum ada pesan koordinasi pada pengiriman ini.
          </p>
        )}
      </div>

      {!readOnly && endpoint && (
        <form onSubmit={handleSubmit} className="mt-4 border-t border-[var(--hairline)] pt-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={sending}
              maxLength={800}
              placeholder={placeholder}
              className="h-11 flex-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-4 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || draft.trim().length === 0}
              aria-label="Kirim pesan"
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[var(--navy)] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-50"
            >
              {sending ? (
                <Loader2 size={15} strokeWidth={1.6} className="animate-spin" />
              ) : (
                <Send size={14} strokeWidth={1.6} />
              )}
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
          {error && (
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-[#b91c1c]">
              <AlertCircle size={13} strokeWidth={1.6} />
              <span>{error}</span>
            </p>
          )}
        </form>
      )}
    </section>
  );
}
