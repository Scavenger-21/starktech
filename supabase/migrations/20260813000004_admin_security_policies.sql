-- ============================================================================
-- STARK TECH E-COMMERCE ADMIN SECURITY CONTRACT & RLS POLICIES
-- Migration: 20260813000004_admin_security_policies.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. HELPER FUNCTION: CHECK IF CURRENT USER IS AN ADMIN
-- ----------------------------------------------------------------------------
-- Checks JWT app_metadata -> role = 'admin' or service_role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    (auth.jwt() ->> 'role') = 'service_role',
    false
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. ADMIN CATALOG SELECT & MANAGEMENT POLICIES (categories, products, variants)
-- ----------------------------------------------------------------------------

-- Admin SELECT policies (allows admins to view draft/inactive catalog items)
CREATE POLICY "Admins can select all categories"
  ON public.categories FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert categories"
  ON public.categories FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update categories"
  ON public.categories FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete categories"
  ON public.categories FOR DELETE
  USING (public.is_admin());

CREATE POLICY "Admins can select all products"
  ON public.products FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

CREATE POLICY "Admins can select all product variants"
  ON public.product_variants FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can insert product variants"
  ON public.product_variants FOR INSERT
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can update product variants"
  ON public.product_variants FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins can delete product variants"
  ON public.product_variants FOR DELETE
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. ADMIN POLICIES FOR CUSTOMER & ORDER READ-ONLY ACCESS
-- ----------------------------------------------------------------------------
CREATE POLICY "Admins can select all profiles"
  ON public.profiles FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can select all addresses"
  ON public.addresses FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can select all orders"
  ON public.orders FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can select all order items"
  ON public.order_items FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can select all payments"
  ON public.payments FOR SELECT
  USING (public.is_admin());

CREATE POLICY "Admins can select all customization requests"
  ON public.customization_requests FOR SELECT
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. HARDENED ORDER UPDATE SECURITY & IMMUTABILITY TRIGGER
-- ----------------------------------------------------------------------------
-- Order RLS UPDATE policy for admins
CREATE POLICY "Admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Database Trigger: Prevents direct alteration of financial & identity columns on orders
CREATE OR REPLACE FUNCTION public.enforce_order_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Service role bypasses immutability check for internal system operations if needed
  IF (auth.jwt() ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Block any modification to financial, identity, or historical columns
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

  -- Validate lifecycle status values
  IF NEW.status NOT IN ('pending', 'processing', 'shipped', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid order status: %', NEW.status;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_order_immutable_fields ON public.orders;
CREATE TRIGGER trg_enforce_order_immutable_fields
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_order_immutable_fields();

-- ----------------------------------------------------------------------------
-- 5. HARDENED CUSTOMIZATION REQUEST UPDATE SECURITY & TRIGGER
-- ----------------------------------------------------------------------------
CREATE POLICY "Admins can update customization requests"
  ON public.customization_requests FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Database Trigger: Prevents alteration of ownership & historical request fields
CREATE OR REPLACE FUNCTION public.enforce_customization_request_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF (auth.jwt() ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF (OLD.id IS DISTINCT FROM NEW.id) OR
     (OLD.order_id IS DISTINCT FROM NEW.order_id) OR
     (OLD.user_id IS DISTINCT FROM NEW.user_id) OR
     (OLD.product_id IS DISTINCT FROM NEW.product_id) OR
     (OLD.description IS DISTINCT FROM NEW.description) OR
     (OLD.whatsapp_reference IS DISTINCT FROM NEW.whatsapp_reference) OR
     (OLD.created_at IS DISTINCT FROM NEW.created_at) THEN
    RAISE EXCEPTION 'Forbidden: Customer ownership and request details cannot be modified.';
  END IF;

  IF NEW.status NOT IN ('pending', 'reviewed', 'in_progress', 'completed', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid customization request status: %', NEW.status;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_customization_request_immutable_fields ON public.customization_requests;
CREATE TRIGGER trg_enforce_customization_request_immutable_fields
  BEFORE UPDATE ON public.customization_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_customization_request_immutable_fields();
