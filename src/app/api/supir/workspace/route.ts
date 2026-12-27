import { NextResponse } from "next/server";
import {
  DriverUnauthorizedError,
  requireDriverSession,
} from "@/lib/auth/driver-session";
import { getDriverWorkspace, RpcDomainError } from "@/lib/supabase/server";

export async function GET() {
  try {
    const session = await requireDriverSession();
    const workspace = await getDriverWorkspace(session.driverId);
    return NextResponse.json(workspace, { status: 200 });
  } catch (error) {
    if (error instanceof DriverUnauthorizedError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Gagal memuat ruang kerja supir." },
      { status: 500 },
    );
  }
}
