import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  AdminDashboardData,
  AdminShipment,
  AdvanceStageInput,
  ApproveMultiShipmentInput,
  ApproveShipmentInput,
  ClientFeedbackSummary,
  CreateDriverInput,
  CreateFleetUnitInput,
  CreateQuoteInput,
  CreateQuoteResult,
  DriverRecord,
  DriverSessionInfo,
  DriverShipment,
  DriverWorkspaceData,
  FleetUnitRecord,
  LogTemperatureInput,
  PublicShipmentTracking,
  RejectShipmentInput,
  ShipmentFeedbackRecord,
  ShipmentMessageRecord,
  TemperatureLogRecord,
  UpdateDriverInput,
  UpdateFleetUnitInput,
} from "@/types/coldchain";

export class RpcDomainError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "RpcDomainError";
    this.status = status;
    this.code = code;
  }
}

interface SupabaseServerConfig {
  url: string;
  key: string;
  rpcSecret: string;
}

function getServerSupabaseConfig(): SupabaseServerConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
    "";
  const rpcSecret = process.env.SUPABASE_RPC_SECRET?.trim() ?? "";

  if (!url) {
    throw new Error("Konfigurasi NEXT_PUBLIC_SUPABASE_URL belum tersedia.");
  }
  if (!key) {
    throw new Error(
      "Konfigurasi NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum tersedia.",
    );
  }
  if (rpcSecret.length < 32) {
    throw new Error(
      "Konfigurasi SUPABASE_RPC_SECRET tidak valid atau kurang dari 32 karakter.",
    );
  }

  return { url, key, rpcSecret };
}

function createServerSupabaseClient(
  config: SupabaseServerConfig,
): SupabaseClient {
  return createClient(config.url, config.key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}

interface PostgrestErrorLike {
  code?: string;
  message?: string;
}

const TOKEN_ERROR_MAP: Record<
  string,
  { status: number; message: string }
> = {
  SHIPMENT_NOT_FOUND: {
    status: 404,
    message: "Data pengiriman tidak ditemukan.",
  },
  FLEET_NOT_FOUND: {
    status: 404,
    message: "Data unit armada tidak ditemukan.",
  },
  DRIVER_NOT_FOUND: {
    status: 404,
    message: "Data supir tidak ditemukan.",
  },
  INVALID_SHIPMENT_STATE: {
    status: 409,
    message: "Status pengiriman saat ini tidak mengizinkan tindakan tersebut.",
  },
  FLEET_UNAVAILABLE: {
    status: 409,
    message: "Unit armada sedang bertugas atau dalam perawatan.",
  },
  DRIVER_UNAVAILABLE: {
    status: 409,
    message: "Supir sedang bertugas atau berstatus libur.",
  },
  INVALID_STAGE_TRANSITION: {
    status: 409,
    message: "Perpindahan tahap operasional tidak dapat mundur atau diulang.",
  },
  FLEET_ACTIVE_SHIPMENT: {
    status: 409,
    message: "Status armada tidak dapat diubah selama terhubung pada pengiriman aktif.",
  },
  DRIVER_ACTIVE_SHIPMENT: {
    status: 409,
    message: "Status supir tidak dapat diubah selama terhubung pada pengiriman aktif.",
  },
  MANUAL_BERTUGAS_FORBIDDEN: {
    status: 400,
    message: "Status Bertugas diatur otomatis oleh sistem penugasan pengiriman.",
  },
  INVALID_FLEET_STATUS: {
    status: 400,
    message: "Status armada hanya boleh Tersedia atau Perawatan.",
  },
  INVALID_DRIVER_STATUS: {
    status: 400,
    message: "Status supir hanya boleh Tersedia atau Libur.",
  },
  INVALID_SCHEDULE: {
    status: 400,
    message: "Jadwal keberangkatan dan estimasi tiba tidak valid.",
  },
  INVALID_TARIFF: {
    status: 400,
    message: "Estimasi tarif harus berada antara Rp 0 hingga Rp 1.000.000.000.",
  },
  POD_RECIPIENT_REQUIRED: {
    status: 400,
    message: "Nama penerima POD wajib diisi saat menyelesaikan serah terima.",
  },
  INVALID_STAGE: {
    status: 400,
    message: "Tahap operasional tidak dikenal.",
  },
  INVALID_CHECKPOINT_LABEL: {
    status: 400,
    message: "Label checkpoint harus diisi antara 2 hingga 80 karakter.",
  },
  INVALID_TEMPERATURE: {
    status: 400,
    message: "Suhu utama harus berada dalam rentang -40°C hingga +30°C.",
  },
  INVALID_SECONDARY_TEMPERATURE: {
    status: 400,
    message: "Suhu kompartemen kedua harus berada dalam rentang -40°C hingga +30°C.",
  },
  INVALID_COMPANY_NAME: {
    status: 400,
    message: "Nama perusahaan harus diisi antara 2 hingga 120 karakter.",
  },
  INVALID_CONTACT: {
    status: 400,
    message: "Kontak harus diisi antara 4 hingga 120 karakter.",
  },
  INVALID_ROUTE_CODE: {
    status: 400,
    message: "Kode koridor rute tidak valid.",
  },
  INVALID_TEMP_CLASS: {
    status: 400,
    message: "Kelas suhu harus Chilled, Frozen, atau Multi-Temp.",
  },
  INVALID_FREQUENCY: {
    status: 400,
    message: "Frekuensi pengiriman harus diisi antara 2 hingga 80 karakter.",
  },
  INVALID_CARGO_NOTES: {
    status: 400,
    message: "Catatan muatan maksimal 500 karakter.",
  },
  INVALID_ADMIN_NOTES: {
    status: 400,
    message: "Catatan operasional maksimal 500 karakter.",
  },
  INVALID_POD_NOTES: {
    status: 400,
    message: "Catatan serah terima maksimal 500 karakter.",
  },
  INVALID_LOG_NOTES: {
    status: 400,
    message: "Catatan log suhu maksimal 300 karakter.",
  },
  INVALID_MAINTENANCE_NOTES: {
    status: 400,
    message: "Catatan perawatan maksimal 500 karakter.",
  },
  INVALID_DRIVER_NOTES: {
    status: 400,
    message: "Catatan supir maksimal 500 karakter.",
  },
  SEEDED_SHIPMENT_PROTECTED: {
    status: 403,
    message: "Data pengiriman sampel tidak dapat dihapus.",
  },
  INVALID_TRACKING_ACCESS: {
    status: 401,
    message:
      "Kode pengiriman atau kode akses tidak valid, atau permintaan belum disetujui tim operasional.",
  },
  INVALID_DRIVER_CREDENTIALS: {
    status: 401,
    message: "Kode supir atau PIN tidak sesuai.",
  },
  DRIVER_SHIPMENT_FORBIDDEN: {
    status: 403,
    message: "Pengiriman ini bukan tugas yang ditetapkan untuk akun Anda.",
  },
  FLEET_CODE_EXISTS: {
    status: 409,
    message: "Kode unit armada tersebut sudah terdaftar.",
  },
  FLEET_IN_USE: {
    status: 409,
    message: "Unit armada sedang bertugas dan tidak dapat dihapus.",
  },
  FLEET_HAS_HISTORY: {
    status: 409,
    message:
      "Unit armada memiliki riwayat pengiriman sehingga tidak dapat dihapus.",
  },
  DRIVER_CODE_EXISTS: {
    status: 409,
    message: "Kode supir tersebut sudah terdaftar.",
  },
  DRIVER_IN_USE: {
    status: 409,
    message: "Supir sedang bertugas dan tidak dapat dihapus.",
  },
  DRIVER_HAS_HISTORY: {
    status: 409,
    message: "Supir memiliki riwayat pengiriman sehingga tidak dapat dihapus.",
  },
  INVALID_FLEET_CODE: {
    status: 400,
    message: "Kode unit armada harus antara 2 hingga 24 karakter.",
  },
  INVALID_DRIVER_CODE: {
    status: 400,
    message: "Kode supir harus antara 2 hingga 24 karakter.",
  },
  INVALID_DRIVER_PIN: {
    status: 400,
    message: "PIN aplikasi supir harus antara 4 hingga 12 karakter.",
  },
  ASSIGNMENTS_REQUIRED: {
    status: 400,
    message: "Minimal satu armada dengan sepasang supir wajib dipilih.",
  },
  PAIR_INCOMPLETE: {
    status: 400,
    message: "Setiap armada wajib dilengkapi 1 Supir Utama dan 1 Supir Pengganti.",
  },
  DUPLICATE_DRIVER_IN_PAIR: {
    status: 400,
    message: "Supir Utama dan Supir Pengganti pada satu armada harus berbeda.",
  },
  DUPLICATE_FLEET_IN_SHIPMENT: {
    status: 400,
    message: "Unit armada yang sama tidak boleh dipilih lebih dari sekali.",
  },
  DUPLICATE_DRIVER_IN_SHIPMENT: {
    status: 400,
    message: "Satu supir tidak boleh ditugaskan di dua armada berbeda dalam pengiriman yang sama.",
  },
  INVALID_MESSAGE: {
    status: 400,
    message: "Pesan harus berisi 1 hingga 800 karakter.",
  },
  INVALID_RATING: {
    status: 400,
    message: "Rating harus berupa angka 1 hingga 5.",
  },
  INVALID_FEEDBACK_COMMENT: {
    status: 400,
    message: "Catatan feedback maksimal 500 karakter.",
  },
  FEEDBACK_ONLY_COMPLETED: {
    status: 409,
    message: "Feedback hanya dapat dikirim setelah pengiriman berstatus Selesai.",
  },
  FEEDBACK_ALREADY_SUBMITTED: {
    status: 409,
    message: "Feedback untuk pengiriman ini sudah pernah dikirim.",
  },
  MESSAGE_NOT_FOUND: {
    status: 404,
    message: "Pesan tidak ditemukan atau sudah dihapus.",
  },
  MESSAGE_FORBIDDEN: {
    status: 403,
    message: "Anda hanya dapat mengubah atau menghapus pesan milik sendiri.",
  },
};

function mapRpcError(error: PostgrestErrorLike): RpcDomainError {
  const rawMessage = typeof error.message === "string" ? error.message.trim() : "";

  for (const [token, mapped] of Object.entries(TOKEN_ERROR_MAP)) {
    if (rawMessage.includes(token)) {
      return new RpcDomainError(mapped.status, token, mapped.message);
    }
  }

  if (error.code === "23505") {
    return new RpcDomainError(
      409,
      "RESOURCE_CONFLICT",
      "Unit armada atau supir sudah terikat pada pengiriman aktif lain.",
    );
  }

  if (error.code === "42501") {
    return new RpcDomainError(
      500,
      "RPC_AUTH_FAILED",
      "Otorisasi koneksi basis data server gagal.",
    );
  }

  if (error.code === "22P02" || error.code === "22023" || error.code === "23514") {
    return new RpcDomainError(
      400,
      "INVALID_PAYLOAD",
      "Data yang dikirimkan tidak memenuhi ketentuan validasi sistem.",
    );
  }

  return new RpcDomainError(
    500,
    "INTERNAL_DATABASE_ERROR",
    "Terjadi gangguan saat memproses data di server.",
  );
}

async function callRpc<T>(
  fnName: string,
  params: Record<string, unknown>,
): Promise<T> {
  const config = getServerSupabaseConfig();
  const client = createServerSupabaseClient(config);

  const { data, error } = await client.rpc(fnName, {
    p_rpc_secret: config.rpcSecret,
    ...params,
  });

  if (error) {
    throw mapRpcError(error);
  }

  return data as T;
}

export async function createQuoteRequest(
  input: CreateQuoteInput,
): Promise<CreateQuoteResult> {
  const created = await callRpc<Omit<CreateQuoteResult, "trackingUrl">>(
    "rpc_create_quote",
    {
      p_company_name: input.companyName,
      p_contact: input.contact,
      p_route_code: input.routeCode,
      p_temp_class: input.tempClass,
      p_frequency: input.frequency,
      p_cargo_notes: input.notes,
    },
  );

  return {
    ...created,
    trackingUrl: `/pantau/${created.trackingCode}`,
  };
}

export async function getPublicShipmentTracking(
  trackingCode: string,
): Promise<PublicShipmentTracking | null> {
  return callRpc<PublicShipmentTracking | null>("rpc_get_shipment_tracking", {
    p_tracking_code: trackingCode,
  });
}

export async function verifyClientTrackingAccess(
  trackingCode: string,
  accessCode: string,
): Promise<{ authorized: boolean; trackingCode: string; status: string }> {
  return callRpc<{
    authorized: boolean;
    trackingCode: string;
    status: string;
  }>("rpc_verify_client_tracking_access", {
    p_tracking_code: trackingCode,
    p_access_code: accessCode,
  });
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  return callRpc<AdminDashboardData>("rpc_get_admin_dashboard", {});
}

export async function approveAndAssignShipment(
  shipmentId: string,
  input: ApproveShipmentInput,
): Promise<AdminShipment> {
  return callRpc<AdminShipment>("rpc_approve_and_assign_shipment", {
    p_shipment_id: shipmentId,
    p_fleet_unit_id: input.fleetUnitId,
    p_driver_id: input.driverId,
    p_scheduled_departure: input.scheduledDeparture,
    p_estimated_arrival: input.estimatedArrival,
    p_estimated_tariff_idr: input.estimatedTariffIdr,
    p_admin_notes: input.adminNotes,
  });
}

export async function approveAndAssignMultiShipment(
  shipmentId: string,
  input: ApproveMultiShipmentInput,
): Promise<AdminShipment> {
  return callRpc<AdminShipment>("rpc_approve_and_assign_multi_shipment", {
    p_shipment_id: shipmentId,
    p_assignments: input.assignments,
    p_scheduled_departure: input.scheduledDeparture,
    p_estimated_arrival: input.estimatedArrival,
    p_estimated_tariff_idr: input.estimatedTariffIdr,
    p_admin_notes: input.adminNotes,
  });
}

export async function postClientMessage(
  trackingCode: string,
  message: string,
): Promise<ShipmentMessageRecord> {
  return callRpc<ShipmentMessageRecord>("rpc_post_client_message", {
    p_tracking_code: trackingCode,
    p_message: message,
  });
}

export async function postDriverMessage(
  driverId: string,
  shipmentId: string,
  message: string,
): Promise<ShipmentMessageRecord> {
  return callRpc<ShipmentMessageRecord>("rpc_post_driver_message", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
    p_message: message,
  });
}

export async function editClientMessage(
  trackingCode: string,
  messageId: string,
  message: string,
): Promise<ShipmentMessageRecord> {
  return callRpc<ShipmentMessageRecord>("rpc_edit_client_message", {
    p_tracking_code: trackingCode,
    p_message_id: messageId,
    p_message: message,
  });
}

export async function deleteClientMessage(
  trackingCode: string,
  messageId: string,
): Promise<{ deleted: boolean; id: string }> {
  return callRpc<{ deleted: boolean; id: string }>(
    "rpc_delete_client_message",
    {
      p_tracking_code: trackingCode,
      p_message_id: messageId,
    },
  );
}

export async function editDriverMessage(
  driverId: string,
  shipmentId: string,
  messageId: string,
  message: string,
): Promise<ShipmentMessageRecord> {
  return callRpc<ShipmentMessageRecord>("rpc_edit_driver_message", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
    p_message_id: messageId,
    p_message: message,
  });
}

export async function deleteDriverMessage(
  driverId: string,
  shipmentId: string,
  messageId: string,
): Promise<{ deleted: boolean; id: string }> {
  return callRpc<{ deleted: boolean; id: string }>(
    "rpc_delete_driver_message",
    {
      p_driver_id: driverId,
      p_shipment_id: shipmentId,
      p_message_id: messageId,
    },
  );
}

export async function markClientMessagesRead(
  trackingCode: string,
): Promise<number> {
  return callRpc<number>("rpc_mark_client_messages_read", {
    p_tracking_code: trackingCode,
  });
}

export async function markDriverMessagesRead(
  driverId: string,
  shipmentId: string,
): Promise<number> {
  return callRpc<number>("rpc_mark_driver_messages_read", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
  });
}

export async function submitClientFeedback(
  trackingCode: string,
  rating: number,
  comment: string,
): Promise<ClientFeedbackSummary> {
  return callRpc<ClientFeedbackSummary>("rpc_submit_client_feedback", {
    p_tracking_code: trackingCode,
    p_rating: rating,
    p_comment: comment,
  });
}

export async function submitDriverPeerFeedback(
  driverId: string,
  shipmentId: string,
  rating: number,
  comment: string,
): Promise<ShipmentFeedbackRecord> {
  return callRpc<ShipmentFeedbackRecord>("rpc_submit_driver_peer_feedback", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
    p_rating: rating,
    p_comment: comment,
  });
}

export async function rejectShipment(
  shipmentId: string,
  input: RejectShipmentInput,
): Promise<AdminShipment> {
  return callRpc<AdminShipment>("rpc_reject_shipment", {
    p_shipment_id: shipmentId,
    p_admin_notes: input.adminNotes,
  });
}

export async function updateShipmentStage(
  shipmentId: string,
  input: AdvanceStageInput,
): Promise<AdminShipment> {
  return callRpc<AdminShipment>("rpc_update_shipment_stage", {
    p_shipment_id: shipmentId,
    p_stage: input.stage,
    p_pod_received_by: input.podReceivedBy,
    p_pod_notes: input.podNotes,
  });
}

export async function logTemperatureCheckpoint(
  shipmentId: string,
  input: LogTemperatureInput,
): Promise<TemperatureLogRecord> {
  return callRpc<TemperatureLogRecord>("rpc_log_temperature_checkpoint", {
    p_shipment_id: shipmentId,
    p_checkpoint_label: input.checkpointLabel,
    p_temperature_c: input.temperatureC,
    p_secondary_temp_c: input.secondaryTempC,
    p_recorded_at: input.recordedAt,
    p_notes: input.notes,
  });
}

export async function updateFleetUnit(
  fleetUnitId: string,
  input: UpdateFleetUnitInput,
): Promise<FleetUnitRecord> {
  return callRpc<FleetUnitRecord>("rpc_update_fleet_unit", {
    p_fleet_unit_id: fleetUnitId,
    p_status: input.status ?? null,
    p_last_service_date: input.lastServiceDate ?? null,
    p_next_calibration_date: input.nextCalibrationDate ?? null,
    p_maintenance_notes: input.maintenanceNotes ?? null,
  });
}

export async function updateDriver(
  driverId: string,
  input: UpdateDriverInput,
): Promise<DriverRecord> {
  return callRpc<DriverRecord>("rpc_update_driver", {
    p_driver_id: driverId,
    p_status: input.status ?? null,
    p_notes: input.notes ?? null,
  });
}

export async function createFleetUnit(
  input: CreateFleetUnitInput,
): Promise<FleetUnitRecord> {
  return callRpc<FleetUnitRecord>("rpc_create_fleet_unit", {
    p_code: input.code,
    p_name: input.name,
    p_capacity_kg: input.capacityKg,
    p_volume_m3: input.volumeM3,
    p_pallet_capacity: input.palletCapacity,
    p_temp_range: input.tempRange,
    p_best_for: input.bestFor,
    p_last_service_date: input.lastServiceDate,
    p_next_calibration_date: input.nextCalibrationDate,
    p_maintenance_notes: input.maintenanceNotes,
  });
}

export async function deleteFleetUnit(
  fleetUnitId: string,
): Promise<{ deleted: boolean; id: string; code: string }> {
  return callRpc<{ deleted: boolean; id: string; code: string }>(
    "rpc_delete_fleet_unit",
    {
      p_fleet_unit_id: fleetUnitId,
    },
  );
}

export async function createDriver(
  input: CreateDriverInput,
): Promise<DriverRecord> {
  return callRpc<DriverRecord>("rpc_create_driver", {
    p_code: input.code,
    p_name: input.name,
    p_phone: input.phone,
    p_license_type: input.licenseType,
    p_home_hub: input.homeHub,
    p_access_pin: input.accessPin,
    p_notes: input.notes,
  });
}

export async function deleteDriver(
  driverId: string,
): Promise<{ deleted: boolean; id: string; code: string }> {
  return callRpc<{ deleted: boolean; id: string; code: string }>(
    "rpc_delete_driver",
    {
      p_driver_id: driverId,
    },
  );
}

export async function cleanupTestShipment(
  trackingCode: string,
): Promise<{ deleted: boolean; trackingCode: string }> {
  return callRpc<{ deleted: boolean; trackingCode: string }>(
    "rpc_cleanup_test_shipment",
    {
      p_tracking_code: trackingCode,
    },
  );
}

export async function driverLogin(
  driverCode: string,
  pin: string,
): Promise<DriverSessionInfo> {
  return callRpc<DriverSessionInfo>("rpc_driver_login", {
    p_driver_code: driverCode,
    p_pin: pin,
  });
}

export async function getDriverWorkspace(
  driverId: string,
): Promise<DriverWorkspaceData> {
  return callRpc<DriverWorkspaceData>("rpc_get_driver_workspace", {
    p_driver_id: driverId,
  });
}

export async function driverUpdateShipmentStage(
  driverId: string,
  shipmentId: string,
  input: AdvanceStageInput,
): Promise<DriverShipment> {
  return callRpc<DriverShipment>("rpc_driver_update_stage", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
    p_stage: input.stage,
    p_pod_received_by: input.podReceivedBy,
    p_pod_notes: input.podNotes,
  });
}

export async function driverLogTemperature(
  driverId: string,
  shipmentId: string,
  input: Omit<LogTemperatureInput, "recordedAt">,
): Promise<TemperatureLogRecord> {
  return callRpc<TemperatureLogRecord>("rpc_driver_log_temperature", {
    p_driver_id: driverId,
    p_shipment_id: shipmentId,
    p_checkpoint_label: input.checkpointLabel,
    p_temperature_c: input.temperatureC,
    p_secondary_temp_c: input.secondaryTempC,
    p_notes: input.notes,
  });
}
