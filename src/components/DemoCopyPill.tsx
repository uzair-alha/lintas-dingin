"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface DemoCopyPillProps {
  label: string;
  value: string;
}

export function DemoCopyPill({ label, value }: DemoCopyPillProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      title={`Salin ${label}`}
      className="inline-flex h-8 items-center gap-2 rounded-full border border-[var(--hairline-strong)] bg-[var(--bg-stone)] px-3 text-[12px] text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:bg-white"
    >
      <span className="text-[var(--ink-muted)]">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
      {copied ? (
        <Check size={13} strokeWidth={1.8} className="text-[#16a34a]" />
      ) : (
        <Copy size={13} strokeWidth={1.5} className="text-[var(--ink-muted)]" />
      )}
    </button>
  );
}
