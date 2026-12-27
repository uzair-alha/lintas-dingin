import {
  SHIPMENT_STAGES,
  type AdvanceStageInput,
  type ApproveShipmentInput,
  type CreateDriverInput,
  type CreateFleetUnitInput,
  type CreateQuoteInput,
  type LogTemperatureInput,
  type RejectShipmentInput,
  type ShipmentStage,
  type TempClass,
  type UpdateDriverInput,
  type UpdateFleetUnitInput,
} from "@/types/coldchain";

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; code: string };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TRACKING_CODE_REGEX = /^LD-\d{4}-\d{4,}$/;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_DATETIME_REGEX =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(Z|([+-])(\d{2}):(\d{2}))$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function normalizeTrackingCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function isValidTrackingCode(code: string): boolean {
  return TRACKING_CODE_REGEX.test(normalizeTrackingCode(code));
}

export function normalizeTempClass(raw: unknown): TempClass | null {
  if (typeof raw !== "string") {
    return null;
  }
  const value = raw.trim();
  const lower = value.toLowerCase();
  if (lower === "chilled" || lower.startsWith("chilled (") || lower.startsWith("chilled ")) {
    return "Chilled";
  }
  if (lower === "frozen" || lower.startsWith("frozen (") || lower.startsWith("frozen ")) {
    return "Frozen";
  }
  if (
    lower === "multi-temp" ||
    lower.startsWith("multi-temp (") ||
    lower.startsWith("multi-temp ")
  ) {
    return "Multi-Temp";
  }
  return null;
}

export function parseIsoDate(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  const match = ISO_DATE_REGEX.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return trimmed;
}

export function parseIsoDateTime(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  const match = ISO_DATETIME_REGEX.exec(trimmed);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = match[6] ? Number(match[6]) : 0;

  if (hour > 23 || minute > 59 || second > 59) {
    return null;
  }
  if (match[7] !== "Z") {
    const tzHour = Number(match[9]);
    const tzMin = Number(match[10]);
    if (tzHour > 23 || tzMin > 59) {
      return null;
    }
  }

  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }

  const timestamp = Date.parse(trimmed);
  if (!Number.isFinite(timestamp)) {
    return null;
  }
  return new Date(timestamp).toISOString();
}

export function validateCreateQuoteInput(
  body: unknown,
): ValidationResult<CreateQuoteInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format permintaan tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const companyName =
    typeof body.companyName === "string" ? body.companyName.trim() : "";
  const contact = typeof body.contact === "string" ? body.contact.trim() : "";
  const routeCode =
    typeof body.routeCode === "string"
      ? body.routeCode.trim().toUpperCase()
      : "";
  const tempClass = normalizeTempClass(body.tempClass);
  const frequency =
    typeof body.frequency === "string" ? body.frequency.trim() : "";
  const rawNotes =
    typeof body.notes === "string"
      ? body.notes
      : typeof body.cargoNotes === "string"
        ? body.cargoNotes
        : "";
  const notes = rawNotes.trim();

  if (companyName.length < 2 || companyName.length > 120) {
    return {
      ok: false,
      error: "Nama perusahaan harus diisi antara 2 hingga 120 karakter.",
      code: "INVALID_COMPANY_NAME",
    };
  }
  if (contact.length < 4 || contact.length > 120) {
    return {
      ok: false,
      error: "Kontak email atau WhatsApp harus diisi minimal 4 karakter.",
      code: "INVALID_CONTACT",
    };
  }
  if (routeCode.length < 2 || routeCode.length > 32) {
    return {
      ok: false,
      error: "Koridor pengiriman tidak valid.",
      code: "INVALID_ROUTE_CODE",
    };
  }
  if (!tempClass) {
    return {
      ok: false,
      error: "Kelas suhu harus dipilih (Chilled, Frozen, atau Multi-Temp).",
      code: "INVALID_TEMP_CLASS",
    };
  }
  if (frequency.length < 2 || frequency.length > 80) {
    return {
      ok: false,
      error: "Estimasi frekuensi pengiriman harus diisi.",
      code: "INVALID_FREQUENCY",
    };
  }
  if (notes.length > 500) {
    return {
      ok: false,
      error: "Catatan muatan maksimal 500 karakter.",
      code: "INVALID_CARGO_NOTES",
    };
  }

  return {
    ok: true,
    data: {
      companyName,
      contact,
      routeCode,
      tempClass,
      frequency,
      notes,
    },
  };
}

export function validateApproveInput(
  body: unknown,
): ValidationResult<ApproveShipmentInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format penjadwalan tidak valid.",
      code: "INVALID_BODY",
    };
  }

  if (!isValidUuid(body.fleetUnitId)) {
    return {
      ok: false,
      error: "Unit armada yang dipilih tidak valid.",
      code: "INVALID_FLEET_ID",
    };
  }
  if (!isValidUuid(body.driverId)) {
    return {
      ok: false,
      error: "Supir yang dipilih tidak valid.",
      code: "INVALID_DRIVER_ID",
    };
  }

  const scheduledDeparture = parseIsoDateTime(body.scheduledDeparture);
  if (!scheduledDeparture) {
    return {
      ok: false,
      error: "Jadwal keberangkatan harus berupa format waktu ISO-8601 yang valid.",
      code: "INVALID_SCHEDULE",
    };
  }

  let estimatedArrival: string | null = null;
  if (
    body.estimatedArrival !== undefined &&
    body.estimatedArrival !== null &&
    body.estimatedArrival !== ""
  ) {
    const parsedArrival = parseIsoDateTime(body.estimatedArrival);
    if (!parsedArrival) {
      return {
        ok: false,
        error: "Estimasi waktu tiba harus berupa format waktu ISO-8601 yang valid.",
        code: "INVALID_SCHEDULE",
      };
    }
    if (Date.parse(parsedArrival) < Date.parse(scheduledDeparture)) {
      return {
        ok: false,
        error: "Estimasi tiba tidak boleh lebih awal dari jadwal keberangkatan.",
        code: "INVALID_SCHEDULE",
      };
    }
    estimatedArrival = parsedArrival;
  }

  const tariff = body.estimatedTariffIdr;
  if (
    typeof tariff !== "number" ||
    !Number.isFinite(tariff) ||
    !Number.isInteger(tariff) ||
    tariff < 0 ||
    tariff > 1_000_000_000
  ) {
    return {
      ok: false,
      error: "Estimasi tarif harus berupa bilangan bulat antara Rp 0 hingga Rp 1.000.000.000.",
      code: "INVALID_TARIFF",
    };
  }

  const adminNotes =
    typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";
  if (adminNotes.length > 500) {
    return {
      ok: false,
      error: "Catatan operasional maksimal 500 karakter.",
      code: "INVALID_ADMIN_NOTES",
    };
  }

  return {
    ok: true,
    data: {
      fleetUnitId: body.fleetUnitId.trim(),
      driverId: body.driverId.trim(),
      scheduledDeparture,
      estimatedArrival,
      estimatedTariffIdr: tariff,
      adminNotes,
    },
  };
}

export function validateRejectInput(
  body: unknown,
): ValidationResult<RejectShipmentInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format penolakan tidak valid.",
      code: "INVALID_BODY",
    };
  }
  const adminNotes =
    typeof body.adminNotes === "string" ? body.adminNotes.trim() : "";
  if (adminNotes.length > 500) {
    return {
      ok: false,
      error: "Catatan penolakan maksimal 500 karakter.",
      code: "INVALID_ADMIN_NOTES",
    };
  }
  return {
    ok: true,
    data: { adminNotes },
  };
}

export function validateAdvanceStageInput(
  body: unknown,
): ValidationResult<AdvanceStageInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format pembaruan tahap tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const stageRaw = typeof body.stage === "string" ? body.stage.trim() : "";
  if (!SHIPMENT_STAGES.includes(stageRaw as ShipmentStage)) {
    return {
      ok: false,
      error: "Tahap operasional tidak dikenal.",
      code: "INVALID_STAGE",
    };
  }
  const stage = stageRaw as ShipmentStage;

  const podReceivedByRaw =
    typeof body.podReceivedBy === "string" ? body.podReceivedBy.trim() : "";
  const podNotes =
    typeof body.podNotes === "string" ? body.podNotes.trim() : "";

  if (podNotes.length > 500) {
    return {
      ok: false,
      error: "Catatan serah terima maksimal 500 karakter.",
      code: "INVALID_POD_NOTES",
    };
  }

  if (stage === "Serah terima") {
    if (podReceivedByRaw.length < 2 || podReceivedByRaw.length > 120) {
      return {
        ok: false,
        error: "Nama penerima POD wajib diisi (2 hingga 120 karakter) saat serah terima.",
        code: "POD_RECIPIENT_REQUIRED",
      };
    }
  }

  return {
    ok: true,
    data: {
      stage,
      podReceivedBy: podReceivedByRaw.length > 0 ? podReceivedByRaw : null,
      podNotes,
    },
  };
}

export function validateLogTemperatureInput(
  body: unknown,
): ValidationResult<LogTemperatureInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format pencatatan suhu tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const checkpointLabel =
    typeof body.checkpointLabel === "string" ? body.checkpointLabel.trim() : "";
  if (checkpointLabel.length < 2 || checkpointLabel.length > 80) {
    return {
      ok: false,
      error: "Label checkpoint harus diisi antara 2 hingga 80 karakter.",
      code: "INVALID_CHECKPOINT_LABEL",
    };
  }

  const temperatureC = body.temperatureC;
  if (
    typeof temperatureC !== "number" ||
    !Number.isFinite(temperatureC) ||
    temperatureC < -40 ||
    temperatureC > 30
  ) {
    return {
      ok: false,
      error: "Suhu utama harus berada dalam rentang -40°C hingga +30°C.",
      code: "INVALID_TEMPERATURE",
    };
  }

  let secondaryTempC: number | null = null;
  if (body.secondaryTempC !== undefined && body.secondaryTempC !== null) {
    if (
      typeof body.secondaryTempC !== "number" ||
      !Number.isFinite(body.secondaryTempC) ||
      body.secondaryTempC < -40 ||
      body.secondaryTempC > 30
    ) {
      return {
        ok: false,
        error: "Suhu kompartemen kedua harus berada dalam rentang -40°C hingga +30°C.",
        code: "INVALID_SECONDARY_TEMPERATURE",
      };
    }
    secondaryTempC = Math.round(body.secondaryTempC * 100) / 100;
  }

  let recordedAt: string | null = null;
  if (
    body.recordedAt !== undefined &&
    body.recordedAt !== null &&
    body.recordedAt !== ""
  ) {
    const parsedRecordedAt = parseIsoDateTime(body.recordedAt);
    if (!parsedRecordedAt) {
      return {
        ok: false,
        error: "Waktu pencatatan suhu harus berupa format ISO-8601 yang valid.",
        code: "INVALID_RECORDED_AT",
      };
    }
    recordedAt = parsedRecordedAt;
  }

  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notes.length > 300) {
    return {
      ok: false,
      error: "Catatan suhu maksimal 300 karakter.",
      code: "INVALID_LOG_NOTES",
    };
  }

  return {
    ok: true,
    data: {
      checkpointLabel,
      temperatureC: Math.round(temperatureC * 100) / 100,
      secondaryTempC,
      recordedAt,
      notes,
    },
  };
}

export function validateUpdateFleetUnitInput(
  body: unknown,
): ValidationResult<UpdateFleetUnitInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format pembaruan armada tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const result: UpdateFleetUnitInput = {};

  if (body.status !== undefined) {
    if (body.status === "Bertugas") {
      return {
        ok: false,
        error: "Status Bertugas diatur otomatis oleh sistem penugasan pengiriman.",
        code: "MANUAL_BERTUGAS_FORBIDDEN",
      };
    }
    if (body.status !== "Tersedia" && body.status !== "Perawatan") {
      return {
        ok: false,
        error: "Status armada hanya dapat diubah ke Tersedia atau Perawatan.",
        code: "INVALID_FLEET_STATUS",
      };
    }
    result.status = body.status;
  }

  if (body.lastServiceDate !== undefined) {
    const parsed = parseIsoDate(body.lastServiceDate);
    if (!parsed) {
      return {
        ok: false,
        error: "Tanggal servis terakhir harus berformat YYYY-MM-DD.",
        code: "INVALID_SERVICE_DATE",
      };
    }
    result.lastServiceDate = parsed;
  }

  if (body.nextCalibrationDate !== undefined) {
    const parsed = parseIsoDate(body.nextCalibrationDate);
    if (!parsed) {
      return {
        ok: false,
        error: "Tanggal kalibrasi berikutnya harus berformat YYYY-MM-DD.",
        code: "INVALID_CALIBRATION_DATE",
      };
    }
    result.nextCalibrationDate = parsed;
  }

  if (body.maintenanceNotes !== undefined) {
    if (typeof body.maintenanceNotes !== "string") {
      return {
        ok: false,
        error: "Catatan perawatan harus berupa teks.",
        code: "INVALID_MAINTENANCE_NOTES",
      };
    }
    const notes = body.maintenanceNotes.trim();
    if (notes.length > 500) {
      return {
        ok: false,
        error: "Catatan perawatan maksimal 500 karakter.",
        code: "INVALID_MAINTENANCE_NOTES",
      };
    }
    result.maintenanceNotes = notes;
  }

  if (
    result.status === undefined &&
    result.lastServiceDate === undefined &&
    result.nextCalibrationDate === undefined &&
    result.maintenanceNotes === undefined
  ) {
    return {
      ok: false,
      error: "Minimal satu kolom pembaruan armada harus disertakan.",
      code: "EMPTY_UPDATE",
    };
  }

  return { ok: true, data: result };
}

export function validateUpdateDriverInput(
  body: unknown,
): ValidationResult<UpdateDriverInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format pembaruan data supir tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const result: UpdateDriverInput = {};

  if (body.status !== undefined) {
    if (body.status === "Bertugas") {
      return {
        ok: false,
        error: "Status Bertugas diatur otomatis oleh sistem penugasan pengiriman.",
        code: "MANUAL_BERTUGAS_FORBIDDEN",
      };
    }
    if (body.status !== "Tersedia" && body.status !== "Libur") {
      return {
        ok: false,
        error: "Status supir hanya dapat diubah ke Tersedia atau Libur.",
        code: "INVALID_DRIVER_STATUS",
      };
    }
    result.status = body.status;
  }

  if (body.notes !== undefined) {
    if (typeof body.notes !== "string") {
      return {
        ok: false,
        error: "Catatan supir harus berupa teks.",
        code: "INVALID_DRIVER_NOTES",
      };
    }
    const notes = body.notes.trim();
    if (notes.length > 500) {
      return {
        ok: false,
        error: "Catatan supir maksimal 500 karakter.",
        code: "INVALID_DRIVER_NOTES",
      };
    }
    result.notes = notes;
  }

  if (result.status === undefined && result.notes === undefined) {
    return {
      ok: false,
      error: "Minimal satu kolom pembaruan supir harus disertakan.",
      code: "EMPTY_UPDATE",
    };
  }

  return { ok: true, data: result };
}

export function validateCreateFleetUnitInput(
  body: unknown,
): ValidationResult<CreateFleetUnitInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format data unit armada tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const code =
    typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (code.length < 2 || code.length > 24) {
    return {
      ok: false,
      error: "Kode unit armada harus antara 2 hingga 24 karakter.",
      code: "INVALID_FLEET_CODE",
    };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return {
      ok: false,
      error: "Nama unit armada harus antara 2 hingga 80 karakter.",
      code: "INVALID_FLEET_NAME",
    };
  }

  const capacityKg = body.capacityKg;
  if (
    typeof capacityKg !== "number" ||
    !Number.isFinite(capacityKg) ||
    !Number.isInteger(capacityKg) ||
    capacityKg <= 0 ||
    capacityKg > 100000
  ) {
    return {
      ok: false,
      error: "Kapasitas muatan (kg) harus berupa bilangan bulat lebih dari 0.",
      code: "INVALID_FLEET_CAPACITY",
    };
  }

  const volumeM3 = body.volumeM3;
  if (
    typeof volumeM3 !== "number" ||
    !Number.isFinite(volumeM3) ||
    volumeM3 <= 0 ||
    volumeM3 > 500
  ) {
    return {
      ok: false,
      error: "Volume boks (m3) harus berupa angka lebih dari 0.",
      code: "INVALID_FLEET_VOLUME",
    };
  }

  const palletCapacity = body.palletCapacity;
  if (
    typeof palletCapacity !== "number" ||
    !Number.isFinite(palletCapacity) ||
    !Number.isInteger(palletCapacity) ||
    palletCapacity <= 0 ||
    palletCapacity > 100
  ) {
    return {
      ok: false,
      error: "Kapasitas palet harus berupa bilangan bulat lebih dari 0.",
      code: "INVALID_FLEET_PALLET",
    };
  }

  const tempRange =
    typeof body.tempRange === "string" ? body.tempRange.trim() : "";
  if (tempRange.length < 2 || tempRange.length > 60) {
    return {
      ok: false,
      error: "Rentang suhu harus antara 2 hingga 60 karakter.",
      code: "INVALID_TEMP_RANGE",
    };
  }

  const bestFor = typeof body.bestFor === "string" ? body.bestFor.trim() : "";
  if (bestFor.length < 2 || bestFor.length > 200) {
    return {
      ok: false,
      error: "Peruntukan muatan harus antara 2 hingga 200 karakter.",
      code: "INVALID_BEST_FOR",
    };
  }

  const lastServiceDate = parseIsoDate(body.lastServiceDate);
  if (!lastServiceDate) {
    return {
      ok: false,
      error: "Tanggal servis terakhir harus berformat YYYY-MM-DD.",
      code: "INVALID_SERVICE_DATE",
    };
  }

  const nextCalibrationDate = parseIsoDate(body.nextCalibrationDate);
  if (!nextCalibrationDate) {
    return {
      ok: false,
      error: "Tanggal kalibrasi berikutnya harus berformat YYYY-MM-DD.",
      code: "INVALID_CALIBRATION_DATE",
    };
  }

  const maintenanceNotes =
    typeof body.maintenanceNotes === "string"
      ? body.maintenanceNotes.trim()
      : "";
  if (maintenanceNotes.length > 500) {
    return {
      ok: false,
      error: "Catatan perawatan maksimal 500 karakter.",
      code: "INVALID_MAINTENANCE_NOTES",
    };
  }

  return {
    ok: true,
    data: {
      code,
      name,
      capacityKg,
      volumeM3: Math.round(volumeM3 * 10) / 10,
      palletCapacity,
      tempRange,
      bestFor,
      lastServiceDate,
      nextCalibrationDate,
      maintenanceNotes,
    },
  };
}

export function validateCreateDriverInput(
  body: unknown,
): ValidationResult<CreateDriverInput> {
  if (!isRecord(body)) {
    return {
      ok: false,
      error: "Format data supir tidak valid.",
      code: "INVALID_BODY",
    };
  }

  const code =
    typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (code.length < 2 || code.length > 24) {
    return {
      ok: false,
      error: "Kode supir harus antara 2 hingga 24 karakter.",
      code: "INVALID_DRIVER_CODE",
    };
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 2 || name.length > 80) {
    return {
      ok: false,
      error: "Nama lengkap supir harus antara 2 hingga 80 karakter.",
      code: "INVALID_DRIVER_NAME",
    };
  }

  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (phone.length < 6 || phone.length > 32) {
    return {
      ok: false,
      error: "Nomor telepon supir harus antara 6 hingga 32 karakter.",
      code: "INVALID_DRIVER_PHONE",
    };
  }

  const licenseType =
    typeof body.licenseType === "string" ? body.licenseType.trim() : "";
  if (licenseType.length < 2 || licenseType.length > 32) {
    return {
      ok: false,
      error: "Jenis SIM harus antara 2 hingga 32 karakter.",
      code: "INVALID_LICENSE_TYPE",
    };
  }

  const homeHub = typeof body.homeHub === "string" ? body.homeHub.trim() : "";
  if (homeHub.length < 2 || homeHub.length > 60) {
    return {
      ok: false,
      error: "Hub asal harus antara 2 hingga 60 karakter.",
      code: "INVALID_HOME_HUB",
    };
  }

  const accessPinRaw =
    typeof body.accessPin === "string" ? body.accessPin.trim() : "";
  const accessPin = accessPinRaw || "1234";
  if (accessPin.length < 4 || accessPin.length > 12) {
    return {
      ok: false,
      error: "PIN aplikasi supir harus antara 4 hingga 12 karakter.",
      code: "INVALID_DRIVER_PIN",
    };
  }

  const notes = typeof body.notes === "string" ? body.notes.trim() : "";
  if (notes.length > 500) {
    return {
      ok: false,
      error: "Catatan supir maksimal 500 karakter.",
      code: "INVALID_DRIVER_NOTES",
    };
  }

  return {
    ok: true,
    data: {
      code,
      name,
      phone,
      licenseType,
      homeHub,
      accessPin,
      notes,
    },
  };
}
