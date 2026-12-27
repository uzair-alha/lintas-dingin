"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  AlertCircle,
  Loader2,
  Pencil,
  Trash2,
  Check,
  X,
  Copy,
  ChevronDown,
  Circle,
  CircleCheck,
  Ban,
} from "lucide-react";
import type { ShipmentMessageRecord } from "@/types/coldchain";

interface FullScreenMessengerProps {
  backHref: string;
  title: string;
  subtitle: string;
  statusLabel: string;
  messages: ShipmentMessageRecord[];
  selfRole: "client" | "driver";
  selfDriverId?: string;
  endpoint: string;
  placeholder: string;
}

function getDateKeyWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatDateLabelWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const msgKey = getDateKeyWib(iso);
  const todayKey = getDateKeyWib(new Date().toISOString());
  if (msgKey === todayKey) return "Hari ini";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatClockWib(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(date)
    .replace(".", ":");
}

function getRoleShort(role: ShipmentMessageRecord["senderRole"]): string {
  switch (role) {
    case "client":
      return "Klien";
    case "driver":
      return "Supir Utama";
    case "co_driver":
      return "Pengganti";
    case "admin":
      return "Dispatch";
  }
}

export function FullScreenMessenger({
  backHref,
  title,
  subtitle,
  statusLabel,
  messages: initialMessages,
  selfRole,
  selfDriverId,
  endpoint,
  placeholder,
}: FullScreenMessengerProps) {
  const [messages, setMessages] =
    useState<ShipmentMessageRecord[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  // Context menu state (WhatsApp-style long-press / right-click / chevron)
  const [menuMessage, setMenuMessage] = useState<ShipmentMessageRecord | null>(
    null,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteMsg, setConfirmDeleteMsg] =
    useState<ShipmentMessageRecord | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  // Live background sync (polls every 3s when tab is visible)
  useEffect(() => {
    let active = true;

    async function syncMessages() {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(endpoint, {
          method: "GET",
          cache: "no-store",
        });
        if (!response.ok || !active) return;
        const body = (await response.json().catch(() => null)) as {
          messages?: ShipmentMessageRecord[];
        } | null;
        if (active && Array.isArray(body?.messages)) {
          setMessages(body.messages);
        }
      } catch {
        // Silent retry on next interval
      }
    }

    const timer = window.setInterval(() => {
      void syncMessages();
    }, 3000);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncMessages();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [endpoint]);

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuMessage(null);
        setConfirmDeleteMsg(null);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  function showToast(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 1800);
  }

  function canModifyMessage(msg: ShipmentMessageRecord): boolean {
    if (selfRole === "client") {
      return msg.senderRole === "client";
    }
    return Boolean(selfDriverId && msg.senderDriverId === selfDriverId);
  }

  function isSelfMessage(msg: ShipmentMessageRecord): boolean {
    if (selfRole === "client") {
      return msg.senderRole === "client";
    }
    return Boolean(selfDriverId && msg.senderDriverId === selfDriverId);
  }

  function startLongPress(msg: ShipmentMessageRecord) {
    cancelLongPress();
    longPressTimerRef.current = window.setTimeout(() => {
      setMenuMessage(msg);
    }, 450);
  }

  function cancelLongPress() {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }

  async function handleCopyMessage(msg: ShipmentMessageRecord) {
    setMenuMessage(null);
    try {
      await navigator.clipboard.writeText(msg.message);
      showToast("Pesan disalin");
    } catch {
      showToast("Gagal menyalin pesan");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
      setMessages((prev) => [...prev, body.message!]);
    } catch {
      setError("Koneksi terputus saat mengirim pesan.");
    } finally {
      setSending(false);
    }
  }

  async function handleSaveEdit(messageId: string) {
    const text = editDraft.trim();
    if (!text) return;

    setBusyId(messageId);
    setError("");
    try {
      const response = await fetch(
        `${endpoint}/${encodeURIComponent(messageId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: text }),
        },
      );

      const body = (await response.json().catch(() => null)) as {
        message?: ShipmentMessageRecord;
        error?: string;
      } | null;

      if (!response.ok || !body?.message) {
        setError(body?.error || "Gagal mengubah pesan.");
        return;
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? body.message! : m)),
      );
      setEditingId(null);
      setEditDraft("");
      showToast("Pesan diperbarui");
    } catch {
      setError("Koneksi terputus saat mengubah pesan.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmDeleteMsg) return;
    const messageId = confirmDeleteMsg.id;
    setBusyId(messageId);
    setError("");
    try {
      const response = await fetch(
        `${endpoint}/${encodeURIComponent(messageId)}`,
        { method: "DELETE" },
      );

      const body = (await response.json().catch(() => null)) as {
        deleted?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !body?.deleted) {
        setError(body?.error || "Gagal menghapus pesan.");
        setConfirmDeleteMsg(null);
        return;
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === messageId
            ? {
                ...m,
                message: "Pesan ini telah dihapus",
                isDeleted: true,
                isEdited: false,
              }
            : m,
        ),
      );
      setConfirmDeleteMsg(null);
      showToast("Pesan dihapus");
    } catch {
      setError("Koneksi terputus saat menghapus pesan.");
      setConfirmDeleteMsg(null);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex h-dvh flex-col bg-[var(--bg-stone)] text-[var(--ink)]">
      {/* Slim Maritime Navy Messenger Header */}
      <header className="shrink-0 bg-[var(--navy)] text-white">
        <div className="mx-auto flex h-16 max-w-[920px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href={backHref}
              aria-label="Kembali"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/12 text-white transition-colors hover:bg-white/20"
            >
              <ArrowLeft size={17} strokeWidth={1.7} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold tracking-[-0.01em] sm:text-[16px]">
                {title}
              </h1>
              <p className="truncate text-[12px] text-[var(--accent-ice)] tabular-nums">
                {subtitle}
              </p>
            </div>
          </div>

          <span className="hidden shrink-0 rounded-full bg-white/12 px-3 py-1 text-[12px] font-medium text-white sm:inline-flex">
            {statusLabel}
          </span>
        </div>
      </header>

      {/* Full-height scrollable message list */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[920px] flex-col px-4 py-4 sm:px-6">
          {messages.length > 0 ? (
            messages.map((msg, idx) => {
              const prev = idx > 0 ? messages[idx - 1] : null;
              const dateKey = getDateKeyWib(msg.createdAt);
              const prevDateKey = prev ? getDateKeyWib(prev.createdAt) : "";
              const showDateDivider = dateKey !== prevDateKey;

              const isSelf = isSelfMessage(msg);
              const sameSenderAsPrev =
                !showDateDivider &&
                prev !== null &&
                prev.senderRole === msg.senderRole &&
                prev.senderDriverId === msg.senderDriverId;
              const showSenderHeader = !sameSenderAsPrev;
              const isDeleted = Boolean(msg.isDeleted);
              const isEditing = editingId === msg.id && !isDeleted;
              const isBusy = busyId === msg.id;

              return (
                <div key={msg.id}>
                  {/* Centered date pill once per day */}
                  {showDateDivider && (
                    <div className="my-3 flex justify-center">
                      <span className="rounded-full border border-[var(--hairline)] bg-white px-3 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
                        {formatDateLabelWib(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  <div
                    className={`flex ${isSelf ? "justify-end" : "justify-start"} ${
                      sameSenderAsPrev ? "mt-1" : "mt-2.5"
                    }`}
                  >
                    {isEditing ? (
                      <div className="w-full max-w-[85%] space-y-2 rounded-2xl border border-[var(--accent)]/40 bg-white p-3 sm:max-w-[68%]">
                        <textarea
                          rows={2}
                          maxLength={800}
                          autoFocus
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          disabled={isBusy}
                          className="w-full resize-none rounded-lg border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/50 px-3 py-2 text-[14px] text-[var(--ink)] focus:border-[var(--accent)] focus:bg-white focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => {
                              setEditingId(null);
                              setEditDraft("");
                            }}
                            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--hairline-strong)] px-3 text-[12px] font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-stone)]"
                          >
                            <X size={13} strokeWidth={1.6} />
                            <span>Batal</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy || editDraft.trim().length === 0}
                            onClick={() => void handleSaveEdit(msg.id)}
                            className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--navy)] px-3.5 text-[12px] font-medium text-white hover:bg-[var(--navy-surface)] disabled:opacity-50"
                          >
                            <Check size={13} strokeWidth={1.8} />
                            <span>{isBusy ? "Menyimpan..." : "Simpan"}</span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        onContextMenu={(e) => {
                          if (isDeleted) return;
                          e.preventDefault();
                          setMenuMessage(msg);
                        }}
                        onTouchStart={() => {
                          if (!isDeleted) startLongPress(msg);
                        }}
                        onTouchEnd={cancelLongPress}
                        onTouchMove={cancelLongPress}
                        onTouchCancel={cancelLongPress}
                        className={`group relative max-w-[82%] min-w-[96px] select-none rounded-2xl px-3.5 py-2 sm:max-w-[66%] sm:select-text ${
                          isSelf
                            ? `bg-[var(--navy)] text-white ${sameSenderAsPrev ? "" : "rounded-tr-sm"}`
                            : `border border-[var(--hairline)] bg-white text-[var(--ink)] ${sameSenderAsPrev ? "" : "rounded-tl-sm"}`
                        }`}
                      >
                        {/* Subtle desktop chevron trigger on hover (hidden when deleted) */}
                        {!isDeleted && (
                          <button
                            type="button"
                            aria-label="Menu pesan"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMenuMessage(msg);
                            }}
                            className={`absolute top-1.5 right-1.5 hidden h-5 w-5 items-center justify-center rounded-full transition-opacity sm:inline-flex sm:opacity-0 sm:group-hover:opacity-100 ${
                              isSelf
                                ? "bg-[var(--navy)]/90 text-white/80 hover:text-white"
                                : "bg-white/95 text-[var(--ink-muted)] hover:text-[var(--ink)]"
                            }`}
                          >
                            <ChevronDown size={13} strokeWidth={2} />
                          </button>
                        )}

                        {/* Sender header: "Anda · Role" for own, "Name · Role" for others */}
                        {showSenderHeader && (
                          <p
                            className={`mb-0.5 pr-4 text-[11.5px] font-semibold leading-snug ${
                              isSelf ? "text-[#7dd3fc]" : "text-[var(--accent)]"
                            }`}
                          >
                            {isSelf ? "Anda" : msg.senderName}
                            <span
                              className={`ml-1.5 font-normal ${
                                isSelf ? "text-slate-300" : "text-[var(--ink-muted)]"
                              }`}
                            >
                              {getRoleShort(msg.senderRole)}
                            </span>
                          </p>
                        )}

                        {/* Message body row */}
                        {isDeleted ? (
                          <p
                            className={`flex items-center gap-1.5 text-[13px] italic leading-[1.45] ${
                              isSelf ? "text-slate-300/85" : "text-[var(--ink-muted)]"
                            }`}
                          >
                            <Ban size={13} strokeWidth={1.6} className="shrink-0" />
                            <span>Pesan ini telah dihapus</span>
                          </p>
                        ) : (
                          <p className="break-words text-[14px] leading-[1.45]">
                            {msg.message}
                          </p>
                        )}

                        {/* Dedicated compact meta row for edited + time + checkmarks */}
                        <div
                          className={`mt-1 flex items-center justify-end gap-1 text-[10.5px] leading-none tabular-nums ${
                            isSelf ? "text-slate-300/90" : "text-[var(--ink-muted)]"
                          }`}
                        >
                          {msg.isEdited && !isDeleted && (
                            <span className="italic">diedit</span>
                          )}
                          <span>{formatClockWib(msg.createdAt)}</span>
                          {isSelf && !isDeleted &&
                            (msg.isRead ? (
                              <span
                                title="Dibaca"
                                aria-label="Dibaca"
                                className="inline-flex"
                              >
                                <CircleCheck
                                  size={13}
                                  strokeWidth={1.9}
                                  className="text-[#38bdf8]"
                                />
                              </span>
                            ) : (
                              <span
                                title="Terkirim"
                                aria-label="Terkirim"
                                className="inline-flex"
                              >
                                <Circle
                                  size={12}
                                  strokeWidth={1.8}
                                  className="text-slate-400/80"
                                />
                              </span>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="my-12 rounded-2xl border border-dashed border-[var(--hairline-strong)] bg-white/70 px-6 py-8 text-center">
              <p className="text-[14px] font-medium text-[var(--ink)]">
                Belum ada pesan koordinasi
              </p>
              <p className="mt-1 text-[13px] text-[var(--ink-muted)]">
                Mulai percakapan untuk info lokasi, pintu bongkar, atau jadwal
                kedatangan.
              </p>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Sticky bottom composer bar */}
      <footer className="shrink-0 border-t border-[var(--hairline)] bg-white">
        <form
          onSubmit={handleSubmit}
          className="mx-auto max-w-[920px] px-4 py-3 sm:px-6"
        >
          {error && (
            <p className="mb-2 flex items-center gap-1.5 text-[12px] text-[#b91c1c]">
              <AlertCircle size={13} strokeWidth={1.6} />
              <span>{error}</span>
            </p>
          )}
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              disabled={sending}
              maxLength={800}
              placeholder={placeholder}
              className="h-11 flex-1 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/70 px-4 text-[14px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={sending || draft.trim().length === 0}
              aria-label="Kirim pesan"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[14px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-50"
            >
              {sending ? (
                <Loader2 size={16} strokeWidth={1.6} className="animate-spin" />
              ) : (
                <Send size={15} strokeWidth={1.6} />
              )}
              <span className="hidden sm:inline">Kirim</span>
            </button>
          </div>
        </form>
      </footer>

      {/* WhatsApp-style action sheet / context menu on long-press, right-click, or chevron */}
      {menuMessage && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0a2239]/35 p-4 sm:items-center"
          onClick={() => setMenuMessage(null)}
        >
          <div
            className="w-full max-w-[300px] overflow-hidden rounded-2xl border border-[var(--hairline)] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-[var(--hairline)] bg-[var(--bg-stone)]/60 px-4 py-3">
              <p className="truncate text-[12px] font-medium text-[var(--ink)]">
                {menuMessage.message}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                {formatDateLabelWib(menuMessage.createdAt)} ·{" "}
                {formatClockWib(menuMessage.createdAt)} WIB
              </p>
            </div>

            <div className="divide-y divide-[var(--hairline)] text-[14px]">
              <button
                type="button"
                onClick={() => void handleCopyMessage(menuMessage)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
              >
                <Copy size={16} strokeWidth={1.6} className="text-[var(--ink-secondary)]" />
                <span>Salin pesan</span>
              </button>

              {canModifyMessage(menuMessage) && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(menuMessage.id);
                      setEditDraft(menuMessage.message);
                      setMenuMessage(null);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-[var(--ink)] transition-colors hover:bg-[var(--bg-stone)]"
                  >
                    <Pencil size={16} strokeWidth={1.6} className="text-[var(--ink-secondary)]" />
                    <span>Edit pesan</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setConfirmDeleteMsg(menuMessage);
                      setMenuMessage(null);
                    }}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-[#b91c1c] transition-colors hover:bg-[#dc2626]/6"
                  >
                    <Trash2 size={16} strokeWidth={1.6} />
                    <span>Hapus pesan</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Clean delete confirmation modal */}
      {confirmDeleteMsg && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a2239]/35 p-4"
          onClick={() => setConfirmDeleteMsg(null)}
        >
          <div
            className="w-full max-w-[340px] rounded-2xl border border-[var(--hairline)] bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-[16px] font-semibold text-[var(--ink)]">
              Hapus pesan ini?
            </h2>
            <p className="mt-1.5 text-[13px] leading-[1.5] text-[var(--ink-secondary)]">
              Pesan akan dihapus dari ruang obrolan pengiriman ini.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                disabled={busyId === confirmDeleteMsg.id}
                onClick={() => setConfirmDeleteMsg(null)}
                className="inline-flex h-9 items-center justify-center rounded-full border border-[var(--hairline-strong)] px-4 text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--bg-stone)]"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteMsg.id}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-9 items-center justify-center rounded-full bg-[#dc2626] px-4 text-[13px] font-medium text-white hover:bg-[#b91c1c] disabled:opacity-60"
              >
                {busyId === confirmDeleteMsg.id ? "Menghapus..." : "Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quiet toast notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[var(--navy)] px-4 py-2 text-[12px] font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
