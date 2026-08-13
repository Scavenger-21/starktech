-- ============================================================================
-- STARK TECH E-COMMERCE DATABASE SECURITY HARDENING
-- Migration: 20260812000001_security_hardening.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ORDERS INSERT SECURITY HARDENING
-- ----------------------------------------------------------------------------
-- Restrict order creation so normal clients can ONLY insert orders in 'pending'
-- status with 'unpaid' payment_status. Clients cannot self-certify orders as
-- 'paid', 'captured', 'shipped', or 'delivered'.

DROP POLICY IF EXISTS "Users can insert own orders" ON public.orders;

CREATE POLICY "Users can insert own pending orders"
  ON public.orders FOR INSERT
  WITH CHECK (
    auth.uid() = user_id 
    AND status = 'pending' 
    AND payment_status = 'unpaid'
  );

-- Ensure NO update policy exists for normal users on orders.
-- Status and payment_status updates must be performed strictly by trusted backend processes (service_role).

-- ----------------------------------------------------------------------------
-- 2. ORDER ITEMS INSERT SECURITY HARDENING
-- ----------------------------------------------------------------------------
-- Allow users to insert order items ONLY for their own pending/unpaid orders.

DROP POLICY IF EXISTS "Users can insert own order items" ON public.order_items;

CREATE POLICY "Users can insert own pending order items"
  ON public.order_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = order_items.order_id
      AND orders.user_id = auth.uid()
      AND orders.status = 'pending'
      AND orders.payment_status = 'unpaid'
    )
  );

-- ----------------------------------------------------------------------------
-- 3. PAYMENTS SECURITY VERIFICATION
-- ----------------------------------------------------------------------------
-- Normal users must ONLY be able to SELECT their own payment records.
-- Direct INSERT, UPDATE, or DELETE on payments by authenticated or anon users is
-- explicitly forbidden (no INSERT/UPDATE/DELETE policies created).
-- Payment records are created exclusively via backend payment handlers (service_role).

-- ----------------------------------------------------------------------------
-- 4. PUBLIC CATALOG WRITE PROTECTION VERIFICATION
-- ----------------------------------------------------------------------------
-- Ensure products, categories, and product_variants have NO INSERT, UPDATE, or
-- DELETE policies for public/authenticated users.
