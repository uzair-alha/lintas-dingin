-- Add edit and delete support for shipment_messages with strict sender ownership checks

ALTER TABLE public.shipment_messages
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NULL;

-- Update message serializer to include isEdited and updatedAt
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
      'message', m.message,
      'createdAt', m.created_at,
      'updatedAt', m.updated_at,
      'isEdited', (m.updated_at IS NOT NULL)
    ) ORDER BY m.created_at ASC)
    FROM public.shipment_messages m
    WHERE m.shipment_id = p_shipment_id
  ), '[]'::jsonb);
$$;
REVOKE ALL ON FUNCTION private.serialize_shipment_messages(uuid) FROM PUBLIC, anon, authenticated;

-- Client edit own message
CREATE OR REPLACE FUNCTION public.rpc_edit_client_message(
  p_rpc_secret text,
  p_tracking_code text,
  p_message_id uuid,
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

  SELECT * INTO v_row FROM public.shipment_messages WHERE id = p_message_id AND shipment_id = v_shipment.id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MESSAGE_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_row.sender_role <> 'client' THEN
    RAISE EXCEPTION 'MESSAGE_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  UPDATE public.shipment_messages SET message = v_msg, updated_at = now() WHERE id = p_message_id RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id, 'shipmentId', v_row.shipment_id, 'senderRole', v_row.sender_role,
    'senderName', v_row.sender_name, 'senderDriverId', v_row.sender_driver_id,
    'message', v_row.message, 'createdAt', v_row.created_at,
    'updatedAt', v_row.updated_at, 'isEdited', true
  );
END;
$$;

-- Client delete own message
CREATE OR REPLACE FUNCTION public.rpc_delete_client_message(
  p_rpc_secret text,
  p_tracking_code text,
  p_message_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_shipment public.shipments%ROWTYPE;
  v_row public.shipment_messages%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_shipment FROM public.shipments WHERE tracking_code = upper(trim(coalesce(p_tracking_code, '')));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SHIPMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  SELECT * INTO v_row FROM public.shipment_messages WHERE id = p_message_id AND shipment_id = v_shipment.id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MESSAGE_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_row.sender_role <> 'client' THEN
    RAISE EXCEPTION 'MESSAGE_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.shipment_messages WHERE id = p_message_id;
  RETURN jsonb_build_object('deleted', true, 'id', p_message_id);
END;
$$;

-- Driver edit own message
CREATE OR REPLACE FUNCTION public.rpc_edit_driver_message(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_message_id uuid,
  p_message text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_msg text;
  v_row public.shipment_messages%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);
  v_msg := trim(coalesce(p_message, ''));
  IF char_length(v_msg) < 1 OR char_length(v_msg) > 800 THEN
    RAISE EXCEPTION 'INVALID_MESSAGE' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_row FROM public.shipment_messages WHERE id = p_message_id AND shipment_id = p_shipment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MESSAGE_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_row.sender_driver_id IS DISTINCT FROM p_driver_id THEN
    RAISE EXCEPTION 'MESSAGE_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  UPDATE public.shipment_messages SET message = v_msg, updated_at = now() WHERE id = p_message_id RETURNING * INTO v_row;

  RETURN jsonb_build_object(
    'id', v_row.id, 'shipmentId', v_row.shipment_id, 'senderRole', v_row.sender_role,
    'senderName', v_row.sender_name, 'senderDriverId', v_row.sender_driver_id,
    'message', v_row.message, 'createdAt', v_row.created_at,
    'updatedAt', v_row.updated_at, 'isEdited', true
  );
END;
$$;

-- Driver delete own message
CREATE OR REPLACE FUNCTION public.rpc_delete_driver_message(
  p_rpc_secret text,
  p_driver_id uuid,
  p_shipment_id uuid,
  p_message_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, pg_temp
AS $$
DECLARE
  v_row public.shipment_messages%ROWTYPE;
BEGIN
  PERFORM private.verify_rpc_secret(p_rpc_secret);

  SELECT * INTO v_row FROM public.shipment_messages WHERE id = p_message_id AND shipment_id = p_shipment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'MESSAGE_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;
  IF v_row.sender_driver_id IS DISTINCT FROM p_driver_id THEN
    RAISE EXCEPTION 'MESSAGE_FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.shipment_messages WHERE id = p_message_id;
  RETURN jsonb_build_object('deleted', true, 'id', p_message_id);
END;
$$;

REVOKE ALL ON FUNCTION public.rpc_edit_client_message(text, text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_delete_client_message(text, text, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_edit_driver_message(text, uuid, uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rpc_delete_driver_message(text, uuid, uuid, uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.rpc_edit_client_message(text, text, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_delete_client_message(text, text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_edit_driver_message(text, uuid, uuid, uuid, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rpc_delete_driver_message(text, uuid, uuid, uuid) TO anon, authenticated;
