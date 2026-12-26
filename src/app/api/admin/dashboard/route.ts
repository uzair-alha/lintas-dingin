import { NextResponse } from "next/server";
import {
  AdminUnauthorizedError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import { getAdminDashboardData, RpcDomainError } from "@/lib/supabase/server";

export async function GET() {
  try {
    await requireAdminSession();
    const dashboard = await getAdminDashboardData();
    return NextResponse.json(
      {
        shipments: dashboard.shipments,
        fleetUnits: dashboard.fleetUnits,
        drivers: dashboard.drivers,
      },
      { status: 200 },
    );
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
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memuat data dashboard operasional.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
