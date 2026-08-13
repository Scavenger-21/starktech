-- ============================================================================
-- STARK TECH ATOMIC INVENTORY & STOCK MANAGEMENT
-- Migration: 20260813000003_stock_functions.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- SECURITY DEFINER STOCK DECREMENT FUNCTION
--
-- Security Audit Checklist (User Requirement #5):
--  [x] SECURITY DEFINER ownership
--  [x] Explicit SET search_path = public, pg_temp (prevents search_path hijacking)
--  [x] REVOKE EXECUTE ON FUNCTION from PUBLIC, anon, authenticated
--  [x] GRANT EXECUTE ON FUNCTION to service_role ONLY
--  [x] Atomic stock check & decrement in single transaction row lock (FOR UPDATE)
--  [x] Insufficient stock exception handling
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.decrement_stock(
  p_product_id TEXT,
  p_quantity INTEGER
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_current_stock INTEGER;
  v_new_stock INTEGER;
BEGIN
  -- 1. Input Validation
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Invalid decrement quantity: %', p_quantity;
  END IF;

  -- 2. Lock product row and fetch current stock
  SELECT stock INTO v_current_stock
  FROM public.products
  WHERE id = p_product_id AND is_active = true
  FOR UPDATE;

  -- 3. Verify product existence & activity
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active product with ID % not found', p_product_id;
  END IF;

  -- 4. Check stock availability
  IF v_current_stock < p_quantity THEN
    RAISE EXCEPTION 'Insufficient stock for product %. Requested: %, Available: %',
      p_product_id, p_quantity, v_current_stock;
  END IF;

  -- 5. Perform atomic decrement
  v_new_stock := v_current_stock - p_quantity;

  UPDATE public.products
  SET stock = v_new_stock,
      updated_at = NOW()
  WHERE id = p_product_id;

  RETURN v_new_stock;
END;
$$;

-- ----------------------------------------------------------------------------
-- STRICT EXECUTE PERMISSION HARDENING
-- ----------------------------------------------------------------------------
-- Explicitly block anonymous and normal authenticated clients from invoking
-- this function directly via RPC. Only trusted server-side execution (service_role)
-- can run stock decrements during order processing.

REVOKE ALL ON FUNCTION public.decrement_stock(TEXT, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.decrement_stock(TEXT, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.decrement_stock(TEXT, INTEGER) FROM authenticated;

GRANT EXECUTE ON FUNCTION public.decrement_stock(TEXT, INTEGER) TO service_role;
