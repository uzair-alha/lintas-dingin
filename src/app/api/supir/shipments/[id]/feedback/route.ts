import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import {
  RpcDomainError,
  submitDriverPeerFeedback,
} from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  let session;
  try {
    session = await requireDriverSession();
  } catch (error) {
    if (error instanceof DriverUnauthorizedError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: 401 },
      );
    }
    return NextResponse.json(
      { error: "Terjadi gangguan verifikasi sesi supir.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "ID pengiriman tidak valid.", code: "INVALID_SHIPMENT_ID" },
      { status: 400 },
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
    const feedback = await submitDriverPeerFeedback(
      session.driverId,
      id.trim(),
      rating,
      comment,
    );
    return NextResponse.json({ feedback }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal menyimpan feedback rekan supir.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
