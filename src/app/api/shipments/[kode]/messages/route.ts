import { NextResponse } from "next/server";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import {
  getPublicShipmentTracking,
  markClientMessagesRead,
  postClientMessage,
  RpcDomainError,
} from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  context: { params: Promise<{ kode: string }> },
) {
  const { kode } = await context.params;
  const normalizedCode = kode.trim().toUpperCase();

  const authorized = await isClientAuthorizedForTrackingCode(normalizedCode);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sesi pelacakan tidak valid.", code: "CLIENT_UNAUTHORIZED" },
      { status: 401 },
    );
  }

  try {
    await markClientMessagesRead(normalizedCode);
    const shipment = await getPublicShipmentTracking(normalizedCode);
    if (!shipment) {
      return NextResponse.json(
        { error: "Pengiriman tidak ditemukan.", code: "SHIPMENT_NOT_FOUND" },
        { status: 404 },
      );
    }
    return NextResponse.json(
      { messages: shipment.messages ?? [] },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat pesan.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}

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
        error: "Masukkan kode akses pengiriman terlebih dahulu untuk mengirim pesan.",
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

  const rawMsg =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { message?: unknown }).message === "string"
      ? (body as { message: string }).message.trim()
      : "";

  if (rawMsg.length < 1 || rawMsg.length > 800) {
    return NextResponse.json(
      { error: "Pesan harus berisi 1 hingga 800 karakter.", code: "INVALID_MESSAGE" },
      { status: 400 },
    );
  }

  try {
    const message = await postClientMessage(normalizedCode, rawMsg);
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal mengirim pesan ke tim supir.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
