-- Admin CRUD RPCs for creating and deleting fleet units and drivers
-- All functions verify private.verify_rpc_secret(p_rpc_secret) and enforce relational safety.

-- 1. Create fleet unit
CREATE OR REPLACE FUNCTION public.rpc_create_fleet_unit(
  p_rpc_secret text,
  p_code text,
  p_name text,
  p_capacity_kg integer,
  p_volume_m3 numeric,
  p_pallet_capacity integer,
  p_temp_range text,
  p_best_for text,
  p_last_service_date date,
  p_next_calibration_date date,
  p_maintenance_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_name text;
  v_temp_range text;
  v_best_for text;
  v_notes text;
  v_new_id uuid;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_code, '')));
  v_name := trim(coalesce(p_name, ''));
  v_temp_range := trim(coalesce(p_temp_range, ''));
  v_best_for := trim(coalesce(p_best_for, ''));
  v_notes := trim(coalesce(p_maintenance_notes, ''));

  IF char_length(v_code) < 2 OR char_length(v_code) > 24 THEN
    RAISE EXCEPTION 'INVALID_FLEET_CODE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_name) < 2 OR char_length(v_name) > 80 THEN
    RAISE EXCEPTION 'INVALID_FLEET_NAME' USING ERRCODE = '22023';
  END IF;
  IF p_capacity_kg IS NULL OR p_capacity_kg <= 0 OR p_capacity_kg > 100000 THEN
    RAISE EXCEPTION 'INVALID_FLEET_CAPACITY' USING ERRCODE = '22023';
  END IF;
  IF p_volume_m3 IS NULL OR p_volume_m3 <= 0 OR p_volume_m3 > 500 THEN
    RAISE EXCEPTION 'INVALID_FLEET_VOLUME' USING ERRCODE = '22023';
  END IF;
  IF p_pallet_capacity IS NULL OR p_pallet_capacity <= 0 OR p_pallet_capacity > 100 THEN
    RAISE EXCEPTION 'INVALID_FLEET_PALLET' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_temp_range) < 2 OR char_length(v_temp_range) > 60 THEN
    RAISE EXCEPTION 'INVALID_TEMP_RANGE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_best_for) < 2 OR char_length(v_best_for) > 200 THEN
    RAISE EXCEPTION 'INVALID_BEST_FOR' USING ERRCODE = '22023';
  END IF;
  IF p_last_service_date IS NULL OR p_next_calibration_date IS NULL THEN
    RAISE EXCEPTION 'INVALID_FLEET_DATE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_MAINTENANCE_NOTES' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (SELECT 1 FROM public.fleet_units WHERE upper(code) = v_code) THEN
    RAISE EXCEPTION 'FLEET_CODE_EXISTS' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.fleet_units (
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
  ) VALUES (
    v_code,
    v_name,
    p_capacity_kg,
    round(p_volume_m3, 1),
    p_pallet_capacity,
    v_temp_range,
    v_best_for,
    'Tersedia',
    p_last_service_date,
    p_next_calibration_date,
    v_notes
  )
  RETURNING id INTO v_new_id;

  RETURN private.serialize_fleet_unit(v_new_id);
END;
$$;

-- 2. Delete fleet unit (blocked when active or referenced by any shipment history)
CREATE OR REPLACE FUNCTION public.rpc_delete_fleet_unit(
  p_rpc_secret text,
  p_fleet_unit_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_fleet public.fleet_units%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_fleet
  FROM public.fleet_units
  WHERE id = p_fleet_unit_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'FLEET_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_fleet.status = 'Bertugas' THEN
    RAISE EXCEPTION 'FLEET_IN_USE' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (SELECT 1 FROM public.shipments WHERE fleet_unit_id = p_fleet_unit_id) THEN
    RAISE EXCEPTION 'FLEET_HAS_HISTORY' USING ERRCODE = 'P0001';
  END IF;

  DELETE FROM public.fleet_units WHERE id = p_fleet_unit_id;

  RETURN jsonb_build_object('deleted', true, 'id', p_fleet_unit_id, 'code', v_fleet.code);
END;
$$;

-- 3. Create driver
CREATE OR REPLACE FUNCTION public.rpc_create_driver(
  p_rpc_secret text,
  p_code text,
  p_name text,
  p_phone text,
  p_license_type text,
  p_home_hub text,
  p_access_pin text DEFAULT '1234',
  p_notes text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_name text;
  v_phone text;
  v_license text;
  v_hub text;
  v_pin text;
  v_notes text;
  v_new_id uuid;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_code, '')));
  v_name := trim(coalesce(p_name, ''));
  v_phone := trim(coalesce(p_phone, ''));
  v_license := trim(coalesce(p_license_type, ''));
  v_hub := trim(coalesce(p_home_hub, ''));
  v_pin := trim(coalesce(p_access_pin, '1234'));
  v_notes := trim(coalesce(p_notes, ''));

  IF v_pin = '' THEN
    v_pin := '1234';
  END IF;

  IF char_length(v_code) < 2 OR char_length(v_code) > 24 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_CODE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_name) < 2 OR char_length(v_name) > 80 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_NAME' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_phone) < 6 OR char_length(v_phone) > 32 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_PHONE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_license) < 2 OR char_length(v_license) > 32 THEN
    RAISE EXCEPTION 'INVALID_LICENSE_TYPE' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_hub) < 2 OR char_length(v_hub) > 60 THEN
    RAISE EXCEPTION 'INVALID_HOME_HUB' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_pin) < 4 OR char_length(v_pin) > 12 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_PIN' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_notes) > 500 THEN
    RAISE EXCEPTION 'INVALID_DRIVER_NOTES' USING ERRCODE = '22023';
  END IF;

  IF EXISTS (SELECT 1 FROM public.drivers WHERE upper(code) = v_code) THEN
    RAISE EXCEPTION 'DRIVER_CODE_EXISTS' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.drivers (
    code,
    name,
    phone,
    license_type,
    home_hub,
    status,
    access_pin,
    notes
  ) VALUES (
    v_code,
    v_name,
    v_phone,
    v_license,
    v_hub,
    'Tersedia',
    v_pin,
    v_notes
  )
  RETURNING id INTO v_new_id;

  RETURN private.serialize_driver(v_new_id);
END;
$$;

-- 4. Delete driver (blocked when active or referenced by any shipment history)
CREATE OR REPLACE FUNCTION public.rpc_delete_driver(
  p_rpc_secret text,
  p_driver_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_driver public.drivers%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_driver
  FROM public.drivers
  WHERE id = p_driver_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_driver.status = 'Bertugas' THEN
    RAISE EXCEPTION 'DRIVER_IN_USE' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (SELECT 1 FROM public.shipments WHERE driver_id = p_driver_id) THEN
    RAISE EXCEPTION 'DRIVER_HAS_HISTORY' USING ERRCODE = 'P0001';
  END IF;

  DELETE FROM public.drivers WHERE id = p_driver_id;

  RETURN jsonb_build_object('deleted', true, 'id', p_driver_id, 'code', v_driver.code);
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_create_fleet_unit(text, text, text, integer, numeric, integer, text, text, date, date, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_delete_fleet_unit(text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_create_driver(text, text, text, text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_delete_driver(text, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.rpc_create_fleet_unit(text, text, text, integer, numeric, integer, text, text, date, date, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_delete_fleet_unit(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_create_driver(text, text, text, text, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_delete_driver(text, uuid) TO anon, authenticated;
