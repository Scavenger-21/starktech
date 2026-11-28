-- ============================================================================
-- Migration: 20261128000001_accept_order_atomic_workflow.sql
-- Description: Consolidate external payment verification and order acceptance
--              into a single atomic admin RPC: public.admin_accept_order(UUID).
--              - Verifies public.is_admin()
--              - Validates pending order state & aggregated product stock
--              - Deducts inventory atomically once
--              - Records captured payment in public.payments
--              - Transitions order to processing + payment_status = captured
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_accept_order(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_current_stock INTEGER;
  v_existing_captured_payment UUID;
  v_payment_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: STARX LABS Administrator role required';
  END IF;

  -- 1. Lock order row FOR UPDATE to serialize concurrent acceptance requests
  SELECT id, status, payment_status, order_number, total_amount, currency
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

  -- 2. Idempotency guard: already accepted & captured -> no-op
  IF v_order.status = 'processing' AND v_order.payment_status = 'captured' THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_accepted', true,
      'orderId', p_order_id,
      'orderNumber', v_order.order_number,
      'status', v_order.status,
      'paymentStatus', v_order.payment_status
    );
  END IF;

  -- 3. Only eligible pending orders may be accepted
  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Order % cannot be accepted from current status: %', p_order_id, v_order.status;
  END IF;

  IF v_order.payment_status IN ('refunded', 'failed') THEN
    RAISE EXCEPTION 'Order % cannot be accepted with payment status: %', p_order_id, v_order.payment_status;
  END IF;

  -- 4. Lock active product rows in deterministic order and verify aggregated stock
  FOR v_item IN
    SELECT
      oi.product_id,
      SUM(oi.quantity)::INTEGER AS total_quantity,
      MIN(oi.product_name) AS product_name
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
      AND oi.product_id IS NOT NULL
    GROUP BY oi.product_id
    ORDER BY oi.product_id ASC
  LOOP
    SELECT stock INTO v_current_stock
    FROM public.products
    WHERE id = v_item.product_id AND is_active = true
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Active product % not found', v_item.product_name;
    END IF;

    IF v_current_stock < v_item.total_quantity THEN
      RAISE EXCEPTION 'Insufficient stock for % (Available: %, Requested: %)',
        v_item.product_name, v_current_stock, v_item.total_quantity;
    END IF;
  END LOOP;

  -- 5. Atomically deduct stock once per product
  FOR v_item IN
    SELECT
      oi.product_id,
      SUM(oi.quantity)::INTEGER AS total_quantity
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
      AND oi.product_id IS NOT NULL
    GROUP BY oi.product_id
  LOOP
    UPDATE public.products
    SET stock = stock - v_item.total_quantity,
        updated_at = NOW()
    WHERE id = v_item.product_id;
  END LOOP;

  -- 6. Record captured payment idempotently if not already present
  SELECT id INTO v_existing_captured_payment
  FROM public.payments
  WHERE order_id = p_order_id
    AND status = 'captured'
  LIMIT 1;

  IF v_existing_captured_payment IS NULL THEN
    INSERT INTO public.payments (
      order_id,
      provider,
      provider_order_id,
      provider_payment_id,
      amount,
      currency,
      status
    ) VALUES (
      p_order_id,
      'whatsapp_manual',
      v_order.order_number,
      'ADMIN_ACCEPTED_' || TO_CHAR(NOW(), 'YYYYMMDDHH24MISS'),
      ROUND(v_order.total_amount, 2),
      COALESCE(v_order.currency, 'INR'),
      'captured'
    )
    RETURNING id INTO v_payment_id;
  ELSE
    v_payment_id := v_existing_captured_payment;
  END IF;

  -- 7. Transition order status -> processing & payment_status -> captured via scoped bypasses
  PERFORM set_config('app.bypass_order_status_guard', 'true', true);
  PERFORM set_config('app.bypass_order_immutability', 'true', true);

  UPDATE public.orders
  SET status = 'processing',
      payment_status = 'captured',
      confirmed_at = NOW(),
      confirmed_by = auth.uid(),
      notes = COALESCE(NULLIF(notes, '') || E'\n', '') || '[Order Accepted & Payment Confirmed by Admin]',
      updated_at = NOW()
  WHERE id = p_order_id;

  PERFORM set_config('app.bypass_order_status_guard', 'false', true);
  PERFORM set_config('app.bypass_order_immutability', 'false', true);

  RETURN jsonb_build_object(
    'success', true,
    'already_accepted', false,
    'orderId', p_order_id,
    'orderNumber', v_order.order_number,
    'paymentId', v_payment_id,
    'status', 'processing',
    'paymentStatus', 'captured'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_accept_order(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_accept_order(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_accept_order(UUID) TO authenticated;
