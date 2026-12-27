import { NextResponse } from "next/server";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import { RpcDomainError, submitClientFeedback } from "@/lib/supabase/server";

export async function POST(
  request: Request,
  context: { params: Promise<{ kode: string }> },
) {
  const { kode } = await context.params;
  const normalizedCode = kode.trim().toUpperCase();

  const authorized = await isClientAuthorizedForTrackingCode(normalizedCode);
  if (!authorized) {
    return NextResponse.json(
      {
        error: "Masukkan kode akses pengiriman terlebih dahulu.",
        code: "CLIENT_UNAUTHORIZED",
      },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const rating =
    typeof body === "object" && body !== null
      ? Number((body as { rating?: unknown }).rating)
      : NaN;
  const comment =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { comment?: unknown }).comment === "string"
      ? (body as { comment: string }).comment.trim()
      : "";

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { error: "Pilih rating antara 1 hingga 5 bintang.", code: "INVALID_RATING" },
      { status: 400 },
    );
  }

  try {
    const feedback = await submitClientFeedback(normalizedCode, rating, comment);
    return NextResponse.json({ feedback }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal menyimpan feedback pengiriman.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
