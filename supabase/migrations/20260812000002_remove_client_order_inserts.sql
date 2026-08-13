-- ============================================================================
-- STARK TECH E-COMMERCE FINAL ORDER SECURITY CORRECTION
-- Migration: 20260812000002_remove_client_order_inserts.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. REMOVE DIRECT CLIENT INSERT ON ORDERS
-- ----------------------------------------------------------------------------
-- Prevents clients from inserting order records with arbitrary financial fields
-- (subtotal, total_amount, discount_amount, etc.). Orders must be created strictly
-- by trusted backend routines (service_role) after server-side validation.

DROP POLICY IF EXISTS "Users can insert own pending orders" ON public.orders;
DROP POLICY IF EXISTS "Users can insert own orders" ON public.orders;

-- ----------------------------------------------------------------------------
-- 2. REMOVE DIRECT CLIENT INSERT ON ORDER ITEMS
-- ----------------------------------------------------------------------------
-- Prevents clients from directly writing line items. Order items will be created
-- exclusively alongside server-validated order creation.

DROP POLICY IF EXISTS "Users can insert own pending order items" ON public.order_items;

-- ----------------------------------------------------------------------------
-- 3. PRODUCT VARIANTS READ POLICY REFINEMENT
-- ----------------------------------------------------------------------------
-- Restrict product variants visibility to variants of active catalog products only.

DROP POLICY IF EXISTS "Public read access for product variants" ON public.product_variants;

CREATE POLICY "Public read access for active product variants"
  ON public.product_variants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products
      WHERE products.id = product_variants.product_id
      AND products.is_active = true
    )
  );
