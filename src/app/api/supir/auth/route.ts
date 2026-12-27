import { NextResponse } from "next/server";
import {
  attachDriverSessionCookie,
  clearDriverSessionCookie,
} from "@/lib/auth/driver-session";
import { driverLogin, RpcDomainError } from "@/lib/supabase/server";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 },
    );
  }

  const rawCode =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { driverCode?: unknown }).driverCode === "string"
      ? (body as { driverCode: string }).driverCode
      : "";
  const rawPin =
    typeof body === "object" &&
    body !== null &&
    typeof (body as { pin?: unknown }).pin === "string"
      ? (body as { pin: string }).pin
      : "";

  const driverCode = rawCode.trim().toUpperCase();
  const pin = rawPin.trim();

  if (!driverCode || !pin) {
    return NextResponse.json(
      { error: "Masukkan kode supir dan PIN terlebih dahulu." },
      { status: 400 },
    );
  }

  try {
    const driver = await driverLogin(driverCode, pin);
    const response = NextResponse.json(
      { authenticated: true, driver },
      { status: 200 },
    );
    attachDriverSessionCookie(response, driver.id, driver.code);
    return response;
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      { error: "Terjadi gangguan saat memverifikasi akun supir." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({ loggedOut: true }, { status: 200 });
  clearDriverSessionCookie(response);
  return response;
}
