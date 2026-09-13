-- ============================================================================
-- STARK TECH FEATURED CONTENT MANAGEMENT
-- Migration: 20260913000007_featured_content.sql
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ADD FEATURED ORDERING COLUMNS
-- ----------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS featured_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.product_reviews
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS featured_order INTEGER NOT NULL DEFAULT 0;

-- ----------------------------------------------------------------------------
-- 2. INDEXES FOR FAST FEATURED QUERIES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS products_featured_idx
  ON public.products (featured, featured_order);

CREATE INDEX IF NOT EXISTS product_reviews_featured_idx
  ON public.product_reviews (is_featured, featured_order);

-- ----------------------------------------------------------------------------
-- 3. SEED INITIAL FEATURED ORDER FOR EXISTING FEATURED PRODUCTS
-- ----------------------------------------------------------------------------
UPDATE public.products SET featured = true, featured_order = 1 WHERE id = 'p6';
UPDATE public.products SET featured = true, featured_order = 2 WHERE id = 'p1';
UPDATE public.products SET featured = true, featured_order = 3 WHERE id = 'p8';
UPDATE public.products SET featured = true, featured_order = 4 WHERE id = 'p3';

-- ----------------------------------------------------------------------------
-- 4. IMMUTABILITY & ROLE BOUNDARY TRIGGER FOR PRODUCT REVIEWS
--    - Customers CANNOT modify is_featured or featured_order.
--    - Admins CANNOT modify customer rating or body text.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_review_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- service_role bypasses (system migrations / background jobs)
  IF (auth.jwt() ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Always block ownership & product link tampering for everyone
  IF (OLD.product_id IS DISTINCT FROM NEW.product_id) OR
     (OLD.user_id    IS DISTINCT FROM NEW.user_id)    OR
     (OLD.created_at IS DISTINCT FROM NEW.created_at) THEN
    RAISE EXCEPTION 'Forbidden: product_id, user_id, and created_at are immutable on reviews.';
  END IF;

  -- Admin check
  IF public.is_admin() THEN
    -- Admin is updating the review (e.g. toggling featured status or order)
    -- Admins are forbidden from altering customer's actual text and rating
    IF (OLD.rating IS DISTINCT FROM NEW.rating) OR
       (OLD.body   IS DISTINCT FROM NEW.body) THEN
      RAISE EXCEPTION 'Forbidden: Administrators cannot modify customer review text or rating.';
    END IF;
  ELSE
    -- Non-admin (customer updating their own review)
    -- Customers cannot modify feature flags
    IF (OLD.is_featured     IS DISTINCT FROM NEW.is_featured) OR
       (OLD.featured_order  IS DISTINCT FROM NEW.featured_order) THEN
      RAISE EXCEPTION 'Forbidden: Only administrators can modify featured review flags.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
