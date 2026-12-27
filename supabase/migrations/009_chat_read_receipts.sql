-- Real read receipts for shipment_messages

ALTER TABLE public.shipment_messages
  ADD COLUMN IF NOT EXISTS read_at timestamptz NULL;

CREATE OR REPLACE FUNCTION private.serialize_shipment_messages(p_shipment_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
  SELECT COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'id', m.id,
      'shipmentId', m.shipment_id,
      'senderRole', m.sender_role,
      'senderName', m.sender_name,
      'senderDriverId', m.sender_driver_id,
      'message', CASE WHEN m.deleted_at IS NOT NULL THEN 'Pesan ini telah dihapus' ELSE m.message END,
      'createdAt', m.created_at,
      'updatedAt', m.updated_at,
      'deletedAt', m.deleted_at,
      'readAt', m.read_at,
      'isEdited', (m.updated_at IS NOT NULL AND m.deleted_at IS NULL),
      'isDeleted', (m.deleted_at IS NOT NULL),
      'isRead', (m.read_at IS NOT NULL)
    ) ORDER BY m.created_at ASC)
    FROM public.shipment_messages m
    WHERE m.shipment_id = p_shipment_id
  ), '[]'::jsonb);
$$;
REVOKE ALL ON FUNCTION private.serialize_shipment_messages(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.rpc_mark_client_messages_read(
  p_rpc_secret text,
  p_tracking_code text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment_id uuid;
  v_updated integer;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT id INTO v_shipment_id
  FROM public.shipments
  WHERE tracking_code = upper(trim(coalesce(p_tracking_code, '')));

  IF v_shipment_id IS NULL THEN
    RETURN 0;
  END IF;

  UPDATE public.shipment_messages
  SET read_at = now()
  WHERE shipment_id = v_shipment_id
    AND sender_role IN ('driver', 'co_driver', 'admin')
    AND read_at IS NULL
    AND deleted_at IS NULL;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

CREATE OR REPLACE FUNCTION public.rpc_mark_driver_messages_read(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_authorized boolean;
  v_updated integer;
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
    RETURN 0;
  END IF;

  UPDATE public.shipment_messages
  SET read_at = now()
  WHERE shipment_id = p_shipment_id
    AND sender_role IN ('client', 'admin')
    AND read_at IS NULL
    AND deleted_at IS NULL;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_mark_client_messages_read(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_mark_driver_messages_read(text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rpc_mark_client_messages_read(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_mark_driver_messages_read(text, uuid, uuid) TO anon, authenticated;
