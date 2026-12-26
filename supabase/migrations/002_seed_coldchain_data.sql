-- Lintas Dingin idempotent operational seed data

INSERT INTO public.fleet_units (
  id,
  code,
  name,
  capacity_kg,
  volume_m3,
  pallet_capacity,
  temp_range,
  best_for,
  status,
  last_service_date,
  next_calibration_date,
  maintenance_notes
) VALUES
  (
    '10000000-0000-4000-8000-000000000001',
    'LD-V01',
    'Blind Van Reefer',
    1000,
    4.5,
    2,
    '-10°C s.d. +8°C',
    'Pengiriman dalam kota, kafe, dan gerai ritel',
    'Tersedia',
    DATE '2026-11-18',
    DATE '2027-02-18',
    'Unit siap operasi, kompresor dalam kondisi optimal.'
  ),
  (
    '10000000-0000-4000-8000-000000000002',
    'LD-V02',
    'Blind Van Reefer',
    1000,
    4.5,
    2,
    '-10°C s.d. +8°C',
    'Pengiriman dalam kota, kafe, dan gerai ritel',
    'Tersedia',
    DATE '2026-12-01',
    DATE '2027-03-01',
    'Kalibrasi sensor kabin selesai tanpa deviasi.'
  ),
  (
    '10000000-0000-4000-8000-000000000003',
    'LD-C04',
    'CDE Engkel Reefer',
    2200,
    10.5,
    4,
    '-20°C s.d. +8°C',
    'Restoran berjaringan dan distribusi antar kota dekat',
    'Bertugas',
    DATE '2026-11-10',
    DATE '2027-02-10',
    'Sedang bertugas pada koridor SBY-DPS.'
  ),
  (
    '10000000-0000-4000-8000-000000000004',
    'LD-C05',
    'CDE Engkel Reefer',
    2200,
    10.5,
    4,
    '-20°C s.d. +8°C',
    'Restoran berjaringan dan distribusi antar kota dekat',
    'Bertugas',
    DATE '2026-11-22',
    DATE '2027-02-22',
    'Sedang bertugas pada koridor JKT-SMG.'
  ),
  (
    '10000000-0000-4000-8000-000000000005',
    'LD-D06',
    'CDD Long Reefer',
    4500,
    18.0,
    8,
    '-22°C s.d. +8°C',
    'Suplai regional lintas provinsi dan kargo beku',
    'Bertugas',
    DATE '2026-11-25',
    DATE '2027-02-25',
    'Sedang bertugas pada koridor JKT-SBY.'
  ),
  (
    '10000000-0000-4000-8000-000000000006',
    'LD-F08',
    'Fuso Wingbox / Dual-Zone',
    8000,
    32.0,
    14,
    '-22°C & +4°C',
    'Konsolidasi pabrik, distributor nasional, multi-suhu',
    'Perawatan',
    DATE '2026-12-10',
    DATE '2027-01-15',
    'Kalibrasi sensor ganda dan servis kondensor terjadwal.'
  )
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.drivers (
  id,
  code,
  name,
  phone,
  license_type,
  home_hub,
  status,
  notes
) VALUES
  (
    '20000000-0000-4000-8000-000000000001',
    'DRV-01',
    'Hendra Wijaya',
    '+62 812-8801-1101',
    'SIM B1',
    'Jakarta Timur',
    'Tersedia',
    'Berpengalaman rute Jabodetabek dan Bandung.'
  ),
  (
    '20000000-0000-4000-8000-000000000002',
    'DRV-02',
    'Agus Santoso',
    '+62 813-8801-1102',
    'SIM B1 Umum',
    'Jakarta Timur',
    'Bertugas',
    'Spesialis koridor Pantura dan Surabaya.'
  ),
  (
    '20000000-0000-4000-8000-000000000003',
    'DRV-03',
    'Budi Prasetyo',
    '+62 812-8801-1103',
    'SIM B1 Umum',
    'Bandung',
    'Bertugas',
    'Menangani ritase Jawa Tengah dan Jawa Barat.'
  ),
  (
    '20000000-0000-4000-8000-000000000004',
    'DRV-04',
    'Rizky Pratama',
    '+62 815-8801-1104',
    'SIM B1',
    'Surabaya',
    'Bertugas',
    'Penugasan penyeberangan Ketapang dan Bali.'
  ),
  (
    '20000000-0000-4000-8000-000000000005',
    'DRV-05',
    'Dedi Kurniawan',
    '+62 811-8801-1105',
    'SIM B2 Umum',
    'Jakarta Timur',
    'Tersedia',
    'Tersertifikasi unit Wingbox dan multi-suhu.'
  ),
  (
    '20000000-0000-4000-8000-000000000006',
    'DRV-06',
    'Slamet Riyadi',
    '+62 817-8801-1106',
    'SIM B1 Umum',
    'Surabaya',
    'Libur',
    'Jadwal istirahat wajib pasca ritase antar provinsi.'
  )
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.shipments (
  id,
  tracking_code,
  company_name,
  contact,
  route_code,
  temp_class,
  frequency,
  cargo_notes,
  status,
  stage,
  fleet_unit_id,
  driver_id,
  scheduled_departure,
  estimated_arrival,
  estimated_tariff_idr,
  admin_notes,
  pod_received_by,
  pod_notes,
  pod_received_at,
  approved_at,
  created_at,
  updated_at
) VALUES
  (
    '30000000-0000-4000-8000-000000000039',
    'LD-2026-0039',
    'PT Boga Segar Sejahtera',
    'operasional@bogasegar.co.id',
    'JKT-BDG',
    'Chilled',
    'Rutin harian (kontrak B2B)',
    'Susu pasteurisasi kemasan 1 liter, 2 palet standar, bongkar pukul 08:00 WIB.',
    'Selesai',
    'Serah terima',
    '10000000-0000-4000-8000-000000000001',
    '20000000-0000-4000-8000-000000000001',
    TIMESTAMPTZ '2026-12-23 04:30:00+07',
    TIMESTAMPTZ '2026-12-23 08:00:00+07',
    2650000,
    'Unit LD-V01 pra-pendinginan 45 menit sebelum muat.',
    'Ibu Ratna (Kepala Gudang Bandung)',
    'Segel pintu kabin utuh, suhu rata-rata +3.0 C diterima baik.',
    TIMESTAMPTZ '2026-12-23 08:05:00+07',
    TIMESTAMPTZ '2026-12-22 18:15:00+07',
    TIMESTAMPTZ '2026-12-22 15:00:00+07',
    TIMESTAMPTZ '2026-12-23 08:05:00+07'
  ),
  (
    '30000000-0000-4000-8000-000000000040',
    'LD-2026-0040',
    'CV Laut Nusantara',
    '+62 812-9400-2211',
    'JKT-SMG',
    'Frozen',
    'Mingguan (1-3 rit)',
    'Fillet kakap merah dan udang kupas beku, total 1.800 kg.',
    'Disetujui',
    'Muat',
    '10000000-0000-4000-8000-000000000004',
    '20000000-0000-4000-8000-000000000003',
    TIMESTAMPTZ '2026-12-25 21:00:00+07',
    TIMESTAMPTZ '2026-12-26 05:30:00+07',
    5200000,
    'Pastikan suhu kabin di bawah -19 C sebelum tirai dermaga dibuka.',
    NULL,
    '',
    NULL,
    TIMESTAMPTZ '2026-12-25 14:20:00+07',
    TIMESTAMPTZ '2026-12-25 11:30:00+07',
    TIMESTAMPTZ '2026-12-25 20:15:00+07'
  ),
  (
    '30000000-0000-4000-8000-000000000041',
    'LD-2026-0041',
    'PT Sumber Pangan Nusantara',
    'logistik@sumberpangan.co.id',
    'JKT-SBY',
    'Frozen',
    'Rutin harian (kontrak B2B)',
    'Daging sapi olahan dan kentang beku, 8 palet penuh 3.900 kg.',
    'Disetujui',
    'Dalam transit',
    '10000000-0000-4000-8000-000000000005',
    '20000000-0000-4000-8000-000000000002',
    TIMESTAMPTZ '2026-12-25 19:00:00+07',
    TIMESTAMPTZ '2026-12-26 09:00:00+07',
    7800000,
    'Koridor prioritas tol Trans-Jawa dengan dua titik checkpoint Pantura.',
    NULL,
    '',
    NULL,
    TIMESTAMPTZ '2026-12-25 12:10:00+07',
    TIMESTAMPTZ '2026-12-25 09:00:00+07',
    TIMESTAMPTZ '2026-12-26 03:40:00+07'
  ),
  (
    '30000000-0000-4000-8000-000000000042',
    'LD-2026-0042',
    'Restoran Saji Rasa',
    '+62 811-3344-5566',
    'SBY-DPS',
    'Chilled',
    'Mingguan (1-3 rit)',
    'Sayuran hidroponik, saus segar, dan keju olahan untuk 6 gerai Bali.',
    'Disetujui',
    'Pra-pendinginan',
    '10000000-0000-4000-8000-000000000003',
    '20000000-0000-4000-8000-000000000004',
    TIMESTAMPTZ '2026-12-26 19:00:00+07',
    TIMESTAMPTZ '2026-12-27 05:30:00+07',
    4900000,
    'Pra-pendinginan kabin LD-C04 ditargetkan stabil di +3.0 C.',
    NULL,
    '',
    NULL,
    TIMESTAMPTZ '2026-12-26 07:30:00+07',
    TIMESTAMPTZ '2026-12-26 06:00:00+07',
    TIMESTAMPTZ '2026-12-26 07:30:00+07'
  ),
  (
    '30000000-0000-4000-8000-000000000043',
    'LD-2026-0043',
    'PT Dapur Ritel Mandiri',
    'supply@dapurritel.id',
    'JKT-SBY',
    'Multi-Temp',
    'Mingguan (1-3 rit)',
    'Gabungan daging beku (-18 C) 2.500 kg dan produk susu segar (+4 C) 1.200 kg.',
    'Menunggu tinjauan',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    '',
    NULL,
    '',
    NULL,
    NULL,
    TIMESTAMPTZ '2026-12-26 08:15:00+07',
    TIMESTAMPTZ '2026-12-26 08:15:00+07'
  ),
  (
    '30000000-0000-4000-8000-000000000044',
    'LD-2026-0044',
    'Koperasi Susu Lembang',
    '+62 813-2209-7788',
    'BDG-YGY',
    'Chilled',
    'Sekali kirim (spot shipment)',
    'Susu segar dan yoghurt kemasan botol, estimasi 900 kg, minta bongkar pagi.',
    'Menunggu tinjauan',
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    NULL,
    '',
    NULL,
    '',
    NULL,
    NULL,
    TIMESTAMPTZ '2026-12-26 09:00:00+07',
    TIMESTAMPTZ '2026-12-26 09:00:00+07'
  )
ON CONFLICT (tracking_code) DO NOTHING;

INSERT INTO public.temperature_logs (
  id,
  shipment_id,
  checkpoint_label,
  temperature_c,
  secondary_temp_c,
  recorded_at,
  notes
) VALUES
  -- LD-2026-0039 (Selesai)
  (
    '40000000-0000-4000-8000-000000000001',
    '30000000-0000-4000-8000-000000000039',
    'Muat gudang Jakarta Timur',
    3.20,
    NULL,
    TIMESTAMPTZ '2026-12-23 04:30:00+07',
    'Pintu kabin ditutup, suhu awal sesuai target Chilled.'
  ),
  (
    '40000000-0000-4000-8000-000000000002',
    '30000000-0000-4000-8000-000000000039',
    'Checkpoint Cikarang',
    3.00,
    NULL,
    TIMESTAMPTZ '2026-12-23 05:40:00+07',
    'Arus lalu lintas lancar, kompresor stabil.'
  ),
  (
    '40000000-0000-4000-8000-000000000003',
    '30000000-0000-4000-8000-000000000039',
    'Checkpoint Purwakarta',
    2.90,
    NULL,
    TIMESTAMPTZ '2026-12-23 06:55:00+07',
    'Tidak ada deviasi suhu saat tanjakan Cipularang.'
  ),
  (
    '40000000-0000-4000-8000-000000000004',
    '30000000-0000-4000-8000-000000000039',
    'Serah terima Bandung',
    3.10,
    NULL,
    TIMESTAMPTZ '2026-12-23 08:00:00+07',
    'Diterima tim gudang tujuan dengan berita acara POD.'
  ),
  -- LD-2026-0040 (Muat)
  (
    '40000000-0000-4000-8000-000000000005',
    '30000000-0000-4000-8000-000000000040',
    'Pra-pendinginan Depo Jakarta',
    -19.60,
    NULL,
    TIMESTAMPTZ '2026-12-25 19:30:00+07',
    'Pra-pendinginan 90 menit tercapai sebelum muat.'
  ),
  (
    '40000000-0000-4000-8000-000000000006',
    '30000000-0000-4000-8000-000000000040',
    'Muat dermaga cold storage',
    -19.30,
    NULL,
    TIMESTAMPTZ '2026-12-25 20:15:00+07',
    'Loading selesai, segel pengaman terpasang.'
  ),
  -- LD-2026-0041 (Dalam transit)
  (
    '40000000-0000-4000-8000-000000000007',
    '30000000-0000-4000-8000-000000000041',
    'Muat gudang Marunda',
    -19.80,
    NULL,
    TIMESTAMPTZ '2026-12-25 19:00:00+07',
    '8 palet kargo beku dimuat sesuai batas tinggi aliran udara.'
  ),
  (
    '40000000-0000-4000-8000-000000000008',
    '30000000-0000-4000-8000-000000000041',
    'Checkpoint Cirebon',
    -19.40,
    NULL,
    TIMESTAMPTZ '2026-12-25 23:15:00+07',
    'Pengecekan rutin rest area KM 207A.'
  ),
  (
    '40000000-0000-4000-8000-000000000009',
    '30000000-0000-4000-8000-000000000041',
    'Checkpoint Semarang',
    -19.50,
    NULL,
    TIMESTAMPTZ '2026-12-26 03:40:00+07',
    'Suhu kabin stabil di batas atas rentang Frozen.'
  ),
  -- LD-2026-0042 (Pra-pendinginan)
  (
    '40000000-0000-4000-8000-000000000010',
    '30000000-0000-4000-8000-000000000042',
    'Pra-pendinginan Depo Surabaya',
    3.10,
    NULL,
    TIMESTAMPTZ '2026-12-26 07:45:00+07',
    'Unit LD-C04 mencapai suhu siap muat Chilled.'
  )
ON CONFLICT (id) DO NOTHING;

SELECT setval(
  'public.shipment_code_seq',
  GREATEST(
    COALESCE((SELECT MAX(split_part(tracking_code, '-', 3)::bigint) FROM public.shipments), 44),
    44
  ),
  true
);
