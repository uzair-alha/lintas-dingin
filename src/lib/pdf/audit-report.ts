import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type {
  AdminShipment,
  PublicShipmentTracking,
  TemperatureLogRecord,
} from "@/types/coldchain";

type AuditReportShipment = PublicShipmentTracking | AdminShipment;

function formatWib(iso: string | null): string {
  if (!iso) {
    return "Belum dijadwalkan";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return "Belum dijadwalkan";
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

function formatIdr(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) {
    return "Menunggu penetapan";
  }
  return `Rp ${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0,
  }).format(amount)}`;
}

function formatTemp(value: number): string {
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)} C`;
}

function getDriverName(shipment: AuditReportShipment): string {
  const assignments = shipment.assignments ?? [];
  if (assignments.length === 1) {
    const pair = assignments[0];
    return `${pair.driver.name} (Utama) & ${pair.coDriver.name} (Pengganti)`;
  }
  if (assignments.length > 1) {
    return assignments
      .map(
        (pair, i) =>
          `Armada ${i + 1} (${pair.fleetUnit.code}): ${pair.driver.name} & ${pair.coDriver.name}`,
      )
      .join("; ");
  }
  if ("driver" in shipment && shipment.driver?.name) {
    return `${shipment.driver.name} (${shipment.driver.code})`;
  }
  if ("driverName" in shipment && shipment.driverName) {
    return shipment.driverName;
  }
  return "Belum ditugaskan";
}

function getTempStats(logs: TemperatureLogRecord[]) {
  if (logs.length === 0) {
    return null;
  }
  const primary = logs.map((l) => l.temperatureC);
  const secondary = logs
    .map((l) => l.secondaryTempC)
    .filter((v): v is number => v !== null);

  return {
    count: logs.length,
    min: Math.min(...primary),
    max: Math.max(...primary),
    avg: primary.reduce((a, b) => a + b, 0) / primary.length,
    hasSecondary: secondary.length > 0,
    secMin: secondary.length > 0 ? Math.min(...secondary) : null,
    secMax: secondary.length > 0 ? Math.max(...secondary) : null,
    secAvg:
      secondary.length > 0
        ? secondary.reduce((a, b) => a + b, 0) / secondary.length
        : null,
  };
}

export function downloadShipmentAuditPdf(shipment: AuditReportShipment): void {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  const navy: [number, number, number] = [10, 34, 57];
  const glacier: [number, number, number] = [2, 132, 199];
  const stone: [number, number, number] = [244, 246, 248];
  const ink: [number, number, number] = [15, 23, 42];
  const muted: [number, number, number] = [100, 116, 139];
  const green: [number, number, number] = [22, 163, 74];

  // Header Banner (Maritime Navy)
  doc.setFillColor(...navy);
  doc.rect(0, 0, pageWidth, 34, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("Lintas Dingin", margin, 14);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(186, 230, 253);
  doc.text("Laporan Audit Suhu & Bukti Serah Terima (POD)", margin, 21.5);

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(shipment.trackingCode, pageWidth - margin, 14, { align: "right" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Dicetak: ${formatWib(new Date().toISOString())}`,
    pageWidth - margin,
    21.5,
    { align: "right" },
  );

  let y = 44;

  // Section: Ringkasan Pengiriman
  doc.setTextColor(...ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Ringkasan Pengiriman", margin, y);
  y += 3.5;

  const fleetText = shipment.fleetUnit
    ? `${shipment.fleetUnit.code} (${shipment.fleetUnit.name}, ${shipment.fleetUnit.tempRange})`
    : "Belum ditugaskan";

  const summaryRows: [string, string, string, string][] = [
    ["Perusahaan", shipment.companyName, "Status", shipment.status],
    [
      "Koridor Rute",
      shipment.routeCode,
      "Tahap Terkini",
      shipment.stage ?? "Belum dimulai",
    ],
    [
      "Kelas Suhu",
      shipment.tempClass,
      "Frekuensi",
      shipment.frequency,
    ],
    [
      "Jadwal Berangkat",
      formatWib(shipment.scheduledDeparture),
      "Estimasi Tiba",
      formatWib(shipment.estimatedArrival),
    ],
    [
      "Unit Armada",
      fleetText,
      "Supir Bertugas",
      getDriverName(shipment),
    ],
    [
      "Estimasi Tarif",
      formatIdr(shipment.estimatedTariffIdr),
      "Catatan Muatan",
      shipment.cargoNotes || "Tidak ada catatan",
    ],
  ];

  autoTable(doc, {
    startY: y,
    margin: { left: margin, right: margin },
    body: summaryRows,
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 8.8,
      cellPadding: { top: 2.8, bottom: 2.8, left: 3, right: 3 },
      textColor: ink,
      lineColor: [226, 232, 240],
      lineWidth: 0.2,
    },
    columnStyles: {
      0: { fontStyle: "bold", textColor: muted, cellWidth: 32, fillColor: stone },
      1: { cellWidth: (contentWidth - 64) / 2 },
      2: { fontStyle: "bold", textColor: muted, cellWidth: 32, fillColor: stone },
      3: { cellWidth: (contentWidth - 64) / 2 },
    },
  });

  y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 40;
  y += 9;

  // Section: Statistik Suhu Kabin
  const logs = shipment.temperatureLogs ?? [];
  const stats = getTempStats(logs);

  doc.setTextColor(...ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Statistik Suhu Kabin", margin, y);
  y += 4;

  if (stats) {
    const statBoxWidth = (contentWidth - 9) / 4;
    const boxes = [
      { label: "Total Checkpoint", value: `${stats.count} titik` },
      { label: "Suhu Minimum", value: formatTemp(stats.min) },
      { label: "Suhu Maksimum", value: formatTemp(stats.max) },
      { label: "Suhu Rata-rata", value: formatTemp(stats.avg) },
    ];

    boxes.forEach((box, idx) => {
      const bx = margin + idx * (statBoxWidth + 3);
      doc.setFillColor(...stone);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(bx, y, statBoxWidth, 17, 2, 2, "FD");

      doc.setTextColor(...muted);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.text(box.label, bx + 3.5, y + 6);

      doc.setTextColor(...navy);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11.5);
      doc.text(box.value, bx + 3.5, y + 13);
    });
    y += 22;

    if (stats.hasSecondary && stats.secMin !== null && stats.secMax !== null && stats.secAvg !== null) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(...glacier);
      doc.text(
        `Kompartemen kedua (Multi-Temp): Min ${formatTemp(stats.secMin)}, Maks ${formatTemp(stats.secMax)}, Rata-rata ${formatTemp(stats.secAvg)}`,
        margin,
        y,
      );
      y += 6;
    }
  } else {
    doc.setFillColor(...stone);
    doc.roundedRect(margin, y, contentWidth, 12, 2, 2, "F");
    doc.setTextColor(...muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Belum ada catatan suhu checkpoint untuk pengiriman ini.", margin + 4, y + 7.5);
    y += 18;
  }

  // Section: Riwayat Pencatatan Suhu
  y += 2;
  doc.setTextColor(...ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Riwayat Pencatatan Suhu", margin, y);
  y += 3.5;

  if (logs.length > 0) {
    const showSecondaryCol = logs.some((l) => l.secondaryTempC !== null);
    const head = showSecondaryCol
      ? [["Waktu (WIB)", "Lokasi / Checkpoint", "Zona 1", "Zona 2", "Catatan"]]
      : [["Waktu (WIB)", "Lokasi / Checkpoint", "Suhu Kabin", "Catatan"]];

    const body = logs.map((log) =>
      showSecondaryCol
        ? [
            formatWib(log.recordedAt),
            log.checkpointLabel,
            formatTemp(log.temperatureC),
            log.secondaryTempC !== null ? formatTemp(log.secondaryTempC) : "-",
            log.notes || "-",
          ]
        : [
            formatWib(log.recordedAt),
            log.checkpointLabel,
            formatTemp(log.temperatureC),
            log.notes || "-",
          ],
    );

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head,
      body,
      theme: "striped",
      headStyles: {
        fillColor: navy,
        textColor: [255, 255, 255],
        font: "helvetica",
        fontStyle: "bold",
        fontSize: 8.5,
      },
      styles: {
        font: "helvetica",
        fontSize: 8.5,
        cellPadding: { top: 2.6, bottom: 2.6, left: 3, right: 3 },
        textColor: ink,
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
    });

    y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 30;
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...muted);
    doc.text("Tidak ada baris riwayat suhu yang tercatat.", margin, y + 4);
    y += 10;
  }

  // Section: Bukti Serah Terima (POD)
  y += 10;
  if (y > pageHeight - 48) {
    doc.addPage();
    y = 20;
  }

  doc.setTextColor(...ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("Bukti Serah Terima (POD)", margin, y);
  y += 4;

  const hasPod = Boolean(shipment.podReceivedBy && shipment.podReceivedAt);
  if (hasPod) {
    doc.setFillColor(240, 253, 244);
    doc.setDrawColor(...green);
    doc.setLineWidth(0.35);
    doc.roundedRect(margin, y, contentWidth, 26, 2, 2, "FD");

    doc.setTextColor(21, 128, 61);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text("Status: Serah terima selesai dan terverifikasi", margin + 4, y + 7);

    doc.setTextColor(...ink);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      `Diterima oleh: ${shipment.podReceivedBy}`,
      margin + 4,
      y + 13.5,
    );
    doc.text(
      `Waktu terima: ${formatWib(shipment.podReceivedAt)}`,
      margin + 4,
      y + 19,
    );
    if (shipment.podNotes) {
      doc.setTextColor(...muted);
      doc.text(`Catatan POD: ${shipment.podNotes}`, margin + 4, y + 23.5);
    }
  } else {
    doc.setFillColor(...stone);
    doc.roundedRect(margin, y, contentWidth, 14, 2, 2, "F");
    doc.setTextColor(...muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text(
      "Pengiriman belum mencapai tahap serah terima (POD).",
      margin + 4,
      y + 8.5,
    );
  }

  // Footer with page numbers
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(margin, pageHeight - 13, pageWidth - margin, pageHeight - 13);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      "Lintas Dingin | Laporan Audit Operasional & Suhu Kabin",
      margin,
      pageHeight - 8,
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageWidth - margin, pageHeight - 8, {
      align: "right",
    });
  }

  doc.save(`Laporan-Audit-${shipment.trackingCode}.pdf`);
}
