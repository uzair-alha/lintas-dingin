import { NextResponse } from "next/server";
import { createQuoteRequest, RpcDomainError } from "@/lib/supabase/server";
import { validateCreateQuoteInput } from "@/lib/validation";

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

  const parsed = validateCreateQuoteInput(body);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error, code: parsed.code },
      { status: 400 },
    );
  }

  try {
    const created = await createQuoteRequest(parsed.data);
    return NextResponse.json(
      {
        id: created.id,
        trackingCode: created.trackingCode,
        status: created.status,
        companyName: created.companyName,
        contact: created.contact,
        routeCode: created.routeCode,
        tempClass: created.tempClass,
        frequency: created.frequency,
        trackingUrl: `/pantau/${encodeURIComponent(created.trackingCode)}`,
        createdAt: created.createdAt,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof RpcDomainError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    return NextResponse.json(
      {
        error: "Terjadi gangguan saat menyimpan permintaan penawaran.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
