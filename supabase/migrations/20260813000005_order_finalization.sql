-- ============================================================================
-- STARK TECH ATOMIC ORDER PAYMENT FINALIZATION
-- Migration: 20260813000005_order_finalization.sql
-- ============================================================================

CREATE OR REPLACE FUNCTION public.finalize_order_payment(
  p_order_id UUID,
  p_provider_payment_id TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_current_stock INTEGER;
BEGIN
  -- 1. Lock the order row FOR UPDATE to enforce exclusive serial processing
  SELECT id, status, payment_status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

  -- 2. Validate Order State:
  --    - Already captured: Idempotently return success without re-decrementing stock.
  --    - Cancelled / Refunded / Invalid: Reject finalization attempt.
  IF v_order.payment_status = 'captured' THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_processed', true,
      'status', v_order.status,
      'payment_status', v_order.payment_status
    );
  END IF;

  IF v_order.status = 'cancelled' OR v_order.payment_status IN ('refunded', 'failed') THEN
    RAISE EXCEPTION 'Order % cannot be finalized from state (status: %, payment_status: %)',
      p_order_id, v_order.status, v_order.payment_status;
  END IF;

  -- 3. Lock all product rows in deterministic order and verify stock availability
  FOR v_item IN
    SELECT product_id, quantity, product_name
    FROM public.order_items
    WHERE order_id = p_order_id
    ORDER BY product_id ASC
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      SELECT stock INTO v_current_stock
      FROM public.products
      WHERE id = v_item.product_id AND is_active = true
      FOR UPDATE;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Active product % (%) not found for order finalization', v_item.product_name, v_item.product_id;
      END IF;

      IF v_current_stock < v_item.quantity THEN
        RAISE EXCEPTION 'Insufficient stock for product % (Available: %, Requested: %)',
          v_item.product_name, v_current_stock, v_item.quantity;
      END IF;
    END IF;
  END LOOP;

  -- 4. Perform atomic stock decrements for all items
  FOR v_item IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
  LOOP
    IF v_item.product_id IS NOT NULL THEN
      UPDATE public.products
      SET stock = stock - v_item.quantity,
          updated_at = NOW()
      WHERE id = v_item.product_id;
    END IF;
  END LOOP;

  -- 5. Mark order as captured and processing
  UPDATE public.orders
  SET payment_status = 'captured',
      status = 'processing',
      updated_at = NOW()
  WHERE id = p_order_id;

  -- 6. Update payment record to captured
  UPDATE public.payments
  SET status = 'captured',
      provider_payment_id = COALESCE(p_provider_payment_id, provider_payment_id),
      updated_at = NOW()
  WHERE order_id = p_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'already_processed', false,
    'status', 'processing',
    'payment_status', 'captured'
  );
END;
$$;

-- Strict Security Hardening: Revoke execute from public/anon/authenticated; grant to service_role ONLY
REVOKE ALL ON FUNCTION public.finalize_order_payment(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.finalize_order_payment(UUID, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.finalize_order_payment(UUID, TEXT) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.finalize_order_payment(UUID, TEXT) TO service_role;
