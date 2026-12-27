import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import {
  driverLogTemperature,
  RpcDomainError,
} from "@/lib/supabase/server";
import { isValidUuid, validateLogTemperatureInput } from "@/lib/validation";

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

  const parsed = validateLogTemperatureInput(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const temperatureLog = await driverLogTemperature(session.driverId, id, {
      checkpointLabel: parsed.data.checkpointLabel,
      temperatureC: parsed.data.temperatureC,
      secondaryTempC: parsed.data.secondaryTempC,
      notes: parsed.data.notes,
    });
    return NextResponse.json({ temperatureLog }, { status: 201 });
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal mencatat log suhu kabin." },
      { status: 500 },
    );
  }
}
