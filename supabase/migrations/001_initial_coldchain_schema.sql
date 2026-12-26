-- Lintas Dingin initial cold-chain schema, RLS isolation, and SECURITY DEFINER RPCs
-- Note: Do not embed literal secrets here; rpc_secret is inserted into private.app_secrets separately.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Private schema for server-verified RPC secret
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.app_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON TABLE private.app_secrets FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.verify_rpc_secret(p_secret text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = private, pg_temp
AS $$
DECLARE
  v_expected text;
BEGIN
  SELECT value INTO v_expected
  FROM private.app_secrets
  WHERE key = 'rpc_secret';

  IF v_expected IS NULL
    OR length(v_expected) < 32
    OR p_secret IS NULL
    OR length(p_secret) = 0
    OR p_secret IS DISTINCT FROM v_expected THEN
    RAISE EXCEPTION 'Akses ditolak' USING ERRCODE = '42501';
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION private.verify_rpc_secret(text) FROM PUBLIC, anon, authenticated;

-- 2. Operational tables and sequence
CREATE TABLE IF NOT EXISTS public.fleet_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (char_length(trim(code)) BETWEEN 2 AND 24),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  capacity_kg integer NOT NULL CHECK (capacity_kg > 0),
  volume_m3 numeric(5,1) NOT NULL CHECK (volume_m3 > 0),
  pallet_capacity integer NOT NULL CHECK (pallet_capacity > 0),
  temp_range text NOT NULL CHECK (char_length(trim(temp_range)) BETWEEN 2 AND 60),
  best_for text NOT NULL CHECK (char_length(trim(best_for)) BETWEEN 2 AND 200),
  status text NOT NULL DEFAULT 'Tersedia' CHECK (status IN ('Tersedia', 'Bertugas', 'Perawatan')),
  last_service_date date NOT NULL,
  next_calibration_date date NOT NULL,
  maintenance_notes text NOT NULL DEFAULT '' CHECK (char_length(maintenance_notes) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.drivers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (char_length(trim(code)) BETWEEN 2 AND 24),
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (char_length(trim(phone)) BETWEEN 6 AND 32),
  license_type text NOT NULL CHECK (char_length(trim(license_type)) BETWEEN 2 AND 32),
  home_hub text NOT NULL CHECK (char_length(trim(home_hub)) BETWEEN 2 AND 60),
  status text NOT NULL DEFAULT 'Tersedia' CHECK (status IN ('Tersedia', 'Bertugas', 'Libur')),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 500),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code text NOT NULL UNIQUE CHECK (tracking_code ~ '^LD-[0-9]{4}-[0-9]{4,}$'),
  company_name text NOT NULL CHECK (char_length(trim(company_name)) BETWEEN 2 AND 120),
  contact text NOT NULL CHECK (char_length(trim(contact)) BETWEEN 4 AND 120),
  route_code text NOT NULL CHECK (char_length(trim(route_code)) BETWEEN 2 AND 32),
  temp_class text NOT NULL CHECK (temp_class IN ('Chilled', 'Frozen', 'Multi-Temp')),
  frequency text NOT NULL CHECK (char_length(trim(frequency)) BETWEEN 2 AND 80),
  cargo_notes text NOT NULL DEFAULT '' CHECK (char_length(cargo_notes) <= 500),
  status text NOT NULL DEFAULT 'Menunggu tinjauan' CHECK (status IN ('Menunggu tinjauan', 'Disetujui', 'Selesai', 'Ditolak')),
  stage text NULL CHECK (stage IS NULL OR stage IN ('Pra-pendinginan', 'Muat', 'Dalam transit', 'Serah terima')),
  fleet_unit_id uuid NULL REFERENCES public.fleet_units(id) ON DELETE RESTRICT,
  driver_id uuid NULL REFERENCES public.drivers(id) ON DELETE RESTRICT,
  scheduled_departure timestamptz NULL,
  estimated_arrival timestamptz NULL,
  estimated_tariff_idr bigint NULL CHECK (estimated_tariff_idr IS NULL OR (estimated_tariff_idr >= 0 AND estimated_tariff_idr <= 1000000000)),
  admin_notes text NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 500),
  pod_received_by text NULL CHECK (pod_received_by IS NULL OR char_length(trim(pod_received_by)) BETWEEN 2 AND 120),
  pod_notes text NOT NULL DEFAULT '' CHECK (char_length(pod_notes) <= 500),
  pod_received_at timestamptz NULL,
  approved_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT shipments_stage_status_chk CHECK (
    (status = 'Menunggu tinjauan' AND stage IS NULL) OR
    (status = 'Ditolak' AND stage IS NULL) OR
    (status = 'Disetujui' AND stage IN ('Pra-pendinginan', 'Muat', 'Dalam transit')) OR
    (status = 'Selesai' AND stage = 'Serah terima')
  ),
  CONSTRAINT shipments_assignment_chk CHECK (
    (status IN ('Menunggu tinjauan', 'Ditolak')) OR
    (fleet_unit_id IS NOT NULL AND driver_id IS NOT NULL)
  ),
  CONSTRAINT shipments_approved_schedule_chk CHECK (
    status IN ('Menunggu tinjauan', 'Ditolak') OR scheduled_departure IS NOT NULL
  ),
  CONSTRAINT shipments_schedule_order_chk CHECK (
    estimated_arrival IS NULL OR scheduled_departure IS NULL OR estimated_arrival >= scheduled_departure
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS shipments_active_fleet_uidx
  ON public.shipments (fleet_unit_id)
  WHERE status = 'Disetujui' AND fleet_unit_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS shipments_active_driver_uidx
  ON public.shipments (driver_id)
  WHERE status = 'Disetujui' AND driver_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS shipments_status_created_idx
  ON public.shipments (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.temperature_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public.shipments(id) ON DELETE CASCADE,
  checkpoint_label text NOT NULL CHECK (char_length(trim(checkpoint_label)) BETWEEN 2 AND 80),
  temperature_c numeric(5,2) NOT NULL CHECK (temperature_c BETWEEN -40.00 AND 30.00),
  secondary_temp_c numeric(5,2) NULL CHECK (secondary_temp_c IS NULL OR secondary_temp_c BETWEEN -40.00 AND 30.00),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 300),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS temperature_logs_shipment_time_idx
  ON public.temperature_logs (shipment_id, recorded_at ASC);

CREATE SEQUENCE IF NOT EXISTS public.shipment_code_seq START WITH 45 INCREMENT BY 1;

-- 3. Strict RLS & direct table/sequence revocations
ALTER TABLE public.fleet_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.temperature_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.fleet_units, public.drivers, public.shipments, public.temperature_logs FROM PUBLIC, anon, authenticated;
REVOKE ALL ON SEQUENCE public.shipment_code_seq FROM PUBLIC, anon, authenticated;

-- 4. Private serializer helpers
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
    'activeShipmentCode', (
      SELECT s.tracking_code
      FROM public.shipments s
      WHERE s.fleet_unit_id = f.id AND s.status = 'Disetujui'
      LIMIT 1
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
    'activeShipmentCode', (
      SELECT s.tracking_code
      FROM public.shipments s
      WHERE s.driver_id = d.id AND s.status = 'Disetujui'
      LIMIT 1
    ),
    'createdAt', d.created_at,
    'updatedAt', d.updated_at
  )
  FROM public.drivers d
  WHERE d.id = p_driver_id;
$$;
REVOKE ALL ON FUNCTION private.serialize_driver(uuid) FROM PUBLIC, anon, authenticated;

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

-- 5. Scoped SECURITY DEFINER RPC functions

-- 5.1 Create public quote request
CREATE OR REPLACE FUNCTION public.rpc_create_quote(
  p_rpc_secret text,
  p_company_name text,
  p_contact text,
  p_route_code text,
  p_temp_class text,
  p_frequency text,
  p_cargo_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_tracking_code text;
  v_company text;
  v_contact text;
  v_route text;
  v_temp_class text;
  v_frequency text;
  v_notes text;
  v_row public.shipments%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_company := trim(coalesce(p_company_name, ''));
  v_contact := trim(coalesce(p_contact, ''));
  v_route := upper(trim(coalesce(p_route_code, '')));
  v_temp_class := trim(coalesce(p_temp_class, ''));
  v_frequency := trim(coalesce(p_frequency, ''));
  v_notes := trim(coalesce(p_cargo_notes, ''));

  IF char_length(v_company) < 2 OR char_length(v_company) > 120 THEN
    RAISE EXCEPTION 'INVALID_COMPANY_NAME' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_contact) < 4 OR char_length(v_contact) > 120 THEN
    RAISE EXCEPTION 'INVALID_CONTACT' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_route) < 2 OR char_length(v_route) > 32 THEN
    RAISE EXCEPTION 'INVALID_ROUTE_CODE' USING ERRCODE = '22023';
  END IF;
  IF v_temp_class NOT IN ('Chilled', 'Frozen', 'Multi-Temp') THEN
    RAISE EXCEPTION 'INVALID_TEMP_CLASS' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_frequency) < 2 OR char_length(v_frequency) > 80 THEN
    RAISE EXCEPTION 'INVALID_FREQUENCY' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_CARGO_NOTES' USING ERRCODE = '22023';
  END IF;

  v_tracking_code := 'LD-' || to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY') || '-' || lpad(nextval('public.shipment_code_seq')::text, 4, '0');

  INSERT INTO public.shipments (
    tracking_code,
    company_name,
    contact,
    route_code,
    temp_class,
    frequency,
    cargo_notes,
    status,
    stage
  ) VALUES (
    v_tracking_code,
    v_company,
    v_contact,
    v_route,
    v_temp_class,
    v_frequency,
    v_notes,
    'Menunggu tinjauan',
    NULL
  )
  RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id,
    'trackingCode', v_row.tracking_code,
    'status', v_row.status,
    'companyName', v_row.company_name,
    'contact', v_row.contact,
    'routeCode', v_row.route_code,
    'tempClass', v_row.temp_class,
    'frequency', v_row.frequency,
    'cargoNotes', v_row.cargo_notes,
    'createdAt', v_row.created_at
  );
END;
$$;

-- 5.2 Public tracking lookup (never exposes contact, admin_notes, or driver phone)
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

-- 5.3 Admin dashboard dataset
CREATE OR REPLACE FUNCTION public.rpc_get_admin_dashboard(
  p_rpc_secret text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipments jsonb;
  v_fleet_units jsonb;
  v_drivers jsonb;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT COALESCE(
    jsonb_agg(private.serialize_admin_shipment(s.id) ORDER BY s.created_at DESC, s.tracking_code DESC),
    '[]'::jsonb
  )
  INTO v_shipments
  FROM public.shipments s;

  SELECT COALESCE(
    jsonb_agg(private.serialize_fleet_unit(f.id) ORDER BY f.code ASC),
    '[]'::jsonb
  )
  INTO v_fleet_units
  FROM public.fleet_units f;

  SELECT COALESCE(
    jsonb_agg(private.serialize_driver(d.id) ORDER BY d.code ASC),
    '[]'::jsonb
  )
  INTO v_drivers
  FROM public.drivers d;

  RETURN jsonb_build_object(
    'shipments', v_shipments,
    'fleetUnits', v_fleet_units,
    'drivers', v_drivers
  );
END;
$$;

-- 5.4 Approve and assign fleet + driver atomically
CREATE OR REPLACE FUNCTION public.rpc_approve_and_assign_shipment(
  p_rpc_secret text,
  p_shipment_id uuid,
  p_fleet_unit_id uuid,
  p_driver_id uuid,
  p_scheduled_departure timestamptz,
  p_estimated_arrival timestamptz,
  p_estimated_tariff_idr bigint,
  p_admin_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_fleet public.fleet_units%ROWTYPE;
  v_driver public.drivers%ROWTYPE;
  v_notes text;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  IF p_scheduled_departure IS NULL OR (p_estimated_arrival IS NOT NULL AND p_estimated_arrival < p_scheduled_departure) THEN
    RAISE EXCEPTION 'INVALID_SCHEDULE' USING ERRCODE = '22023';
  END IF;

  IF p_estimated_tariff_idr IS NULL OR p_estimated_tariff_idr < 0 OR p_estimated_tariff_idr > 1000000000 THEN
    RAISE EXCEPTION 'INVALID_TARIFF' USING ERRCODE = '22023';
  END IF;

  v_notes := trim(coalesce(p_admin_notes, ''));
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_ADMIN_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_shipment.status <> 'Menunggu tinjauan' THEN
    RAISE EXCEPTION 'INVALID_SHIPMENT_STATE' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_fleet
  FROM public.fleet_units
  WHERE id = p_fleet_unit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FLEET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_fleet.status <> 'Tersedia' THEN
    RAISE EXCEPTION 'FLEET_UNAVAILABLE' USING ERRCODE = 'P0001';
  END IF;

  SELECT * INTO v_driver
  FROM public.drivers
  WHERE id = p_driver_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_driver.status <> 'Tersedia' THEN
    RAISE EXCEPTION 'DRIVER_UNAVAILABLE' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.shipments
  SET
    status = 'Disetujui',
    stage = 'Pra-pendinginan',
    fleet_unit_id = p_fleet_unit_id,
    driver_id = p_driver_id,
    scheduled_departure = p_scheduled_departure,
    estimated_arrival = p_estimated_arrival,
    estimated_tariff_idr = p_estimated_tariff_idr,
    admin_notes = v_notes,
    approved_at = now(),
    updated_at = now()
  WHERE id = p_shipment_id;

  UPDATE public.fleet_units
  SET status = 'Bertugas', updated_at = now()
  WHERE id = p_fleet_unit_id;

  UPDATE public.drivers
  SET status = 'Bertugas', updated_at = now()
  WHERE id = p_driver_id;

  RETURN private.serialize_admin_shipment(p_shipment_id);
END;
$$;

-- 5.5 Reject shipment request
CREATE OR REPLACE FUNCTION public.rpc_reject_shipment(
  p_rpc_secret text,
  p_shipment_id uuid,
  p_admin_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_notes text;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_notes := trim(coalesce(p_admin_notes, ''));
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_ADMIN_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_shipment.status <> 'Menunggu tinjauan' THEN
    RAISE EXCEPTION 'INVALID_SHIPMENT_STATE' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.shipments
  SET
    status = 'Ditolak',
    stage = NULL,
    admin_notes = v_notes,
    updated_at = now()
  WHERE id = p_shipment_id;

  RETURN private.serialize_admin_shipment(p_shipment_id);
END;
$$;

-- 5.6 Advance operational stage and handle Serah terima POD + resource release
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

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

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
    SET
      status = 'Selesai',
      stage = 'Serah terima',
      pod_received_by = v_pod_recipient,
      pod_notes = v_pod_notes,
      pod_received_at = now(),
      updated_at = now()
    WHERE id = p_shipment_id;

    UPDATE public.fleet_units
    SET status = 'Tersedia', updated_at = now()
    WHERE id = v_shipment.fleet_unit_id AND status = 'Bertugas';

    UPDATE public.drivers
    SET status = 'Tersedia', updated_at = now()
    WHERE id = v_shipment.driver_id AND status = 'Bertugas';
  ELSE
    UPDATE public.shipments
    SET
      stage = p_stage,
      updated_at = now()
    WHERE id = p_shipment_id;
  END IF;

  RETURN private.serialize_admin_shipment(p_shipment_id);
END;
$$;

-- 5.7 Log temperature checkpoint
CREATE OR REPLACE FUNCTION public.rpc_log_temperature_checkpoint(
  p_rpc_secret text,
  p_shipment_id uuid,
  p_checkpoint_label text,
  p_temperature_c numeric,
  p_secondary_temp_c numeric DEFAULT NULL,
  p_recorded_at timestamptz DEFAULT NULL,
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_label text;
  v_notes text;
  v_log public.temperature_logs%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_label := trim(coalesce(p_checkpoint_label, ''));
  v_notes := trim(coalesce(p_notes, ''));

  IF char_length(v_label) < 2 OR char_length(v_label) > 80 THEN
    RAISE EXCEPTION 'INVALID_CHECKPOINT_LABEL' USING ERRCODE = '22023';
  END IF;
  IF p_temperature_c IS NULL OR p_temperature_c < -40.00 OR p_temperature_c > 30.00 THEN
    RAISE EXCEPTION 'INVALID_TEMPERATURE' USING ERRCODE = '22023';
  END IF;
  IF p_secondary_temp_c IS NOT NULL AND (p_secondary_temp_c < -40.00 OR p_secondary_temp_c > 30.00) THEN
    RAISE EXCEPTION 'INVALID_SECONDARY_TEMPERATURE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_notes) > 300 THEN
    RAISE EXCEPTION 'INVALID_LOG_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_shipment.status NOT IN ('Disetujui', 'Selesai') THEN
    RAISE EXCEPTION 'INVALID_SHIPMENT_STATE' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.temperature_logs (
    shipment_id,
    checkpoint_label,
    temperature_c,
    secondary_temp_c,
    recorded_at,
    notes
  ) VALUES (
    p_shipment_id,
    v_label,
    round(p_temperature_c::numeric, 2),
    CASE WHEN p_secondary_temp_c IS NULL THEN NULL ELSE round(p_secondary_temp_c::numeric, 2) END,
    coalesce(p_recorded_at, now()),
    v_notes
  )
  RETURNING * INTO v_log;

  RETURN jsonb_build_object(
    'id', v_log.id,
    'shipmentId', v_log.shipment_id,
    'checkpointLabel', v_log.checkpoint_label,
    'temperatureC', v_log.temperature_c::double precision,
    'secondaryTempC', CASE WHEN v_log.secondary_temp_c IS NULL THEN NULL ELSE v_log.secondary_temp_c::double precision END,
    'recordedAt', v_log.recorded_at,
    'notes', v_log.notes,
    'createdAt', v_log.created_at
  );
END;
$$;

-- 5.8 Update fleet unit maintenance/status (forbids manual Bertugas)
CREATE OR REPLACE FUNCTION public.rpc_update_fleet_unit(
  p_rpc_secret text,
  p_fleet_unit_id uuid,
  p_status text DEFAULT NULL,
  p_last_service_date date DEFAULT NULL,
  p_next_calibration_date date DEFAULT NULL,
  p_maintenance_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_fleet public.fleet_units%ROWTYPE;
  v_next_status text;
  v_notes text;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  IF p_status IS NOT NULL THEN
    IF p_status = 'Bertugas' THEN
      RAISE EXCEPTION 'MANUAL_BERTUGAS_FORBIDDEN' USING ERRCODE = '22023';
    END IF;
    IF p_status NOT IN ('Tersedia', 'Perawatan') THEN
      RAISE EXCEPTION 'INVALID_FLEET_STATUS' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF p_maintenance_notes IS NOT NULL AND char_length(trim(p_maintenance_notes)) > 500 THEN
    RAISE EXCEPTION 'INVALID_MAINTENANCE_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_fleet
  FROM public.fleet_units
  WHERE id = p_fleet_unit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FLEET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_next_status := coalesce(p_status, v_fleet.status);
  IF v_next_status <> v_fleet.status THEN
    IF EXISTS (
      SELECT 1 FROM public.shipments s
      WHERE s.fleet_unit_id = p_fleet_unit_id AND s.status = 'Disetujui'
    ) THEN
      RAISE EXCEPTION 'FLEET_ACTIVE_SHIPMENT' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  v_notes := CASE
    WHEN p_maintenance_notes IS NULL THEN v_fleet.maintenance_notes
    ELSE trim(p_maintenance_notes)
  END;

  UPDATE public.fleet_units
  SET
    status = v_next_status,
    last_service_date = coalesce(p_last_service_date, v_fleet.last_service_date),
    next_calibration_date = coalesce(p_next_calibration_date, v_fleet.next_calibration_date),
    maintenance_notes = v_notes,
    updated_at = now()
  WHERE id = p_fleet_unit_id;

  RETURN private.serialize_fleet_unit(p_fleet_unit_id);
END;
$$;

-- 5.9 Update driver availability/notes (forbids manual Bertugas)
CREATE OR REPLACE FUNCTION public.rpc_update_driver(
  p_rpc_secret text,
  p_driver_id uuid,
  p_status text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_driver public.drivers%ROWTYPE;
  v_next_status text;
  v_notes text;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  IF p_status IS NOT NULL THEN
    IF p_status = 'Bertugas' THEN
      RAISE EXCEPTION 'MANUAL_BERTUGAS_FORBIDDEN' USING ERRCODE = '22023';
    END IF;
    IF p_status NOT IN ('Tersedia', 'Libur') THEN
      RAISE EXCEPTION 'INVALID_DRIVER_STATUS' USING ERRCODE = '22023';
    END IF;
  END IF;

  IF p_notes IS NOT NULL AND char_length(trim(p_notes)) > 500 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_NOTES' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_driver
  FROM public.drivers
  WHERE id = p_driver_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_next_status := coalesce(p_status, v_driver.status);
  IF v_next_status <> v_driver.status THEN
    IF EXISTS (
      SELECT 1 FROM public.shipments s
      WHERE s.driver_id = p_driver_id AND s.status = 'Disetujui'
    ) THEN
      RAISE EXCEPTION 'DRIVER_ACTIVE_SHIPMENT' USING ERRCODE = 'P0001';
    END IF;
  END IF;

  v_notes := CASE
    WHEN p_notes IS NULL THEN v_driver.notes
    ELSE trim(p_notes)
  END;

  UPDATE public.drivers
  SET
    status = v_next_status,
    notes = v_notes,
    updated_at = now()
  WHERE id = p_driver_id;

  RETURN private.serialize_driver(p_driver_id);
END;
$$;

-- 5.10 Cleanup non-seeded test shipment (for E2E test teardown)
CREATE OR REPLACE FUNCTION public.rpc_cleanup_test_shipment(
  p_rpc_secret text,
  p_tracking_code text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_shipment public.shipments%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_tracking_code, '')));
  IF v_code IN (
    'LD-2026-0039',
    'LD-2026-0040',
    'LD-2026-0041',
    'LD-2026-0042',
    'LD-2026-0043',
    'LD-2026-0044'
  ) THEN
    RAISE EXCEPTION 'SEEDED_SHIPMENT_PROTECTED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE tracking_code = v_code
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('deleted', false, 'trackingCode', v_code);
  END IF;

  DELETE FROM public.shipments
  WHERE id = v_shipment.id;

  IF v_shipment.fleet_unit_id IS NOT NULL THEN
    UPDATE public.fleet_units
    SET status = 'Tersedia', updated_at = now()
    WHERE id = v_shipment.fleet_unit_id
      AND status = 'Bertugas'
      AND NOT EXISTS (
        SELECT 1 FROM public.shipments s
        WHERE s.fleet_unit_id = v_shipment.fleet_unit_id AND s.status = 'Disetujui'
      );
  END IF;

  IF v_shipment.driver_id IS NOT NULL THEN
    UPDATE public.drivers
    SET status = 'Tersedia', updated_at = now()
    WHERE id = v_shipment.driver_id
      AND status = 'Bertugas'
      AND NOT EXISTS (
        SELECT 1 FROM public.shipments s
        WHERE s.driver_id = v_shipment.driver_id AND s.status = 'Disetujui'
      );
  END IF;

  RETURN jsonb_build_object('deleted', true, 'trackingCode', v_code);
END;
$$;

-- 6. Grant EXECUTE on scoped RPCs to PostgREST roles (protected by verify_rpc_secret)
GRANT EXECUTE ON FUNCTION public.rpc_create_quote(text, text, text, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_get_shipment_tracking(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_get_admin_dashboard(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_approve_and_assign_shipment(text, uuid, uuid, uuid, timestamptz, timestamptz, bigint, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_reject_shipment(text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_shipment_stage(text, uuid, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_log_temperature_checkpoint(text, uuid, text, numeric, numeric, timestamptz, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_fleet_unit(text, uuid, text, date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_update_driver(text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_cleanup_test_shipment(text, text) TO anon, authenticated;
