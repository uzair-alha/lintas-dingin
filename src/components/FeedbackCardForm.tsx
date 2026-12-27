"use client";

import { useState, type FormEvent } from "react";
import { Star, Check, AlertCircle, Loader2 } from "lucide-react";

interface FeedbackCardFormProps {
  title: string;
  description: string;
  submitLabel: string;
  endpoint: string;
  placeholder?: string;
  existing?: {
    rating: number;
    comment: string;
    authorName?: string;
  } | null;
  onSubmitted?: (result: { rating: number; comment: string }) => void;
}

export function FeedbackCardForm({
  title,
  description,
  submitLabel,
  endpoint,
  placeholder = "Tulis catatan singkat mengenai kualitas kerja sama atau kondisi layanan...",
  existing,
  onSubmitted,
}: FeedbackCardFormProps) {
  const [rating, setRating] = useState<number>(existing?.rating ?? 5);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(Boolean(existing));
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment: comment.trim() }),
      });

      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;

      if (!response.ok) {
        setError(body?.error || "Gagal menyimpan feedback.");
        return;
      }

      setSubmitted(true);
      onSubmitted?.({ rating, comment: comment.trim() });
    } catch {
      setError("Koneksi terputus saat menyimpan feedback.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--hairline)] bg-white p-5 sm:p-6">
      <h2 className="text-[16px] font-semibold text-[var(--ink)]">{title}</h2>
      <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">
        {description}
      </p>

      {submitted ? (
        <div className="mt-4 rounded-xl border border-[#16a34a]/25 bg-[#16a34a]/8 p-4">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[#15803d]">
            <Check size={15} strokeWidth={2} />
            <span>Feedback terkirim</span>
          </div>
          <div className="mt-2.5 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={16}
                strokeWidth={1.6}
                className={
                  star <= rating
                    ? "fill-[#d97706] text-[#d97706]"
                    : "text-slate-300"
                }
              />
            ))}
            <span className="ml-2 text-[12px] font-medium text-[var(--ink)] tabular-nums">
              {rating} / 5
            </span>
          </div>
          {comment && (
            <p className="mt-2 text-[13px] leading-[1.55] text-[var(--ink-secondary)]">
              {comment}
            </p>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                aria-label={`Beri ${star} bintang`}
                onClick={() => setRating(star)}
                className="rounded-lg p-1 transition-transform hover:scale-110 focus:outline-none"
              >
                <Star
                  size={22}
                  strokeWidth={1.6}
                  className={
                    star <= rating
                      ? "fill-[#d97706] text-[#d97706]"
                      : "text-slate-300 hover:text-[#d97706]/60"
                  }
                />
              </button>
            ))}
            <span className="ml-2 text-[13px] font-medium text-[var(--ink)] tabular-nums">
              {rating} / 5
            </span>
          </div>

          <textarea
            rows={2}
            maxLength={500}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            disabled={submitting}
            placeholder={placeholder}
            className="w-full rounded-xl border border-[var(--hairline-strong)] bg-[var(--bg-stone)]/60 px-3.5 py-2.5 text-[13px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:bg-white focus:outline-none disabled:opacity-60"
          />

          {error && (
            <p className="flex items-center gap-1.5 text-[12px] text-[#b91c1c]">
              <AlertCircle size={13} strokeWidth={1.6} />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--navy)] px-5 text-[13px] font-medium text-white transition-colors hover:bg-[var(--navy-surface)] disabled:opacity-60"
          >
            {submitting && (
              <Loader2 size={14} strokeWidth={1.6} className="animate-spin" />
            )}
            <span>{submitting ? "Mengirim..." : submitLabel}</span>
          </button>
        </form>
      )}
    </section>
  );
}
