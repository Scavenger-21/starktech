-- ============================================================================
-- Migration: 20261203000001_harden_order_rpcs_and_immutability.sql
-- Description: B5 P0/P2 Backend Integrity Hardening:
--   1. admin_accept_order: Reject orders with missing/deleted product_id or no items
--      before any stock or payment mutation.
--   2. admin_cancel_order: Lock product rows deterministically (ORDER BY product_id ASC FOR UPDATE)
--      before restoring stock, and use scoped app.bypass_order_immutability.
--   3. enforce_order_immutable_fields: Protect confirmed_at, confirmed_by,
--      cancelled_at, cancellation_reason, channel, shipping_address_snapshot,
--      and customer_* fields from direct client/admin UPDATEs.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. P0-B: HARDEN admin_accept_order(UUID) AGAINST MISSING PRODUCT REFERENCES
-- ----------------------------------------------------------------------------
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
  v_item_count INTEGER;
  v_missing_product_count INTEGER;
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

  -- 4. Reject empty orders or items referencing deleted/missing products before any mutation
  SELECT
    COUNT(*)::INTEGER,
    COUNT(*) FILTER (WHERE product_id IS NULL)::INTEGER
  INTO v_item_count, v_missing_product_count
  FROM public.order_items
  WHERE order_id = p_order_id;

  IF v_item_count = 0 THEN
    RAISE EXCEPTION 'Order % has no order items and cannot be accepted', p_order_id;
  END IF;

  IF v_missing_product_count > 0 THEN
    RAISE EXCEPTION 'Order % contains % item(s) referencing missing or deleted products and cannot be accepted',
      p_order_id, v_missing_product_count;
  END IF;

  -- 5. Lock active product rows in deterministic order and verify aggregated stock
  FOR v_item IN
    SELECT
      oi.product_id,
      SUM(oi.quantity)::INTEGER AS total_quantity,
      MIN(oi.product_name) AS product_name
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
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

  -- 6. Atomically deduct stock once per product
  FOR v_item IN
    SELECT
      oi.product_id,
      SUM(oi.quantity)::INTEGER AS total_quantity
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id
    GROUP BY oi.product_id
    ORDER BY oi.product_id ASC
  LOOP
    UPDATE public.products
    SET stock = stock - v_item.total_quantity,
        updated_at = NOW()
    WHERE id = v_item.product_id;
  END LOOP;

  -- 7. Record captured payment idempotently if not already present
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

  -- 8. Transition order status -> processing & payment_status -> captured via scoped bypasses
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

-- ----------------------------------------------------------------------------
-- 2. P0-A: HARDEN admin_cancel_order(UUID, TEXT) WITH DETERMINISTIC ROW LOCKS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_cancel_order(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'Cancelled by Admin'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_item RECORD;
  v_locked_product_id TEXT;
  v_restored BOOLEAN := false;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Stark Tech Administrator role required';
  END IF;

  SELECT id, status, payment_status, confirmed_at, order_number, notes
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

  IF v_order.status = 'cancelled' THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_cancelled', true,
      'orderId', p_order_id,
      'status', 'cancelled',
      'paymentStatus', v_order.payment_status,
      'manualRefundRequired', (v_order.payment_status = 'captured')
    );
  END IF;

  IF v_order.status = 'delivered' THEN
    RAISE EXCEPTION 'Delivered orders cannot be cancelled directly';
  END IF;

  -- Restore stock ONLY if order was in 'processing' AND stock was actually deducted
  IF v_order.status = 'processing' AND (v_order.confirmed_at IS NOT NULL OR v_order.payment_status = 'captured') THEN
    FOR v_item IN
      SELECT
        oi.product_id,
        SUM(oi.quantity)::INTEGER AS total_quantity
      FROM public.order_items oi
      WHERE oi.order_id = p_order_id
        AND oi.product_id IS NOT NULL
      GROUP BY oi.product_id
      ORDER BY oi.product_id ASC
    LOOP
      SELECT id INTO v_locked_product_id
      FROM public.products
      WHERE id = v_item.product_id
      FOR UPDATE;

      IF FOUND THEN
        UPDATE public.products
        SET stock = stock + v_item.total_quantity,
            updated_at = NOW()
        WHERE id = v_item.product_id;
        v_restored := true;
      END IF;
    END LOOP;
  END IF;

  -- Update order status via scoped status guard and immutability bypasses
  PERFORM set_config('app.bypass_order_status_guard', 'true', true);
  PERFORM set_config('app.bypass_order_immutability', 'true', true);

  UPDATE public.orders
  SET status = 'cancelled',
      cancelled_at = NOW(),
      cancellation_reason = p_reason,
      notes = TRIM(BOTH E'\n' FROM CONCAT_WS(
        E'\n',
        NULLIF(notes, ''),
        CASE
          WHEN v_order.status = 'shipped'
            THEN '[Cancelled while SHIPPED — Stock NOT auto-restored pending physical return]'
          ELSE NULL
        END,
        CASE
          WHEN v_order.payment_status = 'captured'
            THEN '[Cancelled with CAPTURED payment — Manual refund review required; payment_status remains captured until refunded]'
          ELSE NULL
        END
      )),
      updated_at = NOW()
  WHERE id = p_order_id;

  PERFORM set_config('app.bypass_order_status_guard', 'false', true);
  PERFORM set_config('app.bypass_order_immutability', 'false', true);

  RETURN jsonb_build_object(
    'success', true,
    'already_cancelled', false,
    'orderId', p_order_id,
    'status', 'cancelled',
    'paymentStatus', v_order.payment_status,
    'manualRefundRequired', (v_order.payment_status = 'captured'),
    'stockRestored', v_restored
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_cancel_order(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_cancel_order(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_order(UUID, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. P2: EXPAND enforce_order_immutable_fields() AUDIT & IDENTITY COVERAGE
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_order_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Allow service_role or explicitly scoped transaction-local RPC bypass
  IF (auth.jwt() ->> 'role') = 'service_role'
     OR current_setting('app.bypass_order_immutability', true) = 'true' THEN
    RETURN NEW;
  END IF;

  -- Block direct client/admin modification of financial, audit, and customer snapshot fields
  IF (OLD.subtotal IS DISTINCT FROM NEW.subtotal) OR
     (OLD.shipping_amount IS DISTINCT FROM NEW.shipping_amount) OR
     (OLD.tax_amount IS DISTINCT FROM NEW.tax_amount) OR
     (OLD.discount_amount IS DISTINCT FROM NEW.discount_amount) OR
     (OLD.total_amount IS DISTINCT FROM NEW.total_amount) OR
     (OLD.payment_status IS DISTINCT FROM NEW.payment_status) OR
     (OLD.currency IS DISTINCT FROM NEW.currency) OR
     (OLD.user_id IS DISTINCT FROM NEW.user_id) OR
     (OLD.order_number IS DISTINCT FROM NEW.order_number) OR
     (OLD.created_at IS DISTINCT FROM NEW.created_at) OR
     (OLD.channel IS DISTINCT FROM NEW.channel) OR
     (OLD.confirmed_at IS DISTINCT FROM NEW.confirmed_at) OR
     (OLD.confirmed_by IS DISTINCT FROM NEW.confirmed_by) OR
     (OLD.cancelled_at IS DISTINCT FROM NEW.cancelled_at) OR
     (OLD.cancellation_reason IS DISTINCT FROM NEW.cancellation_reason) OR
     (OLD.shipping_address_snapshot IS DISTINCT FROM NEW.shipping_address_snapshot) OR
     (OLD.customer_name IS DISTINCT FROM NEW.customer_name) OR
     (OLD.customer_email IS DISTINCT FROM NEW.customer_email) OR
     (OLD.customer_phone IS DISTINCT FROM NEW.customer_phone) THEN
    RAISE EXCEPTION 'Forbidden: Financial and historical order fields cannot be modified directly.';
  END IF;

  IF NEW.status NOT IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid order status: %', NEW.status;
  END IF;

  -- Enforce strict state-machine transitions on direct client UPDATEs
  -- (confirmation and cancellation must use admin_accept_order / admin_cancel_order)
  IF OLD.status IS DISTINCT FROM NEW.status
     AND current_setting('app.bypass_order_status_guard', true) IS DISTINCT FROM 'true' THEN
    IF NOT (
      (OLD.status = 'processing' AND NEW.status = 'shipped') OR
      (OLD.status = 'shipped' AND NEW.status = 'delivered')
    ) THEN
      RAISE EXCEPTION 'Forbidden: Invalid order status transition from % to %. Confirmation and cancellation must use dedicated RPCs.',
        OLD.status, NEW.status;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
