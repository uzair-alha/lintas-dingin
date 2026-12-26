import { NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  isAdminAuthenticated,
  setAdminSessionCookie,
  verifyAdminPin,
} from "@/lib/auth/admin-session";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated();
    return NextResponse.json({ authenticated }, { status: 200 });
  } catch {
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memeriksa sesi admin.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Format payload JSON tidak valid.", code: "INVALID_JSON" },
      { status: 400 },
    );
  }

  if (!isRecord(body) || typeof body.pin !== "string") {
    return NextResponse.json(
      { error: "PIN akses wajib diisi.", code: "MISSING_PIN" },
      { status: 400 },
    );
  }

  const pin = body.pin.trim();
  if (pin.length === 0) {
    return NextResponse.json(
      { error: "PIN akses wajib diisi.", code: "MISSING_PIN" },
      { status: 400 },
    );
  }

  try {
    if (!verifyAdminPin(pin)) {
      return NextResponse.json(
        { error: "PIN akses tidak sesuai.", code: "INVALID_PIN" },
        { status: 401 },
      );
    }

    const response = NextResponse.json({ authenticated: true }, { status: 200 });
    await setAdminSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat memproses autentikasi admin.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  try {
    const response = NextResponse.json(
      { authenticated: false },
      { status: 200 },
    );
    await clearAdminSessionCookie(response);
    return response;
  } catch {
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat mengakhiri sesi admin.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
