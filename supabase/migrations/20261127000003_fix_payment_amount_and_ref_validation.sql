-- ============================================================================
-- Migration: 20261127000003_fix_payment_amount_and_ref_validation.sql
-- Description: Enforce exact order total matching (reject underpayments and
--              overpayments) and require non-empty payment reference for
--              captured payments in public.admin_record_order_payment.
-- ============================================================================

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
  v_trimmed_ref TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: Stark Tech Administrator role required';
  END IF;

  IF p_provider NOT IN ('upi', 'bank_transfer', 'cod', 'razorpay') THEN
    RAISE EXCEPTION 'Invalid payment provider: %. Allowed: upi, bank_transfer, cod, razorpay', p_provider;
  END IF;

  IF p_amount IS NULL OR ROUND(p_amount, 2) <= 0 THEN
    RAISE EXCEPTION 'Invalid payment amount: %. Amount must be greater than zero.', p_amount;
  END IF;

  IF ROUND(p_amount, 2) > 10000000.00 THEN
    RAISE EXCEPTION 'Payment amount % exceeds maximum allowed transaction limit.', p_amount;
  END IF;

  v_trimmed_ref := NULLIF(TRIM(COALESCE(p_provider_payment_id, '')), '');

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

  -- Exact full-total validation (rejects both underpayments and overpayments)
  IF ROUND(p_amount, 2) < ROUND(v_order.total_amount, 2) THEN
    RAISE EXCEPTION 'Insufficient payment amount: received %, required exact order total %',
      ROUND(p_amount, 2), ROUND(v_order.total_amount, 2);
  END IF;

  IF ROUND(p_amount, 2) > ROUND(v_order.total_amount, 2) THEN
    RAISE EXCEPTION 'Overpayment rejected: received %, required exact order total %',
      ROUND(p_amount, 2), ROUND(v_order.total_amount, 2);
  END IF;

  -- Require a non-empty payment reference for all captured payments
  IF (p_provider <> 'cod' OR p_cod_collected) AND v_trimmed_ref IS NULL THEN
    RAISE EXCEPTION 'Payment reference is required for captured % payments.', p_provider;
  END IF;

  -- COD integrity: cannot mark COD captured unless order is delivered and cash collected
  IF p_provider = 'cod' THEN
    IF p_cod_collected THEN
      IF v_order.status <> 'delivered' THEN
        RAISE EXCEPTION 'COD payment cannot be marked collected/captured before order is delivered (current status: %)', v_order.status;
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
      v_order_payment_status := v_order.payment_status;
    END IF;
  ELSE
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
    COALESCE(v_trimmed_ref, 'COD_PENDING'),
    ROUND(v_order.total_amount, 2),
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
