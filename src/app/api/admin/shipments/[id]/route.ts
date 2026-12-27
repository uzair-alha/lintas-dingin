import { NextResponse } from "next/server";
import {
  AdminUnauthorizedError,
  requireAdminSession,
} from "@/lib/auth/admin-session";
import { buildShipmentNotifications } from "@/lib/notifications";
import {
  approveAndAssignMultiShipment,
  approveAndAssignShipment,
  rejectShipment,
  RpcDomainError,
  updateShipmentStage,
} from "@/lib/supabase/server";
import {
  isValidUuid,
  validateAdvanceStageInput,
  validateApproveInput,
  validateRejectInput,
} from "@/lib/validation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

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

  if (!isRecord(body) || typeof body.action !== "string") {
    return NextResponse.json(
      {
        error: "Aksi pembaruan pengiriman wajib disertakan.",
        code: "INVALID_ACTION",
      },
      { status: 400 },
    );
  }

  const action = body.action.trim();

  try {
    if (action === "approve") {
      if (Array.isArray(body.assignments) && body.assignments.length > 0) {
        const scheduledDeparture =
          typeof body.scheduledDeparture === "string"
            ? body.scheduledDeparture.trim()
            : "";
        const estimatedArrival =
          typeof body.estimatedArrival === "string" &&
          body.estimatedArrival.trim()
            ? body.estimatedArrival.trim()
            : null;
        const estimatedTariffIdr =
          typeof body.estimatedTariffIdr === "number"
            ? body.estimatedTariffIdr
            : 0;
        const adminNotes =
          typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";

        const assignments = body.assignments
          .filter(
            (item): item is Record<string, unknown> =>
              typeof item === "object" && item !== null,
          )
          .map((item) => ({
            fleetUnitId:
              typeof item.fleetUnitId === "string"
                ? item.fleetUnitId.trim()
                : "",
            driverId:
              typeof item.driverId === "string" ? item.driverId.trim() : "",
            coDriverId:
              typeof item.coDriverId === "string" ? item.coDriverId.trim() : "",
          }));

        if (assignments.length === 0 || !scheduledDeparture) {
          return NextResponse.json(
            {
              error:
                "Minimal satu armada dengan 2 supir dan jadwal berangkat wajib diisi.",
              code: "ASSIGNMENTS_REQUIRED",
            },
            { status: 400 },
          );
        }

        const shipment = await approveAndAssignMultiShipment(shipmentId, {
          assignments,
          scheduledDeparture,
          estimatedArrival,
          estimatedTariffIdr,
          adminNotes,
        });
        const notifications = buildShipmentNotifications(shipment);
        return NextResponse.json({ shipment, notifications }, { status: 200 });
      }

      const parsed = validateApproveInput(body);
      if (!parsed.ok) {
        return NextResponse.json(
          { error: parsed.error, code: parsed.code },
          { status: 400 },
        );
      }
      const shipment = await approveAndAssignShipment(shipmentId, parsed.data);
      const notifications = buildShipmentNotifications(shipment);
      return NextResponse.json({ shipment, notifications }, { status: 200 });
    }

    if (action === "reject") {
      const parsed = validateRejectInput(body);
      if (!parsed.ok) {
        return NextResponse.json(
          { error: parsed.error, code: parsed.code },
          { status: 400 },
        );
      }
      const shipment = await rejectShipment(shipmentId, parsed.data);
      return NextResponse.json({ shipment }, { status: 200 });
    }

    if (action === "advance_stage") {
      const parsed = validateAdvanceStageInput(body);
      if (!parsed.ok) {
        return NextResponse.json(
          { error: parsed.error, code: parsed.code },
          { status: 400 },
        );
      }
      const shipment = await updateShipmentStage(shipmentId, parsed.data);
      return NextResponse.json({ shipment }, { status: 200 });
    }

    return NextResponse.json(
      {
        error: "Aksi pembaruan pengiriman tidak dikenal.",
        code: "INVALID_ACTION",
      },
      { status: 400 },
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
        error: "Terjadi gangguan saat memperbarui data pengiriman.",
        code: "INTERNAL_ERROR",
      },
      { status: 500 },
    );
  }
}
