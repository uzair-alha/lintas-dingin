import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import {
  deleteDriverMessage,
  editDriverMessage,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; messageId: string }> },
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
      { error: "Gangguan verifikasi sesi supir.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  const { id, messageId } = await context.params;
  if (!isValidUuid(id) || !isValidUuid(messageId)) {
    return NextResponse.json(
      { error: "ID pengiriman atau pesan tidak valid.", code: "INVALID_ID" },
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
    const message = await editDriverMessage(
      session.driverId,
      id.trim(),
      messageId.trim(),
      rawMsg,
    );
    return NextResponse.json({ message }, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal mengubah pesan.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; messageId: string }> },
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
      { error: "Gangguan verifikasi sesi supir.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }

  const { id, messageId } = await context.params;
  if (!isValidUuid(id) || !isValidUuid(messageId)) {
    return NextResponse.json(
      { error: "ID pengiriman atau pesan tidak valid.", code: "INVALID_ID" },
      { status: 400 },
    );
  }

  try {
    const result = await deleteDriverMessage(
      session.driverId,
      id.trim(),
      messageId.trim(),
    );
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal menghapus pesan.", code: "INTERNAL_ERROR" },
      { status: 500 },
    );
  }
}
