-- ============================================================================
-- STARK TECH ADMIN CATEGORY + ASSIGNED PRODUCTS ATOMIC DELETION RPC
-- Migration: 20261210000001_admin_delete_category_with_products.sql
--
-- Purpose:
--   Provides an atomic, server-side transaction for permanently deleting a
--   category together with its assigned products, while strictly protecting
--   historical business records (orders/order_items, customization_requests).
--
-- Security & Data Integrity:
--   - SECURITY DEFINER with safe search_path = public, pg_temp
--   - Explicit public.is_admin() authorization check (42501 on unauthorized)
--   - Server-side product selection & row locking (never trusts client lists)
--   - Blocks deletion if any product is referenced by order_items or
--     customization_requests (never cascade-deletes or nulls historical refs)
--   - Does not touch storage objects / shared images
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_delete_category_with_products(p_category_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_category RECORD;
  v_product_ids TEXT[];
  v_blocked_products TEXT;
  v_deleted_count INTEGER := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: administrator privileges are required for category management.'
      USING ERRCODE = '42501';
  END IF;

  IF p_category_id IS NULL THEN
    RAISE EXCEPTION 'Category ID is required.'
      USING ERRCODE = '22023';
  END IF;

  SELECT id, name
  INTO v_category
  FROM public.categories
  WHERE id = p_category_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Category not found.'
      USING ERRCODE = 'P0002';
  END IF;

  -- Lock assigned products server-side in deterministic order
  SELECT COALESCE(ARRAY_AGG(id ORDER BY id ASC), ARRAY[]::TEXT[])
  INTO v_product_ids
  FROM (
    SELECT id
    FROM public.products
    WHERE category_id = p_category_id
    ORDER BY id ASC
    FOR UPDATE
  ) locked_products;

  -- Block deletion if any assigned product has protected historical references
  IF COALESCE(array_length(v_product_ids, 1), 0) > 0 THEN
    SELECT STRING_AGG(DISTINCT p.name, ', ' ORDER BY p.name)
    INTO v_blocked_products
    FROM public.products p
    WHERE p.id = ANY(v_product_ids)
      AND (
        EXISTS (SELECT 1 FROM public.order_items oi WHERE oi.product_id = p.id)
        OR EXISTS (SELECT 1 FROM public.customization_requests cr WHERE cr.product_id = p.id)
      );

    IF v_blocked_products IS NOT NULL THEN
      RAISE EXCEPTION
        'Cannot permanently delete "%" because assigned product(s) (%) are referenced by historical orders or customization requests. Reassign those products or deactivate the category instead.',
        v_category.name,
        v_blocked_products
        USING ERRCODE = '23503';
    END IF;

    DELETE FROM public.products
    WHERE id = ANY(v_product_ids);

    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
  END IF;

  DELETE FROM public.categories
  WHERE id = p_category_id;

  RETURN jsonb_build_object(
    'success', true,
    'deletedCategoryId', p_category_id,
    'deletedCategoryName', v_category.name,
    'deletedProductCount', v_deleted_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_delete_category_with_products(UUID) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_category_with_products(UUID) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_category_with_products(UUID) TO authenticated;
