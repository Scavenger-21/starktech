-- ============================================================================
-- Migration: 20261127000001_whatsapp_commerce_system.sql
-- Description: WhatsApp Commerce Architecture — Safe Order Submission,
--              Admin Confirmation, Atomic Stock Deduction, Payment Recording,
--              and Scoped Guest Confirmation Access
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORDERS TABLE ENHANCEMENTS
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS channel TEXT NOT NULL DEFAULT 'whatsapp'
    CHECK (channel IN ('whatsapp', 'direct', 'manual')),
  ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS confirmed_by UUID REFERENCES public.profiles(id),
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT;

CREATE INDEX IF NOT EXISTS orders_channel_idx ON public.orders(channel);
CREATE INDEX IF NOT EXISTS orders_payment_status_idx ON public.orders(payment_status);

-- ----------------------------------------------------------------------------
-- 2. STOCK RESTORATION HELPER (INCREMENT STOCK)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.increment_stock(
  p_product_id TEXT,
  p_quantity INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_new_stock INTEGER;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Invalid increment quantity: %', p_quantity;
  END IF;

  UPDATE public.products
  SET stock = stock + p_quantity,
      updated_at = NOW()
  WHERE id = p_product_id
  RETURNING stock INTO v_new_stock;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product with ID % not found for stock restoration', p_product_id;
  END IF;

  RETURN v_new_stock;
END;
$$;

REVOKE ALL ON FUNCTION public.increment_stock(TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.increment_stock(TEXT, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.increment_stock(TEXT, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.increment_stock(TEXT, INTEGER) TO service_role;

-- ----------------------------------------------------------------------------
-- 3. SUBMIT WHATSAPP ORDER (CLIENT RPC — GUEST & AUTHENTICATED)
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
  v_agg RECORD;
  v_prod RECORD;
  v_qty INTEGER;
  v_unit_price NUMERIC(10, 2);
  v_line_subtotal NUMERIC(10, 2);
  v_attempts INTEGER := 0;
BEGIN
  -- 1. Identify user (NULL for guest, auth.uid() for authenticated)
  v_user_id := auth.uid();

  -- 2. Validate customer contact info
  IF p_customer_name IS NULL OR TRIM(p_customer_name) = '' THEN
    RAISE EXCEPTION 'Customer name is required';
  END IF;
  IF p_customer_email IS NULL OR TRIM(p_customer_email) = '' THEN
    RAISE EXCEPTION 'Customer email is required';
  END IF;
  IF p_customer_phone IS NULL OR TRIM(p_customer_phone) = '' THEN
    RAISE EXCEPTION 'Customer phone is required';
  END IF;
  IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Order items cannot be empty';
  END IF;

  -- 3. Validate individual line items & compute authoritative subtotal
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;
    IF v_qty IS NULL OR v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %', v_item->>'productId';
    END IF;

    SELECT id, name, price, stock, is_active INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'productId') AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Active product % not found', v_item->>'productId';
    END IF;

    v_unit_price := v_prod.price;
    v_line_subtotal := v_unit_price * v_qty;
    v_subtotal := v_subtotal + v_line_subtotal;
  END LOOP;

  -- 3b. Validate aggregated stock per productId across duplicate line items
  FOR v_agg IN
    SELECT
      elem->>'productId' AS product_id,
      SUM((elem->>'quantity')::INTEGER)::INTEGER AS total_qty
    FROM jsonb_array_elements(p_items) AS elem
    GROUP BY elem->>'productId'
  LOOP
    SELECT id, name, stock INTO v_prod
    FROM public.products
    WHERE id = v_agg.product_id AND is_active = true;

    IF v_prod.stock < v_agg.total_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (Available: %, Requested: %)',
        v_prod.name, v_prod.stock, v_agg.total_qty;
    END IF;
  END LOOP;

  -- 4. Insert order row with bounded retry for order_number uniqueness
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

      EXIT; -- Insert succeeded
    EXCEPTION
      WHEN unique_violation THEN
        IF v_attempts >= 5 THEN
          RAISE EXCEPTION 'Unable to generate a unique order number after % attempts', v_attempts;
        END IF;
    END;
  END LOOP;

  -- 5. Insert line items
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::INTEGER;

    SELECT id, name, price INTO v_prod
    FROM public.products
    WHERE id = (v_item->>'productId');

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

  -- Stock deduction is deferred to admin confirmation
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
-- 4. SCOPED GUEST ORDER CONFIRMATION LOOKUP (UUID CAPABILITY ONLY)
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

  -- Strictly scoped to genuine guest orders (user_id IS NULL) matched by secret UUID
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

  -- Strip street/PII; return only regional confirmation summary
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
-- 5. ADMIN ORDER CONFIRMATION RPC (ATOMIC AGGREGATED STOCK DEDUCTION)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_confirm_order(p_order_id UUID)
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
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Stark Tech Administrator role required';
  END IF;

  -- Lock order row
  SELECT id, status, payment_status, order_number
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

  IF v_order.status = 'processing' THEN
    RETURN jsonb_build_object('success', true, 'already_confirmed', true, 'status', v_order.status);
  END IF;

  IF v_order.status IN ('shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Order % cannot be confirmed from current status: %', p_order_id, v_order.status;
  END IF;

  -- Lock product rows in deterministic order and verify aggregated stock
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

  -- Decrement stock atomically using aggregated quantities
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

  -- Transition status to processing via scoped status guard bypass
  PERFORM set_config('app.bypass_order_status_guard', 'true', true);
  UPDATE public.orders
  SET status = 'processing',
      confirmed_at = NOW(),
      confirmed_by = auth.uid(),
      updated_at = NOW()
  WHERE id = p_order_id;
  PERFORM set_config('app.bypass_order_status_guard', 'false', true);

  RETURN jsonb_build_object(
    'success', true,
    'orderId', p_order_id,
    'orderNumber', v_order.order_number,
    'status', 'processing'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_confirm_order(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_confirm_order(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_confirm_order(UUID) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. ADMIN PAYMENT RECORDING RPC (COD-AWARE & SCOPED TRIGGER BYPASS)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_record_order_payment(
  p_order_id UUID,
  p_provider TEXT,
  p_provider_payment_id TEXT,
  p_amount NUMERIC(10, 2),
  p_notes TEXT DEFAULT NULL,
  p_cod_collected BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order RECORD;
  v_existing_cod_id UUID;
  v_payment_id UUID;
  v_payment_status TEXT;
  v_order_payment_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Stark Tech Administrator role required';
  END IF;

  IF p_provider NOT IN ('upi', 'bank_transfer', 'cod', 'razorpay') THEN
    RAISE EXCEPTION 'Invalid payment provider: %. Allowed: upi, bank_transfer, cod, razorpay', p_provider;
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid payment amount: %. Amount must be greater than zero.', p_amount;
  END IF;

  IF p_amount > 10000000.00 THEN
    RAISE EXCEPTION 'Payment amount % exceeds maximum allowed transaction limit.', p_amount;
  END IF;

  -- Lock order row FOR UPDATE to serialize concurrent payment attempts
  SELECT id, order_number, status, total_amount, payment_status, notes
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order with ID % not found', p_order_id;
  END IF;

  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot record payment for a cancelled order';
  END IF;

  -- Prevent duplicate full-payment captures idempotently
  IF v_order.payment_status = 'captured' THEN
    RETURN jsonb_build_object(
      'success', true,
      'already_captured', true,
      'orderId', p_order_id,
      'paymentStatus', 'captured'
    );
  END IF;

  -- COD integrity: cannot mark COD captured unless order is delivered and cash collected
  IF p_provider = 'cod' THEN
    IF p_cod_collected THEN
      IF v_order.status <> 'delivered' THEN
        RAISE EXCEPTION 'COD payment cannot be marked collected/captured before order is delivered (current status: %)', v_order.status;
      END IF;
      IF p_amount < v_order.total_amount THEN
        RAISE EXCEPTION 'Insufficient payment amount: received %, required full order total %', p_amount, v_order.total_amount;
      END IF;
      v_payment_status := 'captured';
      v_order_payment_status := 'captured';
    ELSE
      -- Prevent duplicate uncollected COD preference records
      SELECT id INTO v_existing_cod_id
      FROM public.payments
      WHERE order_id = p_order_id
        AND provider = 'cod'
        AND status = 'created'
      LIMIT 1;

      IF FOUND THEN
        RETURN jsonb_build_object(
          'success', true,
          'already_recorded', true,
          'paymentId', v_existing_cod_id,
          'orderId', p_order_id,
          'paymentStatus', v_order.payment_status,
          'recordStatus', 'created'
        );
      END IF;

      v_payment_status := 'created';
      v_order_payment_status := v_order.payment_status; -- Remains unpaid until collected
    END IF;
  ELSE
    -- Full-payment capture for UPI / Bank Transfer / Razorpay requires full authoritative order total
    IF p_amount < v_order.total_amount THEN
      RAISE EXCEPTION 'Insufficient payment amount: received %, required full order total %', p_amount, v_order.total_amount;
    END IF;
    v_payment_status := 'captured';
    v_order_payment_status := 'captured';
  END IF;

  -- Insert payment record with exact validated amount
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
    p_provider,
    v_order.order_number,
    COALESCE(NULLIF(TRIM(p_provider_payment_id), ''), CASE WHEN p_provider = 'cod' AND NOT p_cod_collected THEN 'COD_PENDING' ELSE 'MANUAL_CONFIRMED' END),
    p_amount,
    'INR',
    v_payment_status
  )
  RETURNING id INTO v_payment_id;

  -- Update order payment_status only via scoped transaction-local bypass
  IF v_order_payment_status IS DISTINCT FROM v_order.payment_status OR p_notes IS NOT NULL THEN
    PERFORM set_config('app.bypass_order_immutability', 'true', true);
    UPDATE public.orders
    SET payment_status = v_order_payment_status,
        notes = CASE
          WHEN p_notes IS NOT NULL THEN COALESCE(notes || E'\n', '') || '[Payment ' || UPPER(v_payment_status) || ']: ' || p_notes
          ELSE notes
        END,
        updated_at = NOW()
    WHERE id = p_order_id;
    PERFORM set_config('app.bypass_order_immutability', 'false', true);
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'paymentId', v_payment_id,
    'orderId', p_order_id,
    'paymentStatus', v_order_payment_status,
    'recordStatus', v_payment_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_record_order_payment(UUID, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_record_order_payment(UUID, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_record_order_payment(UUID, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. ADMIN ORDER CANCELLATION RPC (RESTORES STOCK ONLY FOR PROCESSING ORDERS)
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
    RETURN jsonb_build_object('success', true, 'already_cancelled', true);
  END IF;

  IF v_order.status = 'delivered' THEN
    RAISE EXCEPTION 'Delivered orders cannot be cancelled directly';
  END IF;

  -- Automatically restore stock ONLY if order was in 'processing' AND stock was actually deducted (confirmed_at or captured)
  IF v_order.status = 'processing' AND (v_order.confirmed_at IS NOT NULL OR v_order.payment_status = 'captured') THEN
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
      SET stock = stock + v_item.total_quantity,
          updated_at = NOW()
      WHERE id = v_item.product_id;
    END LOOP;
    v_restored := true;
  END IF;

  -- Update order status via scoped status guard bypass
  PERFORM set_config('app.bypass_order_status_guard', 'true', true);
  UPDATE public.orders
  SET status = 'cancelled',
      cancelled_at = NOW(),
      cancellation_reason = p_reason,
      notes = CASE
        WHEN v_order.status = 'shipped' THEN COALESCE(notes || E'\n', '') || '[Cancelled while SHIPPED — Stock NOT auto-restored pending physical return]'
        ELSE notes
      END,
      updated_at = NOW()
  WHERE id = p_order_id;
  PERFORM set_config('app.bypass_order_status_guard', 'false', true);

  RETURN jsonb_build_object(
    'success', true,
    'orderId', p_order_id,
    'status', 'cancelled',
    'stockRestored', v_restored
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_cancel_order(UUID, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_cancel_order(UUID, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_cancel_order(UUID, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. STRICT IMMUTABILITY TRIGGER (NO GENERIC ADMIN BYPASS)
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

  -- Block direct client modification (including admin client UPDATE) of financial/historical fields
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

  -- Enforce strict state-machine transitions on direct client UPDATEs
  -- (confirmation and cancellation must use admin_confirm_order / admin_cancel_order)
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
