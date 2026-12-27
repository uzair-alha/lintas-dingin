-- Mobile-first driver portal PIN and scoped SECURITY DEFINER RPCs

ALTER TABLE public.drivers
  ADD COLUMN IF NOT EXISTS access_pin text NOT NULL DEFAULT '1234'
  CHECK (char_length(trim(access_pin)) BETWEEN 4 AND 12);

-- Driver login (strictly server-verified via rpc_secret)
CREATE OR REPLACE FUNCTION public.rpc_driver_login(
  p_rpc_secret text,
  p_driver_code text,
  p_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_code text;
  v_pin text;
  v_driver public.drivers%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  v_code := upper(trim(coalesce(p_driver_code, '')));
  v_pin := trim(coalesce(p_pin, ''));

  IF v_code = '' OR v_pin = '' THEN
    RAISE EXCEPTION 'INVALID_DRIVER_CREDENTIALS' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_driver
  FROM public.drivers
  WHERE code = v_code;

  IF NOT FOUND OR v_driver.access_pin IS DISTINCT FROM v_pin THEN
    RAISE EXCEPTION 'INVALID_DRIVER_CREDENTIALS' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'id', v_driver.id,
    'code', v_driver.code,
    'name', v_driver.name,
    'status', v_driver.status
  );
END;
$$;

-- Driver workspace (driver profile + active assigned shipment + latest completed shipment)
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
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_driver
  FROM public.drivers
  WHERE id = p_driver_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DRIVER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT id INTO v_active_id
  FROM public.shipments
  WHERE driver_id = p_driver_id AND status = 'Disetujui'
  ORDER BY approved_at DESC NULLS LAST, created_at DESC
  LIMIT 1;

  IF v_active_id IS NULL THEN
    SELECT id INTO v_latest_done_id
    FROM public.shipments
    WHERE driver_id = p_driver_id AND status = 'Selesai'
    ORDER BY pod_received_at DESC NULLS LAST, updated_at DESC
    LIMIT 1;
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

-- Driver stage progression (strict ownership + forward-only transition + auto release on POD)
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
  v_shipment public.shipments%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_shipment.driver_id IS DISTINCT FROM p_driver_id THEN
    RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN (
    public.rpc_update_shipment_stage(
      p_rpc_secret,
      p_shipment_id,
      p_stage,
      p_pod_received_by,
      p_pod_notes
    ) - 'accessCode' - 'adminNotes'
  );
END;
$$;

-- Driver temperature checkpoint log (strict ownership)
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
  v_shipment public.shipments%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_shipment
  FROM public.shipments
  WHERE id = p_shipment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_shipment.driver_id IS DISTINCT FROM p_driver_id THEN
    RAISE EXCEPTION 'DRIVER_SHIPMENT_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN public.rpc_log_temperature_checkpoint(
    p_rpc_secret,
    p_shipment_id,
    p_checkpoint_label,
    p_temperature_c,
    p_secondary_temp_c,
    now(),
    p_notes
  );
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_driver_login(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_get_driver_workspace(text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_driver_update_stage(text, uuid, uuid, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_driver_log_temperature(text, uuid, uuid, text, numeric, numeric, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.rpc_driver_login(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_get_driver_workspace(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_driver_update_stage(text, uuid, uuid, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_driver_log_temperature(text, uuid, uuid, text, numeric, numeric, text) TO anon, authenticated;
