-- ============================================================================
-- Migration: 20261127000002_orders_confirmed_by_auth_users.sql
-- Description: Point public.orders.confirmed_by FK to auth.users(id) with
--              ON DELETE SET NULL so admin_confirm_order succeeds for admins
--              without a storefront public.profiles row.
-- ============================================================================

DO $$
DECLARE
  v_conname TEXT;
BEGIN
  -- Identify and drop any existing foreign key constraint on public.orders(confirmed_by)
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

  -- Add replacement FK referencing auth.users(id) with ON DELETE SET NULL
  ALTER TABLE public.orders
    ADD CONSTRAINT orders_confirmed_by_fkey
    FOREIGN KEY (confirmed_by)
    REFERENCES auth.users(id)
    ON DELETE SET NULL;
END $$;
