import { NextResponse } from "next/server";
import {
  AdminUnauthorizedError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import {
  logTemperatureCheckpoint,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid, validateLogTemperatureInput } from "@/lib/validation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdminSession();
  } catch (error) {
    if (error instanceof AdminUnauthorizedError) {
      return NextResponse.json(
        {
          error: "Sesi admin tidak valid atau telah berakhir.",
          code: error.code,
        },
        { status: 401 },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memverifikasi sesi admin.",
        code: "INTERNAL_ERROR",
      },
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
  const shipmentId = id.trim();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = validateLogTemperatureInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, code: parsed.code },
      { status: 400 },
    );
  }

  try {
    const log = await logTemperatureCheckpoint(shipmentId, parsed.data);
    return NextResponse.json({ log }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat mencatat log suhu kabin.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
