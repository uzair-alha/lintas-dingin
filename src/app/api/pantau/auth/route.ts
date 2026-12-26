import { NextResponse } from "next/server";
import {
  attachClientTrackingCookie,
  clearClientTrackingCookie,
} from "@/lib/auth/client-session";
import {
  RpcDomainError,
  verifyClientTrackingAccess,
} from "@/lib/supabase/server";
import { isValidTrackingCode, normalizeTrackingCode } from "@/lib/validation";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  if (typeof body !== "object" || body === null) {
    return NextResponse.json(
      { error: "Masukkan kode pengiriman dan kode akses klien." },
      { status: 400 },
    );
  }

  const rawTrackingCode =
    typeof (body as { trackingCode?: unknown }).trackingCode === "string"
      ? (body as { trackingCode: string }).trackingCode
      : "";
  const rawAccessCode =
    typeof (body as { accessCode?: unknown }).accessCode === "string"
      ? (body as { accessCode: string }).accessCode
      : "";

  const normalizedTracking = normalizeTrackingCode(rawTrackingCode);
  const normalizedAccess = rawAccessCode.trim().toUpperCase();

  if (!isValidTrackingCode(normalizedTracking) || normalizedAccess.length < 6) {
    return NextResponse.json(
      {
        error:
          "Kode pengiriman atau kode akses tidak valid, atau permintaan belum disetujui tim operasional.",
      },
      { status: 401 },
    );
  }

  try {
    const result = await verifyClientTrackingAccess(
      normalizedTracking,
      normalizedAccess,
    );

    const response = NextResponse.json(
      {
        authorized: true,
        trackingCode: result.trackingCode,
        portalPath: `/pantau/${encodeURIComponent(result.trackingCode)}`,
      },
      { status: 200 },
    );
    await attachClientTrackingCookie(response, result.trackingCode);
    return response;
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memverifikasi kode akses pengiriman.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ loggedOut: true }, { status: 200 });
  clearClientTrackingCookie(response);
  return response;
}
