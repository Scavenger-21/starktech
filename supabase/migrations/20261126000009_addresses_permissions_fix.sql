-- ============================================================================
-- STARX LABS E-COMMERCE — ADDRESSES TABLE PERMISSIONS & RLS VERIFICATION FIX
-- Migration: 20261126000009_addresses_permissions_fix.sql
--
-- Root cause:
--   public.addresses had RLS enabled and user-scoped policies created in
--   20260812000000_initial_schema.sql, but lacked table-level GRANTs for the
--   `authenticated` role. PostgreSQL checks table GRANTs before RLS policies,
--   causing "permission denied for table addresses" (SQLSTATE 42501).
--
-- Security guarantees:
--   - RLS remains enabled on public.addresses.
--   - `anon` and `PUBLIC` have NO privileges on public.addresses.
--   - `authenticated` receives only SELECT, INSERT, UPDATE, DELETE, all
--     strictly scoped to `auth.uid() = user_id` by RLS policies.
-- ============================================================================

-- 1. Ensure RLS remains enabled
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;

-- 2. Lock down public/anon access and grant minimum required table privileges
REVOKE ALL ON TABLE public.addresses FROM PUBLIC;
REVOKE ALL ON TABLE public.addresses FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.addresses TO authenticated;

-- 3. Idempotently ensure ownership-based RLS policies exist (preserve existing)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'addresses'
      AND policyname = 'Users can read own addresses'
  ) THEN
    CREATE POLICY "Users can read own addresses"
      ON public.addresses FOR SELECT
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'addresses'
      AND policyname = 'Users can insert own addresses'
  ) THEN
    CREATE POLICY "Users can insert own addresses"
      ON public.addresses FOR INSERT
      TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'addresses'
      AND policyname = 'Users can update own addresses'
  ) THEN
    CREATE POLICY "Users can update own addresses"
      ON public.addresses FOR UPDATE
      TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'addresses'
      AND policyname = 'Users can delete own addresses'
  ) THEN
    CREATE POLICY "Users can delete own addresses"
      ON public.addresses FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END
$$;
