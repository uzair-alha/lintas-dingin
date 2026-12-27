import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import {
  driverUpdateShipmentStage,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid, validateAdvanceStageInput } from "@/lib/validation";

export async function PATCH(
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
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Otorisasi supir gagal." },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "ID pengiriman tidak valid." },
      { status: 400 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const parsed = validateAdvanceStageInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const shipment = await driverUpdateShipmentStage(
      session.driverId,
      id,
      parsed.data,
    );
    return NextResponse.json({ shipment }, { status: 200 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal memperbarui tahap pengiriman." },
      { status: 500 },
    );
  }
}
