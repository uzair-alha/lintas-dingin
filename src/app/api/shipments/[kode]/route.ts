import { NextResponse } from "next/server";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import {
  getPublicShipmentTracking,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidTrackingCode, normalizeTrackingCode } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ kode: string }> },
) {
  const { kode } = await context.params;

  let decodedKode: string;
  try {
    decodedKode = decodeURIComponent(kode);
  } catch {
    return NextResponse.json(
      { error: "Kode pengiriman tidak ditemukan." },
      { status: 404 },
    );
  }

  const normalized = normalizeTrackingCode(decodedKode);
  if (!isValidTrackingCode(normalized)) {
    return NextResponse.json(
      { error: "Kode pengiriman tidak ditemukan." },
      { status: 404 },
    );
  }

  const isClientAllowed = await isClientAuthorizedForTrackingCode(normalized);

  if (!isClientAllowed) {
    return NextResponse.json(
      {
        error:
          "Akses ditolak. Verifikasi kode pengiriman dan kode akses klien terlebih dahulu.",
        code: "TRACKING_AUTH_REQUIRED",
      },
      { status: 401 },
    );
  }

  try {
    const shipment = await getPublicShipmentTracking(normalized);
    if (!shipment) {
      return NextResponse.json(
        { error: "Kode pengiriman tidak ditemukan." },
        { status: 404 },
      );
    }
    return NextResponse.json(shipment, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat mengambil data pelacakan pengiriman.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
