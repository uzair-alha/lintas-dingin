export type TempClassId = "chilled" | "frozen" | "dual";

export interface TempRangeBar {
  leftPct: number;
  widthPct: number;
}

export interface TempProfile {
  id: TempClassId;
  label: string;
  range: string;
  target: string;
  bars: TempRangeBar[];
  preCool: string;
  cargo: string;
  fleet: string;
  sensor: string;
  sla: string;
  corridorSample: string;
  checkpoints: { label: string; temp: string; time: string }[];
}

// Linear scale: -25°C (0%) to +15°C (100%), span = 40°C
// Ticks: -25°C (0%), -15°C (25%), -5°C (50%), +5°C (75%), +15°C (100%)
export const TEMP_PROFILES: TempProfile[] = [
  {
    id: "chilled",
    label: "Chilled",
    range: "+2°C s.d. +4°C",
    target: "+3.0°C",
    bars: [{ leftPct: 67.5, widthPct: 5 }],
    preCool: "45 mnt sebelum muat",
    cargo: "Susu segar, keju, sayuran hidroponik, buah potong, bumbu siap olah",
    fleet: "Blind Van / CDE Reefer",
    sensor: "Logger digital, interval 5 menit",
    sla: "Toleransi ±1.0°C selama transit",
    corridorSample: "JKT → BDG · 3.5 jam",
    checkpoints: [
      { label: "Muat gudang", temp: "+3.2°C", time: "04:30" },
      { label: "Cikarang", temp: "+3.0°C", time: "05:40" },
      { label: "Purwakarta", temp: "+2.9°C", time: "06:55" },
      { label: "Serah terima", temp: "+3.1°C", time: "08:00" },
    ],
  },
  {
    id: "frozen",
    label: "Frozen",
    range: "-18°C s.d. -22°C",
    target: "-19.5°C",
    bars: [{ leftPct: 7.5, widthPct: 10 }],
    preCool: "90 mnt sebelum muat",
    cargo: "Daging sapi & unggas beku, seafood, es krim, adonan bakeri, kentang olahan",
    fleet: "CDD Long / Fuso Reefer",
    sensor: "Dual-probe logger, alarm deviasi otomatis",
    sla: "Toleransi ±1.5°C selama transit",
    corridorSample: "JKT → SBY · 14 jam",
    checkpoints: [
      { label: "Muat gudang", temp: "-19.8°C", time: "20:00" },
      { label: "Cirebon", temp: "-19.4°C", time: "23:15" },
      { label: "Semarang", temp: "-19.6°C", time: "03:40" },
      { label: "Serah terima", temp: "-19.2°C", time: "10:00" },
    ],
  },
  {
    id: "dual",
    label: "Multi-Temp",
    range: "-18°C & +4°C",
    target: "2 Zona",
    bars: [
      { leftPct: 7.5, widthPct: 10 },
      { leftPct: 67.5, widthPct: 5 },
    ],
    preCool: "90 mnt sebelum muat",
    cargo: "Pengiriman gabungan restoran: bahan beku + produk segar dalam satu ritase",
    fleet: "CDD / Fuso Sekat Ganda",
    sensor: "Sensor terpisah per kompartemen",
    sla: "Isolasi sekat termal 80 mm",
    corridorSample: "SBY → DPS · 11 jam",
    checkpoints: [
      { label: "Muat Surabaya", temp: "-19°/+3°", time: "19:00" },
      { label: "Probolinggo", temp: "-18.8°/+3.2°", time: "22:00" },
      { label: "Gilimanuk", temp: "-19.1°/+3.0°", time: "02:30" },
      { label: "Serah terima", temp: "-18.9°/+3.1°", time: "06:00" },
    ],
  },
];

export interface FleetUnit {
  code: string;
  name: string;
  capacity: string;
  volume: string;
  pallet: string;
  tempRange: string;
  bestFor: string;
}

export const FLEET_UNITS: FleetUnit[] = [
  {
    code: "LD-V01",
    name: "Blind Van Reefer",
    capacity: "1.000 kg",
    volume: "4.5 m³",
    pallet: "2 palet",
    tempRange: "-10°C s.d. +8°C",
    bestFor: "Pengiriman dalam kota, kafe, dan gerai ritel",
  },
  {
    code: "LD-C04",
    name: "CDE Engkel Reefer",
    capacity: "2.200 kg",
    volume: "10.5 m³",
    pallet: "4 palet",
    tempRange: "-20°C s.d. +8°C",
    bestFor: "Restoran berjaringan dan distribusi antar kota dekat",
  },
  {
    code: "LD-D06",
    name: "CDD Long Reefer",
    capacity: "4.500 kg",
    volume: "18.0 m³",
    pallet: "8 palet",
    tempRange: "-22°C s.d. +8°C",
    bestFor: "Suplai regional lintas provinsi dan kargo beku",
  },
  {
    code: "LD-F08",
    name: "Fuso Wingbox / Dual-Zone",
    capacity: "8.000 kg",
    volume: "32.0 m³",
    pallet: "14 palet",
    tempRange: "-22°C & +4°C",
    bestFor: "Konsolidasi pabrik, distributor nasional, multi-suhu",
  },
];

export type CorridorRegion = "Semua" | "Jawa" | "Sumatera" | "Bali";

export interface CorridorRoute {
  code: string;
  origin: string;
  destination: string;
  region: Exclude<CorridorRegion, "Semua">;
  transit: string;
  schedule: string;
  classes: string[];
  mode: "Harian" | "Terjadwal";
}

export const CORRIDOR_ROUTES: CorridorRoute[] = [
  {
    code: "JKT-BDG",
    origin: "Jakarta",
    destination: "Bandung",
    region: "Jawa",
    transit: "3.5-4.5 jam",
    schedule: "04:00 & 14:00 WIB",
    classes: ["Chilled", "Frozen"],
    mode: "Harian",
  },
  {
    code: "JKT-SMG",
    origin: "Jakarta",
    destination: "Semarang",
    region: "Jawa",
    transit: "7-9 jam",
    schedule: "21:00 WIB",
    classes: ["Chilled", "Frozen", "Multi-Temp"],
    mode: "Harian",
  },
  {
    code: "JKT-SBY",
    origin: "Jakarta",
    destination: "Surabaya",
    region: "Jawa",
    transit: "13-15 jam",
    schedule: "19:00 & 20:30 WIB",
    classes: ["Frozen", "Multi-Temp"],
    mode: "Harian",
  },
  {
    code: "SBY-DPS",
    origin: "Surabaya",
    destination: "Denpasar",
    region: "Bali",
    transit: "10-12 jam",
    schedule: "19:00 WIB",
    classes: ["Chilled", "Frozen", "Multi-Temp"],
    mode: "Harian",
  },
  {
    code: "JKT-BDL",
    origin: "Jakarta",
    destination: "Lampung",
    region: "Sumatera",
    transit: "8-10 jam",
    schedule: "Sen, Rab, Jum",
    classes: ["Frozen", "Chilled"],
    mode: "Terjadwal",
  },
  {
    code: "JKT-PLM",
    origin: "Jakarta",
    destination: "Palembang",
    region: "Sumatera",
    transit: "14-18 jam",
    schedule: "Sel, Kam, Sab",
    classes: ["Frozen", "Multi-Temp"],
    mode: "Terjadwal",
  },
  {
    code: "JKT-MDN",
    origin: "Jakarta",
    destination: "Medan",
    region: "Sumatera",
    transit: "48-56 jam",
    schedule: "Rab & Sab",
    classes: ["Frozen"],
    mode: "Terjadwal",
  },
  {
    code: "BDG-YGY",
    origin: "Bandung",
    destination: "Yogyakarta",
    region: "Jawa",
    transit: "8-10 jam",
    schedule: "Sen, Rab, Jum",
    classes: ["Chilled", "Frozen"],
    mode: "Terjadwal",
  },
];

export const PROCESS_STEPS = [
  {
    step: "01",
    title: "Profiling muatan",
    desc: "Tentukan jenis komoditas, kelas suhu, berat bersih, dan titik bongkar agar unit armada dan sekat termal tepat.",
  },
  {
    step: "02",
    title: "Pra-pendinginan & muat",
    desc: "Kabin didinginkan sesuai target 45–90 menit sebelum pintu dibuka. Pencatatan suhu awal dilakukan bersama tim gudang.",
  },
  {
    step: "03",
    title: "Transit terpantau",
    desc: "Data logger mencatat suhu setiap 5 menit sepanjang perjalanan. Deviasi di luar batas langsung diteruskan ke tim operasional.",
  },
  {
    step: "04",
    title: "Serah terima & log suhu",
    desc: "Pengiriman ditutup dengan bukti terima digital (POD) dan lampiran grafik riwayat suhu sebagai arsip audit mutu.",
  },
];
