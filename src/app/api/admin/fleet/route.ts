import { NextResponse } from "next/server";
import {
  AdminUnauthorizedError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import { createFleetUnit, RpcDomainError } from "@/lib/supabase/server";
import { validateCreateFleetUnitInput } from "@/lib/validation";

export async function POST(request: Request) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = validateCreateFleetUnitInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, code: parsed.code },
      { status: 400 },
    );
  }

  try {
    const fleetUnit = await createFleetUnit(parsed.data);
    return NextResponse.json({ fleetUnit }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat menambahkan unit armada baru.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
