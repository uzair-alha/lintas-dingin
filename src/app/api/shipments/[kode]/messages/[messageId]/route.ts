import { NextResponse } from "next/server";
import { isClientAuthorizedForTrackingCode } from "@/lib/auth/client-session";
import {
  deleteClientMessage,
  editClientMessage,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ kode: string; messageId: string }> },
) {
  const { kode, messageId } = await context.params;
  const normalizedCode = kode.trim().toUpperCase();

  const authorized = await isClientAuthorizedForTrackingCode(normalizedCode);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sesi pelacakan tidak valid.", code: "CLIENT_UNAUTHORIZED" },
      { status: 401 },
    );
  }
  if (!isValidUuid(messageId)) {
    return NextResponse.json(
      { error: "ID pesan tidak valid.", code: "INVALID_MESSAGE_ID" },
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
    const message = await editClientMessage(
      normalizedCode,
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
  context: { params: Promise<{ kode: string; messageId: string }> },
) {
  const { kode, messageId } = await context.params;
  const normalizedCode = kode.trim().toUpperCase();

  const authorized = await isClientAuthorizedForTrackingCode(normalizedCode);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sesi pelacakan tidak valid.", code: "CLIENT_UNAUTHORIZED" },
      { status: 401 },
    );
  }
  if (!isValidUuid(messageId)) {
    return NextResponse.json(
      { error: "ID pesan tidak valid.", code: "INVALID_MESSAGE_ID" },
      { status: 400 },
    );
  }

  try {
    const result = await deleteClientMessage(normalizedCode, messageId.trim());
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
