-- Add per-shipment private client access code issued upon admin approval

ALTER TABLE public.shipments
  ADD COLUMN IF NOT EXISTS access_code text NULL
  CHECK (access_code IS NULL OR access_code ~ '^[A-Z0-9]{6,12}$');

-- Helper to generate a cryptographically random 6-character readable code
CREATE OR REPLACE FUNCTION private.generate_client_access_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_temp
AS $$
DECLARE
  v_alphabet CONSTANT text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_result text := '';
  v_idx integer;
  v_pos integer;
BEGIN
  v_bytes := gen_random_bytes(6);
  FOR v_idx IN 0..5 LOOP
    v_pos := (get_byte(v_bytes, v_idx) % length(v_alphabet)) + 1;
    v_result := v_result || substr(v_alphabet, v_pos, 1);
  END LOOP;
  RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION private.generate_client_access_code() FROM PUBLIC, anon, authenticated;

-- Seed distinct access codes for approved/completed sample shipments
UPDATE public.shipments SET access_code = 'LD419X' WHERE tracking_code = 'LD-2026-0041' AND access_code IS NULL;
UPDATE public.shipments SET access_code = 'BG39K2' WHERE tracking_code = 'LD-2026-0039' AND access_code IS NULL;
UPDATE public.shipments SET access_code = 'LN40M7' WHERE tracking_code = 'LD-2026-0040' AND access_code IS NULL;
UPDATE public.shipments SET access_code = 'SM42P5' WHERE tracking_code = 'LD-2026-0042' AND access_code IS NULL;
UPDATE public.shipments
SET access_code = private.generate_client_access_code()
WHERE status IN ('Disetujui', 'Selesai') AND access_code IS NULL;

-- Include accessCode in admin shipment serializer (never exposed publicly)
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

-- Issue private access_code atomically upon shipment approval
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
  v_access_code text;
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

  v_access_code := COALESCE(v_shipment.access_code, private.generate_client_access_code());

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
    access_code = v_access_code,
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

-- Verify client tracking code + approved private access code
CREATE OR REPLACE FUNCTION public.rpc_verify_client_tracking_access(
  p_rpc_secret text,
  p_tracking_code text,
  p_access_code text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_access text;
  v_shipment public.shipments%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_tracking_code, '')));
  v_access := upper(trim(coalesce(p_access_code, '')));

  IF v_code !~ '^LD-[0-9]{4}-[0-9]{4,}$' OR v_access !~ '^[A-Z0-9]{6,12}$' THEN
    RAISE EXCEPTION 'INVALID_TRACKING_ACCESS' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE tracking_code = v_code;

  IF NOT FOUND
    OR v_shipment.status NOT IN ('Disetujui', 'Selesai')
    OR v_shipment.access_code IS NULL
    OR v_shipment.access_code IS DISTINCT FROM v_access THEN
    RAISE EXCEPTION 'INVALID_TRACKING_ACCESS' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'authorized', true,
    'trackingCode', v_shipment.tracking_code,
    'status', v_shipment.status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_verify_client_tracking_access(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_verify_client_tracking_access(text, text, text) TO anon, authenticated;
