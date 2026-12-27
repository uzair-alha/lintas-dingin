import { NextResponse } from "next/server";
import {
  AdminUnauthorizedError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import {
  deleteDriver,
  RpcDomainError,
  updateDriver,
} from "@/lib/supabase/server";
import { isValidUuid, validateUpdateDriverInput } from "@/lib/validation";

export async function PATCH(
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
      { error: "ID supir tidak valid.", code: "INVALID_DRIVER_ID" },
      { status: 400 },
    );
  }
  const driverId = id.trim();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  const parsed = validateUpdateDriverInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, code: parsed.code },
      { status: 400 },
    );
  }

  try {
    const driver = await updateDriver(driverId, parsed.data);
    return NextResponse.json({ driver }, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memperbarui data supir.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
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
      { error: "ID supir tidak valid.", code: "INVALID_DRIVER_ID" },
      { status: 400 },
    );
  }

  try {
    const result = await deleteDriver(id.trim());
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat menghapus data supir.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
