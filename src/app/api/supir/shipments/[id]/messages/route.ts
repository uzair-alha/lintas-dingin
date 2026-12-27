import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import {
  getDriverWorkspace,
  markDriverMessagesRead,
  postDriverMessage,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function GET(
  _request: Request,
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

  try {
    await markDriverMessagesRead(session.driverId, id.trim());
    const workspace = await getDriverWorkspace(session.driverId);
    const target =
      workspace.activeShipment?.id === id.trim()
        ? workspace.activeShipment
        : workspace.latestCompletedShipment?.id === id.trim()
          ? workspace.latestCompletedShipment
          : null;

    if (!target) {
      return NextResponse.json(
        { error: "Pengiriman tidak ditemukan.", code: "SHIPMENT_NOT_FOUND" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { messages: target.messages ?? [] },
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
    const message = await postDriverMessage(session.driverId, id.trim(), rawMsg);
    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal mengirim pesan ke klien.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
