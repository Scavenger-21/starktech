-- ============================================================================
-- STARX LABS — PRODUCTION ROLLOUT SCRIPT (aivdfxfnsukpwjuplays)
-- File: docs/production-rollout/20261129_production_whatsapp_rollout.sql
-- Purpose: Apply only the missing WhatsApp checkout, guest confirmation,
--          admin acceptance/cancellation, trigger bypasses, and narrow grants
--          required by the WhatsApp-only release while preserving all 5
--          historical Production orders with channel = 'legacy'.
--
-- Excluded (not called by active application):
--   - increment_stock()
--   - admin_confirm_order()
--   - admin_record_order_payment() / 20261127000003
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. ORDERS TABLE ENHANCEMENTS (PRESERVING HISTORICAL PROVENANCE)
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'legacy'
    CHECK (channel IN ('whatsapp', 'direct', 'manual', 'legacy')),
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confirmed_by UUID,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

-- New orders created after this rollout default to 'whatsapp'
ALTER TABLE public.orders
  ALTER COLUMN channel SET DEFAULT 'whatsapp';

-- Ensure confirmed_by references auth.users(id) ON DELETE SET NULL
DO $$
DECLARE
  v_conname TEXT;
BEGIN
  FOR v_conname IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    JOIN pg_namespace n ON n.oid = t.relnamespace
    JOIN pg_attribute a ON a.attrelid = t.oid AND a.attnum = ANY(c.conkey)
    WHERE n.nspname = 'public'
      AND t.relname = 'orders'
      AND c.contype = 'f'
      AND array_length(c.conkey, 1) = 1
      AND a.attname = 'confirmed_by'
  LOOP
    EXECUTE format('ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS %I', v_conname);
  END LOOP;

  ALTER TABLE public.orders
    ADD CONSTRAINT orders_confirmed_by_fkey
    FOREIGN KEY (confirmed_by)
    REFERENCES auth.users(id)
    ON DELETE SET NULL;
END $$;

CREATE INDEX IF NOT EXISTS orders_channel_idx ON public.orders(channel);
CREATE INDEX IF NOT EXISTS orders_payment_status_idx ON public.orders(payment_status);

-- ----------------------------------------------------------------------------
-- 2. SUBMIT WHATSAPP ORDER RPC (GUEST & AUTHENTICATED)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_whatsapp_order(
  p_items JSONB,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_shipping_address JSONB,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_subtotal NUMERIC(10, 2) := 0;
  v_item JSONB;
  v_product_id TEXT;
  v_qty_text TEXT;
  v_agg RECORD;
  v_prod RECORD;
  v_qty INTEGER;
  v_unit_price NUMERIC(10, 2);
  v_line_subtotal NUMERIC(10, 2);
  v_attempts INTEGER := 0;
BEGIN
  v_user_id := auth.uid();

  IF p_customer_name IS NULL OR TRIM(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;
  IF p_customer_email IS NULL OR TRIM(p_customer_email) = '' THEN
    RAISE EXCEPTION 'Customer email is required';
  END IF;
  IF p_customer_phone IS NULL OR TRIM(p_customer_phone) = '' THEN
    RAISE EXCEPTION 'Customer phone is required';
  END IF;
  IF p_shipping_address IS NOT NULL AND jsonb_typeof(p_shipping_address) <> 'object' THEN
    RAISE EXCEPTION 'Shipping address must be a JSON object';
  END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order items must be a non-empty JSON array';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'Each order item must be a JSON object';
    END IF;

    v_product_id := NULLIF(TRIM(COALESCE(v_item->>'productId', '')), '');
    IF v_product_id IS NULL THEN
      RAISE EXCEPTION 'Each order item must include a valid productId';
    END IF;

    v_qty_text := TRIM(COALESCE(v_item->>'quantity', ''));
    IF v_qty_text !~ '^[0-9]+$' OR LENGTH(v_qty_text) > 6 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_product_id;
    END IF;

    v_qty := v_qty_text::INTEGER;
    IF v_qty <= 0 OR v_qty > 100000 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_product_id;
    END IF;

    IF v_item->'selectedVariants' IS NOT NULL AND jsonb_typeof(v_item->'selectedVariants') <> 'object' THEN
      RAISE EXCEPTION 'selectedVariants must be a JSON object for product %', v_product_id;
    END IF;

    SELECT id, name, price, stock, is_active INTO v_prod
    FROM public.products
    WHERE id = v_product_id AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Active product % not found', v_product_id;
    END IF;

    v_unit_price := v_prod.price;
    v_line_subtotal := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_subtotal;
  END LOOP;

  FOR v_agg IN
    SELECT
      TRIM(elem->>'productId') AS product_id,
      SUM((elem->>'quantity')::INTEGER)::INTEGER AS total_qty
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY TRIM(elem->>'productId')
  LOOP
    SELECT id, name, stock INTO v_prod
    FROM public.products
    WHERE id = v_agg.product_id AND is_active = true;

    IF v_prod.stock < v_agg.total_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (Available: %, Requested: %)',
        v_prod.name, v_prod.stock, v_agg.total_qty;
    END IF;
  END LOOP;

  LOOP
    v_attempts := v_attempts + 1;
    v_order_number := 'ST-' || TO_CHAR(NOW(), 'YYYY') || '-' || LPAD(FLOOR(RANDOM() * 90000 + 10000)::TEXT, 5, '0');

    BEGIN
      INSERT INTO public.orders (
        user_id,
        order_number,
        status,
        payment_status,
        currency,
        subtotal,
        shipping_amount,
        tax_amount,
        discount_amount,
        total_amount,
        shipping_address_snapshot,
        customer_name,
        customer_email,
        customer_phone,
        notes,
        channel
      ) VALUES (
        v_user_id,
        v_order_number,
        'pending',
        'unpaid',
        'INR',
        v_subtotal,
        0.00,
        0.00,
        0.00,
        v_subtotal,
        COALESCE(p_shipping_address, '{}'::jsonb),
        TRIM(p_customer_name),
        TRIM(p_customer_email),
        TRIM(p_customer_phone),
        p_notes,
        'whatsapp'
      )
      RETURNING id INTO v_order_id;

      EXIT;
    EXCEPTION
      WHEN unique_violation THEN
        IF v_attempts >= 5 THEN
          RAISE EXCEPTION 'Unable to generate a unique order number after % attempts', v_attempts;
        END IF;
    END;
  END LOOP;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := TRIM(v_item->>'productId');
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT id, name, price INTO v_prod
    FROM public.products
    WHERE id = v_product_id;

    v_unit_price := v_prod.price;
    v_line_subtotal := v_unit_price * v_qty;

    INSERT INTO public.order_items (
      order_id,
      product_id,
      product_name,
      quantity,
      unit_price,
      subtotal,
      selected_variants,
      customization_summary
    ) VALUES (
      v_order_id,
      v_prod.id,
      v_prod.name,
      v_qty,
      v_unit_price,
      v_line_subtotal,
      COALESCE(v_item->'selectedVariants', '{}'::jsonb),
      v_item->>'customizationSummary'
    );
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'subtotal', v_subtotal,
    'totalAmount', v_subtotal,
    'status', 'pending',
    'paymentStatus', 'unpaid'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_whatsapp_order(JSONB, TEXT, TEXT, TEXT, JSONB, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_whatsapp_order(JSONB, TEXT, TEXT, TEXT, JSONB, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.submit_whatsapp_order(JSONB, TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. SCOPED GUEST ORDER CONFIRMATION LOOKUP
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_guest_order_confirmation(p_order_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_items JSONB;
  v_addr JSONB;
BEGIN
  IF p_order_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT
    id,
    order_number,
    status,
    payment_status,
    currency,
    total_amount,
    shipping_address_snapshot,
    created_at
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
    AND user_id IS NULL;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'name', oi.product_name,
        'quantity', oi.quantity,
        'price', oi.unit_price,
        'subtotal', oi.subtotal,
        'selectedVariants', oi.selected_variants,
        'customizationSummary', oi.customization_summary,
        'image', COALESCE(p.image, 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?q=80&w=600&auto=format&fit=crop')
      )
    ),
    '[]'::jsonb
  )
  INTO v_items
  FROM public.order_items oi
  LEFT JOIN public.products p ON p.id = oi.product_id
  WHERE oi.order_id = p_order_id;

  v_addr := jsonb_build_object(
    'city', v_order.shipping_address_snapshot->>'city',
    'state', v_order.shipping_address_snapshot->>'state',
    'pin', v_order.shipping_address_snapshot->>'pin',
    'country', COALESCE(v_order.shipping_address_snapshot->>'country', 'India')
  );

  RETURN jsonb_build_object(
    'id', v_order.id,
    'orderNumber', v_order.order_number,
    'status', v_order.status,
    'paymentStatus', v_order.payment_status,
    'currency', v_order.currency,
    'total', v_order.total_amount,
    'createdAt', v_order.created_at,
    'shippingAddress', v_addr,
    'items', v_items
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_guest_order_confirmation(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_guest_order_confirmation(UUID) TO anon;
GRANT EXECUTE ON FUNCTION public.get_guest_order_confirmation(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. ADMIN ORDER CANCELLATION RPC (RESTORES STOCK ONLY FOR PROCESSING ORDERS)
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

  -- Restore stock ONLY when order was accepted/confirmed ('processing')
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
      PERFORM 1 FROM public.products WHERE id = v_item.product_id FOR UPDATE;
      UPDATE public.products
      SET stock = stock + v_item.total_quantity,
          updated_at = NOW()
      WHERE id = v_item.product_id;
    END LOOP;
    v_restored := true;
  END IF;

  -- Never mark payment_status as 'refunded' automatically; preserve 'captured' and record audit note
  PERFORM set_config('app.bypass_order_status_guard', 'true', true);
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
-- 5. STRICT IMMUTABILITY & STATE-MACHINE TRIGGER FUNCTION
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_order_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (auth.jwt() ->> 'role') = 'service_role'
     OR current_setting('app.bypass_order_immutability', true) = 'true' THEN
    RETURN NEW;
  END IF;

  IF (OLD.subtotal IS DISTINCT FROM NEW.subtotal) OR
     (OLD.shipping_amount IS DISTINCT FROM NEW.shipping_amount) OR
     (OLD.tax_amount IS DISTINCT FROM NEW.tax_amount) OR
     (OLD.discount_amount IS DISTINCT FROM NEW.discount_amount) OR
     (OLD.total_amount IS DISTINCT FROM NEW.total_amount) OR
     (OLD.payment_status IS DISTINCT FROM NEW.payment_status) OR
     (OLD.currency IS DISTINCT FROM NEW.currency) OR
     (OLD.user_id IS DISTINCT FROM NEW.user_id) OR
     (OLD.order_number IS DISTINCT FROM NEW.order_number) OR
     (OLD.created_at IS DISTINCT FROM NEW.created_at) THEN
    RAISE EXCEPTION 'Forbidden: Financial and historical order fields cannot be modified directly.';
  END IF;

  IF NEW.status NOT IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid order status: %', NEW.status;
  END IF;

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

-- ----------------------------------------------------------------------------
-- 6. ATOMIC ADMIN ORDER ACCEPTANCE RPC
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
  v_existing_captured_payment UUID;
  v_payment_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: STARX LABS Administrator role required';
  END IF;

  SELECT id, status, payment_status, order_number, total_amount, currency
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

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

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Order % cannot be accepted from current status: %', p_order_id, v_order.status;
  END IF;

  IF v_order.payment_status IN ('refunded', 'failed') THEN
    RAISE EXCEPTION 'Order % cannot be accepted with payment status: %', p_order_id, v_order.payment_status;
  END IF;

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
-- 7. NARROW TABLE PRIVILEGES (RLS REMAINS ENABLED)
-- ----------------------------------------------------------------------------
GRANT SELECT ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.customization_requests TO authenticated;

-- SELECT is already granted to service_role on public.orders; grant UPDATE only for update-order-status
GRANT UPDATE ON public.orders TO service_role;

COMMIT;

NOTIFY pgrst, 'reload schema';
