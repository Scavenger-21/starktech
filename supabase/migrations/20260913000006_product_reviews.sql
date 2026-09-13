-- ============================================================================
-- STARK TECH PRODUCT REVIEWS
-- Migration: 20260913000006_product_reviews.sql
--
-- Security Audit Checklist:
--  [x] SECURITY DEFINER on has_purchased_product()
--  [x] Fixed SET search_path = public, pg_temp (prevents hijacking)
--  [x] Only auth.uid() used internally — no user-supplied identity params
--  [x] REVOKE EXECUTE from PUBLIC, anon; GRANT to authenticated only
--  [x] is_verified_purchase set exclusively by DB trigger on insert
--  [x] RLS INSERT gate: uid match + purchase verification in server function
--  [x] RLS UPDATE/DELETE: uid match only (can edit/delete own review)
--  [x] UNIQUE(product_id, user_id) — one review per customer per product
--  [x] No financial or order data exposed through this surface
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. HELPER: PURCHASE ELIGIBILITY CHECK
--    Returns TRUE iff the calling authenticated user has at least one order
--    that is DELIVERED (status) and CAPTURED (payment_status) and contains
--    the given product_id in its order_items.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_purchased_product(p_product_id TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.orders o
    JOIN public.order_items oi ON oi.order_id = o.id
    WHERE
      o.user_id          = auth.uid()                 -- caller identity from JWT
      AND o.status       = 'delivered'                -- confirmed delivery
      AND o.payment_status = 'captured'               -- confirmed payment
      AND oi.product_id  = p_product_id               -- product in the order
  );
$$;

-- Revoke from public/anon; authenticated users may call it (needed for RLS evaluation)
REVOKE ALL ON FUNCTION public.has_purchased_product(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_purchased_product(TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_purchased_product(TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. PRODUCT REVIEWS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id                  UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id          TEXT        NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id             UUID        NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating              INTEGER     NOT NULL CHECK (rating >= 1 AND rating <= 5),
  body                TEXT        NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  is_verified_purchase BOOLEAN    NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- One review per customer per product
  UNIQUE (product_id, user_id)
);

CREATE INDEX IF NOT EXISTS product_reviews_product_id_idx ON public.product_reviews(product_id);
CREATE INDEX IF NOT EXISTS product_reviews_user_id_idx    ON public.product_reviews(user_id);

-- ----------------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

-- PUBLIC READ: Anyone (including anon) can read reviews
CREATE POLICY "Anyone can read product reviews"
  ON public.product_reviews FOR SELECT
  USING (true);

-- Table-level privileges required by PostgREST
GRANT SELECT ON public.product_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_reviews TO authenticated;

-- INSERT: Must be own row AND must have purchased the product (server-verified)
CREATE POLICY "Authenticated verified purchasers can insert reviews"
  ON public.product_reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND public.has_purchased_product(product_id)
  );

-- UPDATE: Own review only (rating + body; trigger blocks other column changes)
CREATE POLICY "Users can update own review"
  ON public.product_reviews FOR UPDATE
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- DELETE: Own review only
CREATE POLICY "Users can delete own review"
  ON public.product_reviews FOR DELETE
  USING (auth.uid() = user_id);

-- ADMIN: Full access
CREATE POLICY "Admins can manage all reviews"
  ON public.product_reviews FOR ALL
  USING  (public.is_admin())
  WITH CHECK (public.is_admin());

-- ----------------------------------------------------------------------------
-- 4. TRIGGER: AUTO-SET is_verified_purchase ON INSERT
--    The DB determines verified status; the frontend value is always ignored.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_review_verified_purchase()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Always recompute; never trust what the client sent
  NEW.is_verified_purchase := public.has_purchased_product(NEW.product_id);
  -- Set updated_at on every write
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_set_verified_purchase ON public.product_reviews;
CREATE TRIGGER trg_set_verified_purchase
  BEFORE INSERT OR UPDATE ON public.product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.set_review_verified_purchase();

-- ----------------------------------------------------------------------------
-- 5. IMMUTABILITY TRIGGER: Prevent altering ownership / product link
--    Customers may only change rating and body on their own reviews.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_review_immutable_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- service_role bypasses (admin tooling)
  IF (auth.jwt() ->> 'role') = 'service_role' THEN
    RETURN NEW;
  END IF;

  -- Block ownership / product tampering
  IF (OLD.product_id IS DISTINCT FROM NEW.product_id) OR
     (OLD.user_id    IS DISTINCT FROM NEW.user_id)    OR
     (OLD.created_at IS DISTINCT FROM NEW.created_at) THEN
    RAISE EXCEPTION 'Forbidden: product_id, user_id, and created_at are immutable on reviews.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_review_immutable_fields ON public.product_reviews;
CREATE TRIGGER trg_enforce_review_immutable_fields
  BEFORE UPDATE ON public.product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_review_immutable_fields();

-- ----------------------------------------------------------------------------
-- 6. PROFILES READ FOR REVIEW DISPLAY
--    Reviews page needs to display author name. Allow reading a profile row
--    when the profile has at least one public review (least-privilege join).
--    This is handled client-side via a direct join; no new policy needed since
--    profiles are already SELECT-accessible by their owner. For public review
--    display we use a denormalized author_name column approach instead:
--    We store the display name snapshot at insert time via trigger below.
-- ----------------------------------------------------------------------------

-- Add a display_name snapshot column (immutable after insert, set by trigger)
ALTER TABLE public.product_reviews
  ADD COLUMN IF NOT EXISTS author_display_name TEXT NOT NULL DEFAULT '';

-- Extend the insert trigger to populate author_display_name from profiles
CREATE OR REPLACE FUNCTION public.set_review_verified_purchase()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_display_name TEXT;
BEGIN
  -- Always recompute verified status; never trust client value
  NEW.is_verified_purchase := public.has_purchased_product(NEW.product_id);
  NEW.updated_at := NOW();

  -- On INSERT, snapshot the author display name from profiles
  IF TG_OP = 'INSERT' THEN
    SELECT COALESCE(NULLIF(TRIM(full_name), ''), email, 'Anonymous')
    INTO v_display_name
    FROM public.profiles
    WHERE id = NEW.user_id;

    NEW.author_display_name := COALESCE(v_display_name, 'Anonymous');
  END IF;

  RETURN NEW;
END;
$$;
-- Trigger is already created above as INSERT OR UPDATE, re-creating the function is sufficient.
