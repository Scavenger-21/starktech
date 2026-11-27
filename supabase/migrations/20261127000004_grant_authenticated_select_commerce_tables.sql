-- ============================================================================
-- Migration: 20261127000004_grant_authenticated_select_commerce_tables.sql
-- Description: Codify table-level SELECT privileges for the authenticated role
--              on commerce tables protected by RLS (public.is_admin() and
--              auth.uid() ownership policies).
-- ============================================================================

GRANT SELECT ON public.orders TO authenticated;
GRANT SELECT ON public.order_items TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.customization_requests TO authenticated;
