-- Multi-vehicle 2-driver-per-truck assignments, client-driver chat, and post-delivery feedback

-- 1. Tables
CREATE TABLE IF NOT EXISTS public.shipment_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  fleet_unit_id uuid NOT NULL REFERENCES public.fleet_units(id) ON DELETE RESTRICT,
  driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  co_driver_id uuid NOT NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shipment_assignments_distinct_drivers_chk CHECK (driver_id <> co_driver_id),
  CONSTRAINT shipment_assignments_unique_fleet_per_shipment UNIQUE (shipment_id, fleet_unit_id)
);

CREATE INDEX IF NOT EXISTS shipment_assignments_shipment_idx
  ON public.shipment_assignments (shipment_id);
CREATE INDEX IF NOT EXISTS shipment_assignments_driver_idx
  ON public.shipment_assignments (driver_id);
CREATE INDEX IF NOT EXISTS shipment_assignments_co_driver_idx
  ON public.shipment_assignments (co_driver_id);

CREATE TABLE IF NOT EXISTS public.shipment_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  sender_role text NOT NULL CHECK (sender_role IN ('client', 'driver', 'co_driver', 'admin')),
  sender_name text NOT NULL CHECK (char_length(trim(sender_name)) BETWEEN 1 AND 120),
  sender_driver_id uuid NULL REFERENCES public.drivers(id) ON DELETE SET NULL,
  message text NOT NULL CHECK (char_length(trim(message)) BETWEEN 1 AND 800),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS shipment_messages_shipment_idx
  ON public.shipment_messages (shipment_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.shipment_feedbacks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  feedback_type text NOT NULL CHECK (feedback_type IN ('client_service', 'driver_peer')),
  from_driver_id uuid NULL REFERENCES public.drivers(id) ON DELETE SET NULL,
  to_driver_id uuid NULL REFERENCES public.drivers(id) ON DELETE SET NULL,
  author_name text NOT NULL CHECK (char_length(trim(author_name)) BETWEEN 1 AND 120),
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '' CHECK (char_length(comment) <= 500),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS shipment_feedbacks_client_once_uidx
  ON public.shipment_feedbacks (shipment_id)
  WHERE feedback_type = 'client_service';

CREATE UNIQUE INDEX IF NOT EXISTS shipment_feedbacks_peer_once_uidx
  ON public.shipment_feedbacks (shipment_id, from_driver_id)
  WHERE feedback_type = 'driver_peer' AND from_driver_id IS NOT NULL;

ALTER TABLE public.shipment_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_feedbacks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.shipment_assignments, public.shipment_messages, public.shipment_feedbacks FROM PUBLIC, anon, authenticated;

-- 2. Seed additional drivers (co-drivers & available pool)
INSERT INTO public.drivers (
  id, code, name, phone, license_type, home_hub, status, access_pin, notes
) VALUES
  ('20000000-0000-4000-8000-000000000007', 'DRV-07', 'Eko Saputra', '+62 813-8801-1107', 'SIM B1 Umum', 'Jakarta Timur', 'Bertugas', '1234', 'Supir pengganti & kru pengecekan suhu koridor Pantura.'),
  ('20000000-0000-4000-8000-000000000008', 'DRV-08', 'Fajar Hidayat', '+62 812-8801-1108', 'SIM B1', 'Bandung', 'Bertugas', '1234', 'Supir pengganti & kru muat cold storage.'),
  ('20000000-0000-4000-8000-000000000009', 'DRV-09', 'Gilang Ramadhan', '+62 815-8801-1109', 'SIM B1', 'Surabaya', 'Bertugas', '1234', 'Supir pengganti rute Surabaya dan Bali.'),
  ('20000000-0000-4000-8000-000000000010', 'DRV-10', 'Wahyu Nugroho', '+62 811-8801-1110', 'SIM B1 Umum', 'Jakarta Timur', 'Tersedia', '1234', 'Kru berpengalaman serah terima POD dan kalibrasi.'),
  ('20000000-0000-4000-8000-000000000011', 'DRV-11', 'Irwan Setiawan', '+62 817-8801-1111', 'SIM B2 Umum', 'Jakarta Timur', 'Tersedia', '1234', 'Tersedia untuk penugasan multi-armada jarak jauh.'),
  ('20000000-0000-4000-8000-000000000012', 'DRV-12', 'Yoga Pratama', '+62 819-8801-1112', 'SIM B1 Umum', 'Bandung', 'Tersedia', '1234', 'Siap menjadi supir utama atau pengganti lintas provinsi.')
ON CONFLICT (code) DO NOTHING;

-- 3. Backfill existing assigned shipments into shipment_assignments
INSERT INTO public.shipment_assignments (shipment_id, fleet_unit_id, driver_id, co_driver_id)
SELECT s.id, s.fleet_unit_id, s.driver_id,
  CASE s.tracking_code
    WHEN 'LD-2026-0039' THEN '20000000-0000-4000-8000-000000000010'::uuid
    WHEN 'LD-2026-0040' THEN '20000000-0000-4000-8000-000000000008'::uuid
    WHEN 'LD-2026-0041' THEN '20000000-0000-4000-8000-000000000007'::uuid
    WHEN 'LD-2026-0042' THEN '20000000-0000-4000-8000-000000000009'::uuid
    ELSE '20000000-0000-4000-8000-000000000010'::uuid
  END
FROM public.shipments s
WHERE s.fleet_unit_id IS NOT NULL
  AND s.driver_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM public.shipment_assignments sa
    WHERE sa.shipment_id = s.id AND sa.fleet_unit_id = s.fleet_unit_id
  );

-- Seed sample chat messages for active demo shipment LD-2026-0041
INSERT INTO public.shipment_messages (id, shipment_id, sender_role, sender_name, sender_driver_id, message, created_at)
VALUES
  ('50000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000041', 'client', 'PT Sumber Pangan Nusantara', NULL, 'Halo tim, nanti bongkar di loading dock pintu 3 ya. Gudang buka mulai 07:30 WIB.', TIMESTAMPTZ '2026-12-26 02:10:00+07'),
  ('50000000-0000-4000-8000-000000000002', '30000000-0000-4000-8000-000000000041', 'co_driver', 'Eko Saputra', '20000000-0000-4000-8000-000000000007', 'Siap, kami sudah lewat Semarang dengan suhu kabin stabil di -19.5 C. Kami kabari 30 menit sebelum sampai.', TIMESTAMPTZ '2026-12-26 03:45:00+07')
ON CONFLICT (id) DO NOTHING;

-- Seed sample client feedback for completed shipment LD-2026-0039
INSERT INTO public.shipment_feedbacks (id, shipment_id, feedback_type, from_driver_id, to_driver_id, author_name, rating, comment, created_at)
VALUES
  ('60000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000039', 'client_service', NULL, NULL, 'PT Boga Segar Sejahtera', 5, 'Barang sampai tepat waktu, segel utuh, dan suhu terjaga stabil sepanjang rute Jakarta ke Bandung.', TIMESTAMPTZ '2026-12-23 09:00:00+07')
ON CONFLICT (id) DO NOTHING;

-- 4. Update fleet/driver serializers to inspect shipment_assignments
CREATE OR REPLACE FUNCTION private.serialize_fleet_unit(p_fleet_unit_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT jsonb_build_object(
    'id', f.id,
    'code', f.code,
    'name', f.name,
    'capacityKg', f.capacity_kg,
    'volumeM3', f.volume_m3::double precision,
    'palletCapacity', f.pallet_capacity,
    'tempRange', f.temp_range,
    'bestFor', f.best_for,
    'status', f.status,
    'lastServiceDate', f.last_service_date,
    'nextCalibrationDate', f.next_calibration_date,
    'maintenanceNotes', f.maintenance_notes,
    'activeShipmentCode', COALESCE(
      (
        SELECT s.tracking_code
        FROM public.shipment_assignments sa
        JOIN public.shipments s ON s.id = sa.shipment_id
        WHERE sa.fleet_unit_id = f.id AND s.status = 'Disetujui'
        LIMIT 1
      ),
      (
        SELECT s.tracking_code
        FROM public.shipments s
        WHERE s.fleet_unit_id = f.id AND s.status = 'Disetujui'
        LIMIT 1
      )
    ),
    'createdAt', f.created_at,
    'updatedAt', f.updated_at
  )
  FROM public.fleet_units f
  WHERE f.id = p_fleet_unit_id;
$$;
REVOKE ALL ON FUNCTION private.serialize_fleet_unit(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.serialize_driver(p_driver_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT jsonb_build_object(
    'id', d.id,
    'code', d.code,
    'name', d.name,
    'phone', d.phone,
    'licenseType', d.license_type,
    'homeHub', d.home_hub,
    'status', d.status,
    'notes', d.notes,
    'activeShipmentCode', COALESCE(
      (
        SELECT s.tracking_code
        FROM public.shipment_assignments sa
        JOIN public.shipments s ON s.id = sa.shipment_id
        WHERE (sa.driver_id = d.id OR sa.co_driver_id = d.id) AND s.status = 'Disetujui'
        LIMIT 1
      ),
      (
        SELECT s.tracking_code
        FROM public.shipments s
        WHERE s.driver_id = d.id AND s.status = 'Disetujui'
        LIMIT 1
      )
    ),
    'createdAt', d.created_at,
    'updatedAt', d.updated_at
  )
  FROM public.drivers d
  WHERE d.id = p_driver_id;
$$;
REVOKE ALL ON FUNCTION private.serialize_driver(uuid) FROM PUBLIC, anon, authenticated;

-- 5. Helper to serialize assignments, messages, feedbacks
CREATE OR REPLACE FUNCTION private.serialize_shipment_assignments(p_shipment_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', sa.id,
          'fleetUnit', jsonb_build_object(
            'id', f.id,
            'code', f.code,
            'name', f.name,
            'capacityKg', f.capacity_kg,
            'volumeM3', f.volume_m3::double precision,
            'palletCapacity', f.pallet_capacity,
            'tempRange', f.temp_range,
            'status', f.status
          ),
          'driver', jsonb_build_object(
            'id', d1.id,
            'code', d1.code,
            'name', d1.name,
            'licenseType', d1.license_type,
            'homeHub', d1.home_hub,
            'status', d1.status
          ),
          'coDriver', jsonb_build_object(
            'id', d2.id,
            'code', d2.code,
            'name', d2.name,
            'licenseType', d2.license_type,
            'homeHub', d2.home_hub,
            'status', d2.status
          )
        )
        ORDER BY sa.created_at ASC, f.code ASC
      )
      FROM public.shipment_assignments sa
      JOIN public.fleet_units f ON f.id = sa.fleet_unit_id
      JOIN public.drivers d1 ON d1.id = sa.driver_id
      JOIN public.drivers d2 ON d2.id = sa.co_driver_id
      WHERE sa.shipment_id = p_shipment_id
    ),
    '[]'::jsonb
  );
$$;
REVOKE ALL ON FUNCTION private.serialize_shipment_assignments(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.serialize_shipment_messages(p_shipment_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', m.id,
          'shipmentId', m.shipment_id,
          'senderRole', m.sender_role,
          'senderName', m.sender_name,
          'senderDriverId', m.sender_driver_id,
          'message', m.message,
          'createdAt', m.created_at
        )
        ORDER BY m.created_at ASC
      )
      FROM public.shipment_messages m
      WHERE m.shipment_id = p_shipment_id
    ),
    '[]'::jsonb
  );
$$;
REVOKE ALL ON FUNCTION private.serialize_shipment_messages(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.serialize_shipment_feedbacks(p_shipment_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT COALESCE(
    (
      SELECT jsonb_agg(
        jsonb_build_object(
          'id', fb.id,
          'shipmentId', fb.shipment_id,
          'feedbackType', fb.feedback_type,
          'fromDriverId', fb.from_driver_id,
          'toDriverId', fb.to_driver_id,
          'authorName', fb.author_name,
          'targetName', (SELECT d.name FROM public.drivers d WHERE d.id = fb.to_driver_id),
          'rating', fb.rating,
          'comment', fb.comment,
          'createdAt', fb.created_at
        )
        ORDER BY fb.created_at ASC
      )
      FROM public.shipment_feedbacks fb
      WHERE fb.shipment_id = p_shipment_id
    ),
    '[]'::jsonb
  );
$$;
REVOKE ALL ON FUNCTION private.serialize_shipment_feedbacks(uuid) FROM PUBLIC, anon, authenticated;

-- 6. Update serialize_admin_shipment
CREATE OR REPLACE FUNCTION private.serialize_admin_shipment(p_shipment_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT jsonb_build_object(
    'id', s.id,
    'trackingCode', s.tracking_code,
    'accessCode', s.access_code,
    'companyName', s.company_name,
    'contact', s.contact,
    'routeCode', s.route_code,
    'tempClass', s.temp_class,
    'frequency', s.frequency,
    'cargoNotes', s.cargo_notes,
    'status', s.status,
    'stage', s.stage,
    'fleetUnitId', s.fleet_unit_id,
    'driverId', s.driver_id,
    'scheduledDeparture', s.scheduled_departure,
    'estimatedArrival', s.estimated_arrival,
    'estimatedTariffIdr', s.estimated_tariff_idr,
    'adminNotes', s.admin_notes,
    'podReceivedBy', s.pod_received_by,
    'podNotes', s.pod_notes,
    'podReceivedAt', s.pod_received_at,
    'approvedAt', s.approved_at,
    'createdAt', s.created_at,
    'updatedAt', s.updated_at,
    'fleetUnit', CASE
      WHEN f.id IS NULL THEN NULL
      ELSE jsonb_build_object(
        'id', f.id,
        'code', f.code,
        'name', f.name,
        'capacityKg', f.capacity_kg,
        'volumeM3', f.volume_m3::double precision,
        'palletCapacity', f.pallet_capacity,
        'tempRange', f.temp_range,
        'status', f.status
      )
    END,
    'driver', CASE
      WHEN d.id IS NULL THEN NULL
      ELSE jsonb_build_object(
        'id', d.id,
        'code', d.code,
        'name', d.name,
        'phone', d.phone,
        'licenseType', d.license_type,
        'homeHub', d.home_hub,
        'status', d.status
      )
    END,
    'assignments', private.serialize_shipment_assignments(s.id),
    'messages', private.serialize_shipment_messages(s.id),
    'feedbacks', private.serialize_shipment_feedbacks(s.id),
    'temperatureLogs', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', tl.id,
            'shipmentId', tl.shipment_id,
            'checkpointLabel', tl.checkpoint_label,
            'temperatureC', tl.temperature_c::double precision,
            'secondaryTempC', CASE WHEN tl.secondary_temp_c IS NULL THEN NULL ELSE tl.secondary_temp_c::double precision END,
            'recordedAt', tl.recorded_at,
            'notes', tl.notes,
            'createdAt', tl.created_at
          )
          ORDER BY tl.recorded_at ASC, tl.created_at ASC
        )
        FROM public.temperature_logs tl
        WHERE tl.shipment_id = s.id
      ),
      '[]'::jsonb
    )
  )
  FROM public.shipments s
  LEFT JOIN public.fleet_units f ON f.id = s.fleet_unit_id
  LEFT JOIN public.drivers d ON d.id = s.driver_id
  WHERE s.id = p_shipment_id;
$$;
REVOKE ALL ON FUNCTION private.serialize_admin_shipment(uuid) FROM PUBLIC, anon, authenticated;

-- 7. Update rpc_get_shipment_tracking (public tracking view after access code check)
CREATE OR REPLACE FUNCTION public.rpc_get_shipment_tracking(
  p_rpc_secret text,
  p_tracking_code text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_result jsonb;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_tracking_code, '')));
  IF v_code !~ '^LD-[0-9]{4}-[0-9]{4,}$' THEN
    RETURN NULL;
  END IF;

  SELECT jsonb_build_object(
    'trackingCode', s.tracking_code,
    'companyName', s.company_name,
    'routeCode', s.route_code,
    'tempClass', s.temp_class,
    'frequency', s.frequency,
    'cargoNotes', s.cargo_notes,
    'status', s.status,
    'stage', s.stage,
    'scheduledDeparture', s.scheduled_departure,
    'estimatedArrival', s.estimated_arrival,
    'estimatedTariffIdr', s.estimated_tariff_idr,
    'podReceivedBy', s.pod_received_by,
    'podNotes', s.pod_notes,
    'podReceivedAt', s.pod_received_at,
    'createdAt', s.created_at,
    'updatedAt', s.updated_at,
    'fleetUnit', CASE
      WHEN f.id IS NULL THEN NULL
      ELSE jsonb_build_object(
        'code', f.code,
        'name', f.name,
        'capacityKg', f.capacity_kg,
        'volumeM3', f.volume_m3::double precision,
        'palletCapacity', f.pallet_capacity,
        'tempRange', f.temp_range
      )
    END,
    'driverName', d.name,
    'assignments', private.serialize_shipment_assignments(s.id),
    'messages', private.serialize_shipment_messages(s.id),
    'clientFeedback', (
      SELECT jsonb_build_object(
        'id', fb.id,
        'rating', fb.rating,
        'comment', fb.comment,
        'authorName', fb.author_name,
        'createdAt', fb.created_at
      )
      FROM public.shipment_feedbacks fb
      WHERE fb.shipment_id = s.id AND fb.feedback_type = 'client_service'
      LIMIT 1
    ),
    'temperatureLogs', COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object(
            'id', tl.id,
            'shipmentId', tl.shipment_id,
            'checkpointLabel', tl.checkpoint_label,
            'temperatureC', tl.temperature_c::double precision,
            'secondaryTempC', CASE WHEN tl.secondary_temp_c IS NULL THEN NULL ELSE tl.secondary_temp_c::double precision END,
            'recordedAt', tl.recorded_at,
            'notes', tl.notes,
            'createdAt', tl.created_at
          )
          ORDER BY tl.recorded_at ASC, tl.created_at ASC
        )
        FROM public.temperature_logs tl
        WHERE tl.shipment_id = s.id
      ),
      '[]'::jsonb
    )
  )
  INTO v_result
  FROM public.shipments s
  LEFT JOIN public.fleet_units f ON f.id = s.fleet_unit_id
  LEFT JOIN public.drivers d ON d.id = s.driver_id
  WHERE s.tracking_code = v_code;

  RETURN v_result;
END;
$$;

-- 8. Multi-vehicle approval RPC (strict: 1 vehicle = 2 distinct drivers, zero duplicates)
CREATE OR REPLACE FUNCTION public.rpc_approve_and_assign_multi_shipment(
  p_rpc_secret text,
  p_shipment_id uuid,
  p_assignments jsonb,
  p_scheduled_departure timestamptz,
  p_estimated_arrival timestamptz,
  p_estimated_tariff_idr bigint,
  p_admin_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_item jsonb;
  v_fleet_id uuid;
  v_driver_id uuid;
  v_co_driver_id uuid;
  v_fleet_ids uuid[] := ARRAY[]::uuid[];
  v_driver_ids uuid[] := ARRAY[]::uuid[];
  v_first_fleet uuid := NULL;
  v_first_driver uuid := NULL;
  v_notes text;
  v_access_code text;
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_idx integer;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  IF p_scheduled_departure IS NULL OR (p_estimated_arrival IS NOT NULL AND p_estimated_arrival < p_scheduled_departure) THEN
    RAISE EXCEPTION 'INVALID_SCHEDULE' USING ERRCODE = '22023';
  END IF;
  IF p_estimated_tariff_idr IS NULL OR p_estimated_tariff_idr < 0 OR p_estimated_tariff_idr > 1000000000 THEN
    RAISE EXCEPTION 'INVALID_TARIFF' USING ERRCODE = '22023';
  END IF;
  IF p_assignments IS NULL OR jsonb_typeof(p_assignments) <> 'array' OR jsonb_array_length(p_assignments) < 1 THEN
    RAISE EXCEPTION 'ASSIGNMENTS_REQUIRED' USING ERRCODE = '22023';
  END IF;

  v_notes := trim(coalesce(p_admin_notes, ''));
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_ADMIN_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE id = p_shipment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_shipment.status <> 'Menunggu tinjauan' THEN
    RAISE EXCEPTION 'INVALID_SHIPMENT_STATE' USING ERRCODE = 'P0001';
  END IF;

  -- Validate every vehicle + 2-driver pair
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_assignments)
  LOOP
    v_fleet_id := NULLIF(trim(coalesce(v_item->>'fleetUnitId', '')), '')::uuid;
    v_driver_id := NULLIF(trim(coalesce(v_item->>'driverId', '')), '')::uuid;
    v_co_driver_id := NULLIF(trim(coalesce(v_item->>'coDriverId', '')), '')::uuid;

    IF v_fleet_id IS NULL OR v_driver_id IS NULL OR v_co_driver_id IS NULL THEN
      RAISE EXCEPTION 'PAIR_INCOMPLETE' USING ERRCODE = '22023';
    END IF;
    IF v_driver_id = v_co_driver_id THEN
      RAISE EXCEPTION 'DUPLICATE_DRIVER_IN_PAIR' USING ERRCODE = '22023';
    END IF;
    IF v_fleet_id = ANY(v_fleet_ids) THEN
      RAISE EXCEPTION 'DUPLICATE_FLEET_IN_SHIPMENT' USING ERRCODE = '22023';
    END IF;
    IF v_driver_id = ANY(v_driver_ids) OR v_co_driver_id = ANY(v_driver_ids) THEN
      RAISE EXCEPTION 'DUPLICATE_DRIVER_IN_SHIPMENT' USING ERRCODE = '22023';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.fleet_units WHERE id = v_fleet_id AND status = 'Tersedia' FOR UPDATE) THEN
      RAISE EXCEPTION 'FLEET_UNAVAILABLE' USING ERRCODE = 'P0001';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.drivers WHERE id = v_driver_id AND status = 'Tersedia' FOR UPDATE) THEN
      RAISE EXCEPTION 'DRIVER_UNAVAILABLE' USING ERRCODE = 'P0001';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.drivers WHERE id = v_co_driver_id AND status = 'Tersedia' FOR UPDATE) THEN
      RAISE EXCEPTION 'DRIVER_UNAVAILABLE' USING ERRCODE = 'P0001';
    END IF;

    IF v_first_fleet IS NULL THEN v_first_fleet := v_fleet_id; END IF;
    IF v_first_driver IS NULL THEN v_first_driver := v_driver_id; END IF;

    v_fleet_ids := array_append(v_fleet_ids, v_fleet_id);
    v_driver_ids := array_append(v_driver_ids, v_driver_id);
    v_driver_ids := array_append(v_driver_ids, v_co_driver_id);
  END LOOP;

  -- Generate 6-char access code if missing
  v_access_code := v_shipment.access_code;
  IF v_access_code IS NULL OR char_length(trim(v_access_code)) < 6 THEN
    v_bytes := gen_random_bytes(6);
    v_access_code := '';
    FOR v_idx IN 0..5 LOOP
      v_access_code := v_access_code || substr(v_alphabet, (get_byte(v_bytes, v_idx) % length(v_alphabet)) + 1, 1);
    END LOOP;
  END IF;

  UPDATE public.shipments
  SET
    status = 'Disetujui',
    stage = 'Pra-pendinginan',
    fleet_unit_id = v_first_fleet,
    driver_id = v_first_driver,
    access_code = v_access_code,
    scheduled_departure = p_scheduled_departure,
    estimated_arrival = p_estimated_arrival,
    estimated_tariff_idr = p_estimated_tariff_idr,
    admin_notes = v_notes,
    approved_at = now(),
    updated_at = now()
  WHERE id = p_shipment_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_assignments)
  LOOP
    v_fleet_id := (v_item->>'fleetUnitId')::uuid;
    v_driver_id := (v_item->>'driverId')::uuid;
    v_co_driver_id := (v_item->>'coDriverId')::uuid;

    INSERT INTO public.shipment_assignments (shipment_id, fleet_unit_id, driver_id, co_driver_id)
    VALUES (p_shipment_id, v_fleet_id, v_driver_id, v_co_driver_id);

    UPDATE public.fleet_units SET status = 'Bertugas', updated_at = now() WHERE id = v_fleet_id;
    UPDATE public.drivers SET status = 'Bertugas', updated_at = now() WHERE id IN (v_driver_id, v_co_driver_id);
  END LOOP;

  RETURN private.serialize_admin_shipment(p_shipment_id);
END;
$$;

-- 9. Update rpc_update_shipment_stage to release ALL assigned fleets and drivers on POD
CREATE OR REPLACE FUNCTION public.rpc_update_shipment_stage(
  p_rpc_secret text,
  p_shipment_id uuid,
  p_stage text,
  p_pod_received_by text DEFAULT NULL,
  p_pod_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_curr_rank integer;
  v_next_rank integer;
  v_pod_recipient text;
  v_pod_notes text;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  IF p_stage NOT IN ('Pra-pendinginan', 'Muat', 'Dalam transit', 'Serah terima') THEN
    RAISE EXCEPTION 'INVALID_STAGE' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE id = p_shipment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_shipment.status <> 'Disetujui' THEN
    RAISE EXCEPTION 'INVALID_SHIPMENT_STATE' USING ERRCODE = 'P0001';
  END IF;

  v_curr_rank := CASE v_shipment.stage
    WHEN 'Pra-pendinginan' THEN 1
    WHEN 'Muat' THEN 2
    WHEN 'Dalam transit' THEN 3
    WHEN 'Serah terima' THEN 4
    ELSE 0
  END;
  v_next_rank := CASE p_stage
    WHEN 'Pra-pendinginan' THEN 1
    WHEN 'Muat' THEN 2
    WHEN 'Dalam transit' THEN 3
    WHEN 'Serah terima' THEN 4
    ELSE 0
  END;

  IF v_next_rank <= v_curr_rank THEN
    RAISE EXCEPTION 'INVALID_STAGE_TRANSITION' USING ERRCODE = 'P0001';
  END IF;

  IF p_stage = 'Serah terima' THEN
    v_pod_recipient := trim(coalesce(p_pod_received_by, ''));
    v_pod_notes := trim(coalesce(p_pod_notes, ''));
    IF char_length(v_pod_recipient) < 2 OR char_length(v_pod_recipient) > 120 THEN
      RAISE EXCEPTION 'POD_RECIPIENT_REQUIRED' USING ERRCODE = '22023';
    END IF;
    IF char_length(v_pod_notes) > 500 THEN
      RAISE EXCEPTION 'INVALID_POD_NOTES' USING ERRCODE = '22023';
    END IF;

    UPDATE public.shipments
    SET status = 'Selesai', stage = 'Serah terima', pod_received_by = v_pod_recipient,
        pod_notes = v_pod_notes, pod_received_at = now(), updated_at = now()
    WHERE id = p_shipment_id;

    UPDATE public.fleet_units
    SET status = 'Tersedia', updated_at = now()
    WHERE status = 'Bertugas' AND (
      id = v_shipment.fleet_unit_id OR
      id IN (SELECT fleet_unit_id FROM public.shipment_assignments WHERE shipment_id = p_shipment_id)
    );

    UPDATE public.drivers
    SET status = 'Tersedia', updated_at = now()
    WHERE status = 'Bertugas' AND (
      id = v_shipment.driver_id OR
      id IN (SELECT driver_id FROM public.shipment_assignments WHERE shipment_id = p_shipment_id) OR
      id IN (SELECT co_driver_id FROM public.shipment_assignments WHERE shipment_id = p_shipment_id)
    );
  ELSE
    UPDATE public.shipments SET stage = p_stage, updated_at = now() WHERE id = p_shipment_id;
  END IF;

  RETURN private.serialize_admin_shipment(p_shipment_id);
END;
$$;

-- 10. Update driver workspace & ownership checks to support BOTH driver & co_driver
CREATE OR REPLACE FUNCTION public.rpc_get_driver_workspace(
  p_rpc_secret text,
  p_driver_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_driver public.drivers%ROWTYPE;
  v_active_id uuid;
  v_latest_done_id uuid;
  v_role text := NULL;
  v_teammate jsonb := NULL;
  v_sa record;
  v_target_shipment_id uuid;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_driver FROM public.drivers WHERE id = p_driver_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT s.id INTO v_active_id
  FROM public.shipments s
  WHERE s.status = 'Disetujui'
    AND (
      s.driver_id = p_driver_id OR
      EXISTS (
        SELECT 1 FROM public.shipment_assignments sa
        WHERE sa.shipment_id = s.id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
      )
    )
  ORDER BY s.approved_at DESC NULLS LAST, s.created_at DESC
  LIMIT 1;

  IF v_active_id IS NULL THEN
    SELECT s.id INTO v_latest_done_id
    FROM public.shipments s
    WHERE s.status = 'Selesai'
      AND (
        s.driver_id = p_driver_id OR
        EXISTS (
          SELECT 1 FROM public.shipment_assignments sa
          WHERE sa.shipment_id = s.id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
        )
      )
    ORDER BY s.pod_received_at DESC NULLS LAST, s.updated_at DESC
    LIMIT 1;
  END IF;

  v_target_shipment_id := COALESCE(v_active_id, v_latest_done_id);
  IF v_target_shipment_id IS NOT NULL THEN
    SELECT * INTO v_sa
    FROM public.shipment_assignments
    WHERE shipment_id = v_target_shipment_id
      AND (driver_id = p_driver_id OR co_driver_id = p_driver_id)
    LIMIT 1;

    IF FOUND THEN
      IF v_sa.driver_id = p_driver_id THEN
        v_role := 'Supir Utama';
        SELECT jsonb_build_object('id', d.id, 'code', d.code, 'name', d.name, 'role', 'Supir Pengganti')
        INTO v_teammate FROM public.drivers d WHERE d.id = v_sa.co_driver_id;
      ELSE
        v_role := 'Supir Pengganti';
        SELECT jsonb_build_object('id', d.id, 'code', d.code, 'name', d.name, 'role', 'Supir Utama')
        INTO v_teammate FROM public.drivers d WHERE d.id = v_sa.driver_id;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'driver', jsonb_build_object(
      'id', v_driver.id,
      'code', v_driver.code,
      'name', v_driver.name,
      'phone', v_driver.phone,
      'licenseType', v_driver.license_type,
      'homeHub', v_driver.home_hub,
      'status', v_driver.status
    ),
    'myRole', v_role,
    'teammate', v_teammate,
    'activeShipment', CASE
      WHEN v_active_id IS NULL THEN NULL
      ELSE private.serialize_admin_shipment(v_active_id) - 'accessCode' - 'adminNotes'
    END,
    'latestCompletedShipment', CASE
      WHEN v_latest_done_id IS NULL THEN NULL
      ELSE private.serialize_admin_shipment(v_latest_done_id) - 'accessCode' - 'adminNotes'
    END
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_driver_update_stage(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_stage text,
  p_pod_received_by text DEFAULT NULL,
  p_pod_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_authorized boolean;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT EXISTS (
    SELECT 1 FROM public.shipments s
    WHERE s.id = p_shipment_id AND (
      s.driver_id = p_driver_id OR
      EXISTS (
        SELECT 1 FROM public.shipment_assignments sa
        WHERE sa.shipment_id = s.id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
      )
    )
  ) INTO v_authorized;

  IF NOT v_authorized THEN
    RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN (
    public.rpc_update_shipment_stage(p_rpc_secret, p_shipment_id, p_stage, p_pod_received_by, p_pod_notes)
    - 'accessCode' - 'adminNotes'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_driver_log_temperature(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_checkpoint_label text,
  p_temperature_c numeric,
  p_secondary_temp_c numeric DEFAULT NULL,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_authorized boolean;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT EXISTS (
    SELECT 1 FROM public.shipments s
    WHERE s.id = p_shipment_id AND (
      s.driver_id = p_driver_id OR
      EXISTS (
        SELECT 1 FROM public.shipment_assignments sa
        WHERE sa.shipment_id = s.id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
      )
    )
  ) INTO v_authorized;

  IF NOT v_authorized THEN
    RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN public.rpc_log_temperature_checkpoint(p_rpc_secret, p_shipment_id, p_checkpoint_label, p_temperature_c, p_secondary_temp_c, now(), p_notes);
END;
$$;

-- 11. Chat RPCs
CREATE OR REPLACE FUNCTION public.rpc_post_client_message(
  p_rpc_secret text,
  p_tracking_code text,
  p_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_msg text;
  v_row public.shipment_messages%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  v_msg := trim(coalesce(p_message, ''));
  IF char_length(v_msg) < 1 OR char_length(v_msg) > 800 THEN
    RAISE EXCEPTION 'INVALID_MESSAGE' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE tracking_code = upper(trim(coalesce(p_tracking_code, '')));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.shipment_messages (shipment_id, sender_role, sender_name, sender_driver_id, message)
  VALUES (v_shipment.id, 'client', v_shipment.company_name, NULL, v_msg)
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'shipmentId', v_row.shipment_id,
    'senderRole', v_row.sender_role,
    'senderName', v_row.sender_name,
    'senderDriverId', v_row.sender_driver_id,
    'message', v_row.message,
    'createdAt', v_row.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_post_driver_message(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_driver public.drivers%ROWTYPE;
  v_role text;
  v_msg text;
  v_row public.shipment_messages%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  v_msg := trim(coalesce(p_message, ''));
  IF char_length(v_msg) < 1 OR char_length(v_msg) > 800 THEN
    RAISE EXCEPTION 'INVALID_MESSAGE' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_driver FROM public.drivers WHERE id = p_driver_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT CASE WHEN sa.co_driver_id = p_driver_id THEN 'co_driver' ELSE 'driver' END
  INTO v_role
  FROM public.shipment_assignments sa
  WHERE sa.shipment_id = p_shipment_id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
  LIMIT 1;

  IF v_role IS NULL THEN
    IF EXISTS (SELECT 1 FROM public.shipments WHERE id = p_shipment_id AND driver_id = p_driver_id) THEN
      v_role := 'driver';
    ELSE
      RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
    END IF;
  END IF;

  INSERT INTO public.shipment_messages (shipment_id, sender_role, sender_name, sender_driver_id, message)
  VALUES (p_shipment_id, v_role, v_driver.name, v_driver.id, v_msg)
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'shipmentId', v_row.shipment_id,
    'senderRole', v_row.sender_role,
    'senderName', v_row.sender_name,
    'senderDriverId', v_row.sender_driver_id,
    'message', v_row.message,
    'createdAt', v_row.created_at
  );
END;
$$;

-- 12. Feedback RPCs
CREATE OR REPLACE FUNCTION public.rpc_submit_client_feedback(
  p_rpc_secret text,
  p_tracking_code text,
  p_rating integer,
  p_comment text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_comment text;
  v_row public.shipment_feedbacks%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'INVALID_RATING' USING ERRCODE = '22023';
  END IF;
  v_comment := trim(coalesce(p_comment, ''));
  IF char_length(v_comment) > 500 THEN
    RAISE EXCEPTION 'INVALID_FEEDBACK_COMMENT' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE tracking_code = upper(trim(coalesce(p_tracking_code, '')));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_shipment.status <> 'Selesai' THEN
    RAISE EXCEPTION 'FEEDBACK_ONLY_COMPLETED' USING ERRCODE = 'P0001';
  END IF;
  IF EXISTS (SELECT 1 FROM public.shipment_feedbacks WHERE shipment_id = v_shipment.id AND feedback_type = 'client_service') THEN
    RAISE EXCEPTION 'FEEDBACK_ALREADY_SUBMITTED' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.shipment_feedbacks (shipment_id, feedback_type, from_driver_id, to_driver_id, author_name, rating, comment)
  VALUES (v_shipment.id, 'client_service', NULL, NULL, v_shipment.company_name, p_rating, v_comment)
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'rating', v_row.rating,
    'comment', v_row.comment,
    'authorName', v_row.author_name,
    'createdAt', v_row.created_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_submit_driver_peer_feedback(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_rating integer,
  p_comment text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_driver public.drivers%ROWTYPE;
  v_teammate_id uuid;
  v_comment text;
  v_row public.shipment_feedbacks%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'INVALID_RATING' USING ERRCODE = '22023';
  END IF;
  v_comment := trim(coalesce(p_comment, ''));
  IF char_length(v_comment) > 500 THEN
    RAISE EXCEPTION 'INVALID_FEEDBACK_COMMENT' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment FROM public.shipments WHERE id = p_shipment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_shipment.status <> 'Selesai' THEN
    RAISE EXCEPTION 'FEEDBACK_ONLY_COMPLETED' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_driver FROM public.drivers WHERE id = p_driver_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT CASE WHEN sa.driver_id = p_driver_id THEN sa.co_driver_id ELSE sa.driver_id END
  INTO v_teammate_id
  FROM public.shipment_assignments sa
  WHERE sa.shipment_id = p_shipment_id AND (sa.driver_id = p_driver_id OR sa.co_driver_id = p_driver_id)
  LIMIT 1;

  IF v_teammate_id IS NULL THEN
    RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.shipment_feedbacks WHERE shipment_id = p_shipment_id AND feedback_type = 'driver_peer' AND from_driver_id = p_driver_id) THEN
    RAISE EXCEPTION 'FEEDBACK_ALREADY_SUBMITTED' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.shipment_feedbacks (shipment_id, feedback_type, from_driver_id, to_driver_id, author_name, rating, comment)
  VALUES (p_shipment_id, 'driver_peer', p_driver_id, v_teammate_id, v_driver.name, p_rating, v_comment)
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'shipmentId', v_row.shipment_id,
    'feedbackType', v_row.feedback_type,
    'fromDriverId', v_row.from_driver_id,
    'toDriverId', v_row.to_driver_id,
    'authorName', v_row.author_name,
    'targetName', (SELECT d.name FROM public.drivers d WHERE d.id = v_teammate_id),
    'rating', v_row.rating,
    'comment', v_row.comment,
    'createdAt', v_row.created_at
  );
END;
$$;

-- 13. Update delete guards to check shipment_assignments
CREATE OR REPLACE FUNCTION public.rpc_delete_fleet_unit(p_rpc_secret text, p_fleet_unit_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private, pg_temp AS $$
DECLARE v_fleet public.fleet_units%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  SELECT * INTO v_fleet FROM public.fleet_units WHERE id = p_fleet_unit_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'FLEET_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  IF v_fleet.status = 'Bertugas' THEN RAISE EXCEPTION 'FLEET_IN_USE' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.shipments WHERE fleet_unit_id = p_fleet_unit_id)
    OR EXISTS (SELECT 1 FROM public.shipment_assignments WHERE fleet_unit_id = p_fleet_unit_id) THEN
    RAISE EXCEPTION 'FLEET_HAS_HISTORY' USING ERRCODE = 'P0001';
  END IF;
  DELETE FROM public.fleet_units WHERE id = p_fleet_unit_id;
  RETURN jsonb_build_object('deleted', true, 'id', p_fleet_unit_id, 'code', v_fleet.code);
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_delete_driver(p_rpc_secret text, p_driver_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, private, pg_temp AS $$
DECLARE v_driver public.drivers%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  SELECT * INTO v_driver FROM public.drivers WHERE id = p_driver_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002'; END IF;
  IF v_driver.status = 'Bertugas' THEN RAISE EXCEPTION 'DRIVER_IN_USE' USING ERRCODE = 'P0001'; END IF;
  IF EXISTS (SELECT 1 FROM public.shipments WHERE driver_id = p_driver_id)
    OR EXISTS (SELECT 1 FROM public.shipment_assignments WHERE driver_id = p_driver_id OR co_driver_id = p_driver_id) THEN
    RAISE EXCEPTION 'DRIVER_HAS_HISTORY' USING ERRCODE = 'P0001';
  END IF;
  DELETE FROM public.drivers WHERE id = p_driver_id;
  RETURN jsonb_build_object('deleted', true, 'id', p_driver_id, 'code', v_driver.code);
END;
$$;

-- 14. Grants
REVOKE ALL ON FUNCTION public.rpc_approve_and_assign_multi_shipment(text, uuid, jsonb, timestamptz, timestamptz, bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_post_client_message(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_post_driver_message(text, uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_submit_client_feedback(text, text, integer, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_submit_driver_peer_feedback(text, uuid, uuid, integer, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.rpc_approve_and_assign_multi_shipment(text, uuid, jsonb, timestamptz, timestamptz, bigint, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_post_client_message(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_post_driver_message(text, uuid, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_submit_client_feedback(text, text, integer, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_submit_driver_peer_feedback(text, uuid, uuid, integer, text) TO anon, authenticated;
