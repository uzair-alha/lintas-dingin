export type TempClass = "Chilled" | "Frozen" | "Multi-Temp";

export type ShipmentStatus =
  | "Menunggu tinjauan"
  | "Disetujui"
  | "Selesai"
  | "Ditolak";

export type ShipmentStage =
  | "Pra-pendinginan"
  | "Muat"
  | "Dalam transit"
  | "Serah terima";

export type FleetStatus = "Tersedia" | "Bertugas" | "Perawatan";

export type DriverStatus = "Tersedia" | "Bertugas" | "Libur";

export const TEMP_CLASSES: readonly TempClass[] = [
  "Chilled",
  "Frozen",
  "Multi-Temp",
];

export const SHIPMENT_STATUSES: readonly ShipmentStatus[] = [
  "Menunggu tinjauan",
  "Disetujui",
  "Selesai",
  "Ditolak",
];

export const SHIPMENT_STAGES: readonly ShipmentStage[] = [
  "Pra-pendinginan",
  "Muat",
  "Dalam transit",
  "Serah terima",
];

export const FLEET_STATUSES: readonly FleetStatus[] = [
  "Tersedia",
  "Bertugas",
  "Perawatan",
];

export const DRIVER_STATUSES: readonly DriverStatus[] = [
  "Tersedia",
  "Bertugas",
  "Libur",
];

export interface TemperatureLogRecord {
  id: string;
  shipmentId: string;
  checkpointLabel: string;
  temperatureC: number;
  secondaryTempC: number | null;
  recordedAt: string;
  notes: string;
  createdAt: string;
}

export interface PublicFleetSummary {
  code: string;
  name: string;
  capacityKg: number;
  volumeM3: number;
  palletCapacity: number;
  tempRange: string;
}

export interface PublicDriverBrief {
  id: string;
  code: string;
  name: string;
  licenseType: string;
  homeHub: string;
  status: DriverStatus;
}

export interface ShipmentAssignmentRecord {
  id: string;
  fleetUnit: AssignedFleetSummary;
  driver: PublicDriverBrief;
  coDriver: PublicDriverBrief;
}

export interface AssignmentPairInput {
  fleetUnitId: string;
  driverId: string;
  coDriverId: string;
}

export type MessageSenderRole = "client" | "driver" | "co_driver" | "admin";

export interface ShipmentMessageRecord {
  id: string;
  shipmentId: string;
  senderRole: MessageSenderRole;
  senderName: string;
  senderDriverId: string | null;
  message: string;
  createdAt: string;
  updatedAt?: string | null;
  deletedAt?: string | null;
  readAt?: string | null;
  isEdited?: boolean;
  isDeleted?: boolean;
  isRead?: boolean;
}

export type FeedbackType = "client_service" | "driver_peer";

export interface ShipmentFeedbackRecord {
  id: string;
  shipmentId: string;
  feedbackType: FeedbackType;
  fromDriverId: string | null;
  toDriverId: string | null;
  authorName: string;
  targetName: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ClientFeedbackSummary {
  id: string;
  rating: number;
  comment: string;
  authorName: string;
  createdAt: string;
}

export interface PublicShipmentTracking {
  trackingCode: string;
  companyName: string;
  routeCode: string;
  tempClass: TempClass;
  frequency: string;
  cargoNotes: string;
  status: ShipmentStatus;
  stage: ShipmentStage | null;
  scheduledDeparture: string | null;
  estimatedArrival: string | null;
  estimatedTariffIdr: number | null;
  podReceivedBy: string | null;
  podNotes: string;
  podReceivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  fleetUnit: PublicFleetSummary | null;
  driverName: string | null;
  assignments?: ShipmentAssignmentRecord[];
  messages?: ShipmentMessageRecord[];
  clientFeedback?: ClientFeedbackSummary | null;
  temperatureLogs: TemperatureLogRecord[];
}

export interface AssignedFleetSummary extends PublicFleetSummary {
  id: string;
  status: FleetStatus;
}

export interface AssignedDriverSummary {
  id: string;
  code: string;
  name: string;
  phone: string;
  licenseType: string;
  homeHub: string;
  status: DriverStatus;
}

export interface AdminShipment {
  id: string;
  trackingCode: string;
  accessCode: string | null;
  companyName: string;
  contact: string;
  routeCode: string;
  tempClass: TempClass;
  frequency: string;
  cargoNotes: string;
  status: ShipmentStatus;
  stage: ShipmentStage | null;
  fleetUnitId: string | null;
  driverId: string | null;
  scheduledDeparture: string | null;
  estimatedArrival: string | null;
  estimatedTariffIdr: number | null;
  adminNotes: string;
  podReceivedBy: string | null;
  podNotes: string;
  podReceivedAt: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  fleetUnit: AssignedFleetSummary | null;
  driver: AssignedDriverSummary | null;
  assignments?: ShipmentAssignmentRecord[];
  messages?: ShipmentMessageRecord[];
  feedbacks?: ShipmentFeedbackRecord[];
  temperatureLogs: TemperatureLogRecord[];
}

export interface FleetUnitRecord {
  id: string;
  code: string;
  name: string;
  capacityKg: number;
  volumeM3: number;
  palletCapacity: number;
  tempRange: string;
  bestFor: string;
  status: FleetStatus;
  lastServiceDate: string;
  nextCalibrationDate: string;
  maintenanceNotes: string;
  activeShipmentCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DriverRecord {
  id: string;
  code: string;
  name: string;
  phone: string;
  licenseType: string;
  homeHub: string;
  status: DriverStatus;
  notes: string;
  activeShipmentCode: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminDashboardData {
  shipments: AdminShipment[];
  fleetUnits: FleetUnitRecord[];
  drivers: DriverRecord[];
}

export interface CreateQuoteInput {
  companyName: string;
  contact: string;
  routeCode: string;
  tempClass: TempClass;
  frequency: string;
  notes: string;
}

export interface CreateQuoteResult {
  id: string;
  trackingCode: string;
  status: ShipmentStatus;
  companyName: string;
  contact: string;
  routeCode: string;
  tempClass: TempClass;
  frequency: string;
  cargoNotes: string;
  trackingUrl: string;
  createdAt: string;
}

export interface ApproveShipmentInput {
  fleetUnitId: string;
  driverId: string;
  scheduledDeparture: string;
  estimatedArrival: string | null;
  estimatedTariffIdr: number;
  adminNotes: string;
}

export interface ApproveMultiShipmentInput {
  assignments: AssignmentPairInput[];
  scheduledDeparture: string;
  estimatedArrival: string | null;
  estimatedTariffIdr: number;
  adminNotes: string;
}

export interface RejectShipmentInput {
  adminNotes: string;
}

export interface AdvanceStageInput {
  stage: ShipmentStage;
  podReceivedBy: string | null;
  podNotes: string;
}

export interface LogTemperatureInput {
  checkpointLabel: string;
  temperatureC: number;
  secondaryTempC: number | null;
  recordedAt: string | null;
  notes: string;
}

export interface UpdateFleetUnitInput {
  status?: Exclude<FleetStatus, "Bertugas">;
  lastServiceDate?: string;
  nextCalibrationDate?: string;
  maintenanceNotes?: string;
}

export interface CreateFleetUnitInput {
  code: string;
  name: string;
  capacityKg: number;
  volumeM3: number;
  palletCapacity: number;
  tempRange: string;
  bestFor: string;
  lastServiceDate: string;
  nextCalibrationDate: string;
  maintenanceNotes: string;
}

export interface UpdateDriverInput {
  status?: Exclude<DriverStatus, "Bertugas">;
  notes?: string;
}

export interface CreateDriverInput {
  code: string;
  name: string;
  phone: string;
  licenseType: string;
  homeHub: string;
  accessPin: string;
  notes: string;
}

export interface NotificationTemplates {
  whatsappMessage: string;
  emailSubject: string;
  emailBody: string;
  portalPath: string;
  portalUrl: string;
}

export interface DriverSessionInfo {
  id: string;
  code: string;
  name: string;
  status: DriverStatus;
}

export type DriverShipment = Omit<AdminShipment, "accessCode" | "adminNotes">;

export interface DriverTeammateInfo {
  id: string;
  code: string;
  name: string;
  role: "Supir Utama" | "Supir Pengganti";
}

export interface DriverWorkspaceData {
  driver: {
    id: string;
    code: string;
    name: string;
    phone: string;
    licenseType: string;
    homeHub: string;
    status: DriverStatus;
  };
  myRole?: "Supir Utama" | "Supir Pengganti" | null;
  teammate?: DriverTeammateInfo | null;
  activeShipment: DriverShipment | null;
  latestCompletedShipment: DriverShipment | null;
}
