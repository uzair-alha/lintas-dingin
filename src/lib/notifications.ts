import type { AdminShipment, NotificationTemplates } from "@/types/coldchain";

function formatWibDateTime(iso: string | null): string {
  if (!iso) {
    return "Menunggu penjadwalan";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Menunggu penjadwalan";
  }
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted.replace(".", ":")} WIB`;
}

function formatIdrTariff(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) {
    return "Sesuai kesepakatan operasional";
  }
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

export function buildShipmentNotifications(
  shipment: Pick<
    AdminShipment,
    | "trackingCode"
    | "accessCode"
    | "companyName"
    | "routeCode"
    | "tempClass"
    | "frequency"
    | "status"
    | "stage"
    | "scheduledDeparture"
    | "estimatedArrival"
    | "estimatedTariffIdr"
    | "adminNotes"
    | "fleetUnit"
    | "driver"
  >,
  origin?: string,
): NotificationTemplates {
  const portalPath = `/pantau/${encodeURIComponent(shipment.trackingCode)}`;
  const cleanOrigin = origin ? origin.trim().replace(/\/+$/, "") : "";
  const portalUrl = cleanOrigin ? `${cleanOrigin}${portalPath}` : portalPath;

  const fleetSummary = shipment.fleetUnit
    ? `${shipment.fleetUnit.code} (${shipment.fleetUnit.name}, ${shipment.fleetUnit.tempRange})`
    : "Belum ditetapkan";
  const driverSummary = shipment.driver
    ? `${shipment.driver.name} (${shipment.driver.phone})`
    : "Belum ditetapkan";
  const departureText = formatWibDateTime(shipment.scheduledDeparture);
  const arrivalText = shipment.estimatedArrival
    ? formatWibDateTime(shipment.estimatedArrival)
    : "Menyesuaikan kondisi rute";
  const tariffText = formatIdrTariff(shipment.estimatedTariffIdr);
  const notesLine = shipment.adminNotes.trim()
    ? `Catatan operasional: ${shipment.adminNotes.trim()}`
    : null;

  const accessLine = shipment.accessCode
    ? `Kode akses klien: ${shipment.accessCode}`
    : null;

  const whatsappLines = [
    `Halo tim ${shipment.companyName},`,
    `Permintaan armada berpendingin Lintas Dingin dengan kode ${shipment.trackingCode} telah disetujui dan dijadwalkan.`,
    "",
    `Koridor: ${shipment.routeCode}`,
    `Kelas suhu: ${shipment.tempClass}`,
    `Unit armada: ${fleetSummary}`,
    `Supir bertugas: ${driverSummary}`,
    `Jadwal berangkat: ${departureText}`,
    `Estimasi tiba: ${arrivalText}`,
    `Estimasi tarif: ${tariffText}`,
    ...(notesLine ? [notesLine] : []),
    "",
    `Masuk ke portal pantau untuk melihat progres armada dan log suhu kabin:`,
    portalUrl,
    `Kode pengiriman: ${shipment.trackingCode}`,
    ...(accessLine ? [accessLine] : []),
    "",
    "Terima kasih,",
    "Tim Operasional Lintas Dingin",
  ];

  const emailSubject = `Konfirmasi Penjadwalan Lintas Dingin ${shipment.trackingCode} (${shipment.routeCode})`;

  const emailLines = [
    `Kepada Yth. Tim Operasional ${shipment.companyName},`,
    "",
    `Bersama ini kami informasikan bahwa permintaan pengiriman berpendingin Anda dengan kode ${shipment.trackingCode} telah disetujui oleh tim dispatch Lintas Dingin.`,
    "",
    "Rincian Penugasan Armada:",
    `- Kode Pengiriman: ${shipment.trackingCode}`,
    `- Koridor Rute: ${shipment.routeCode}`,
    `- Kelas Suhu: ${shipment.tempClass}`,
    `- Frekuensi: ${shipment.frequency}`,
    `- Unit Armada: ${fleetSummary}`,
    `- Supir Bertugas: ${driverSummary}`,
    `- Jadwal Keberangkatan: ${departureText}`,
    `- Estimasi Kedatangan: ${arrivalText}`,
    `- Estimasi Tarif: ${tariffText}`,
    ...(notesLine ? [`- ${notesLine}`] : []),
    "",
    "Pemantauan Perjalanan dan Audit Suhu:",
    `Anda dapat memantau progres tahapan pengiriman (Pra-pendinginan, Muat, Dalam transit, Serah terima) serta catatan suhu kabin melalui portal klien menggunakan kode pengiriman dan kode akses privat berikut:`,
    `- Tautan Portal: ${portalUrl}`,
    `- Kode Pengiriman: ${shipment.trackingCode}`,
    ...(shipment.accessCode
      ? [`- Kode Akses Klien: ${shipment.accessCode}`]
      : []),
    "",
    "Hormat kami,",
    "Operasional Lintas Dingin",
  ];

  return {
    whatsappMessage: whatsappLines.join("\n"),
    emailSubject,
    emailBody: emailLines.join("\n"),
    portalPath,
    portalUrl,
  };
}
