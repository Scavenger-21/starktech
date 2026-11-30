# STARX LABS — Production Rollout Plan & Verification (`aivdfxfnsukpwjuplays`)

## A. Dependency & Execution Order

All operations in `docs/production-rollout/20261129_production_whatsapp_rollout.sql` run inside a single `BEGIN ... COMMIT` transaction, followed by `NOTIFY pgrst, 'reload schema';`:

1. **`public.orders` columns & `confirmed_by` FK (`auth.users(id)`):**
   - Adds `channel`, `confirmed_at`, `confirmed_by`, `cancelled_at`, `cancellation_reason`.
   - Uses `DEFAULT 'legacy'` during `ALTER TABLE` so the 5 existing historical orders are recorded as `'legacy'` rather than `'whatsapp'`, then sets `ALTER COLUMN channel SET DEFAULT 'whatsapp'` for new orders.
   - Creates `orders_confirmed_by_fkey` pointing directly to `auth.users(id) ON DELETE SET NULL` (required by `admin_accept_order`).
2. **`public.submit_whatsapp_order(...)`:** Required by `src/pages/CheckoutPage.jsx` (`anon`, `authenticated`).
3. **`public.get_guest_order_confirmation(UUID)`:** Required by `src/context/OrderContext.jsx` (`anon`, `authenticated`).
4. **`public.admin_cancel_order(UUID, TEXT)`:** Required by `admin-app/src/pages/admin/AdminOrdersPage.jsx` (`authenticated`, gated by `public.is_admin()`).
5. **`public.enforce_order_immutable_fields()`:** Replaces the legacy `20260813000004` trigger function so scoped `app.bypass_order_immutability` and `app.bypass_order_status_guard` flags work for `admin_accept_order` and `admin_cancel_order` while tightening direct client transitions.
6. **`public.admin_accept_order(UUID)`:** Required by `admin-app/src/pages/admin/AdminOrdersPage.jsx` (`authenticated`, gated by `public.is_admin()`).
7. **Narrow table privileges:**
   - `GRANT SELECT ON public.orders, order_items, payments, customization_requests TO authenticated;` (protected by existing `auth.uid()` / `public.is_admin()` RLS).
   - `GRANT UPDATE ON public.orders TO service_role;` (`SELECT` is already granted; required by `update-order-status`).
8. **Excluded from Production rollout:** `increment_stock`, `admin_confirm_order`, `admin_record_order_payment` (`20261127000003`) — zero active callers in the application.

---

## B. Pre-Execution Validation Checklist

- [x] Production backup verified in `C:\Users\athar\OneDrive\Desktop\stark_tech\backups\prod_aivdfxfnsukpwjuplays_20261129` (`public_backup.dump`, `schema.sql`, `data.sql`, `roles.sql`, `archive-list.txt`).
- [x] `admin-app/src/pages/admin/AdminOrdersPage.jsx` confirmed: **Accept Order** means external payment has already been received and verified.
- [x] Production `public.is_admin()` verified (`app_metadata ->> 'role' = 'admin'`).
- [x] Production `products.id` and `order_items.product_id` confirmed as `TEXT` (not `uuid`; e.g., `p3`, `p9`, `p15`).
- [x] Production `public.orders` inspected prior to Staging testing (historical orders `pending` + `unpaid`, `0` payments).
- [x] Consolidated SQL script (`20261129_production_whatsapp_rollout.sql`) executed and verified on Staging (`flgzpzaqnvrlknzwsnja`).
- [ ] Explicit user approval obtained before executing SQL or redeploying `update-order-status` on Production (`aivdfxfnsukpwjuplays`).
- [ ] Production Vercel customer/admin origins confirmed for `ALLOWED_ORIGIN` Edge Function secret.

---

## C. Staging Validation Report (`flgzpzaqnvrlknzwsnja`)

- **Executed At:** `2026-11-29T20:55:16+05:30`
- **Consolidated SQL Result:** Committed cleanly in a single transaction (`0` errors).
- **Baseline vs. Post-Test Integrity:**
  - `order_count`: `15` → `15` (all disposable test orders cleaned up / rolled back)
  - `payment_count`: `8` → `8`
  - `products` stock: `test-esp32-kit = 5` → `5`, `test-esp32-kit-02 = 10` → `10`
  - Preserved order `c74b221c-d3d0-4ebc-b951-0f19e34afafd`: untouched (`processing`, `captured`, `499.00`)
  - `negative_stock_count = 0`, `dup_captured_payments = 0`

| # | Scenario | Status | Verified Evidence |
|---|---|---|---|
| 1 | Guest checkout (`anon` PostgREST) | **PASS** | `200`, `status: pending`, `paymentStatus: unpaid`, `ST-2026-25477`, street PII stripped in `get_guest_order_confirmation`, stock unchanged (`10`), cleaned up (`DELETE`) |
| 2 | Authenticated checkout | **PASS** | `pending` / `unpaid`, `get_guest_order_confirmation` returned `NULL` (isolated), rolled back |
| 3 | Invalid product ID (`does-not-exist`) | **PASS** | `400 P0001`: `Active product does-not-exist not found` |
| 4 | Invalid quantity (`'abc'`, `0`) | **PASS** | `400 P0001`: `Invalid quantity for product test-esp32-kit-02` |
| 5 | Empty / malformed `p_items` (`[]`, `{}`, bad `selectedVariants`) | **PASS** | `400 P0001`: clean JSON validation errors |
| 6 | Insufficient stock at checkout (`999`) | **PASS** | `400 P0001`: `Insufficient stock for [TEST] ESP32 Dev Kit (Available: 10, Requested: 999)` |
| 7 | Successful admin acceptance (`admin_accept_order`) | **PASS** | `processing` + `captured`, 1 `whatsapp_manual` payment, stock `10 -> 9`, rolled back |
| 8 | Duplicate acceptance (`admin_accept_order` x2) | **PASS** | `already_accepted: true`, stock stayed `9`, `captured_payments = 1`, rolled back |
| 9 | Insufficient stock during acceptance | **PASS** | `Insufficient stock` raised; order stayed `pending`/`unpaid`, `0` payments, rolled back |
| 10 | Admin cancellation before acceptance (`pending`) | **PASS** | `status = cancelled`, `stockRestored = false`, stock stayed `9`, rolled back |
| 11 | Admin cancellation after acceptance (`processing`) | **PASS** | `stockRestored = true` (`9 -> 10`), duplicate cancel `already_cancelled = true` (`10`), rolled back |
| 12 | Captured-payment cancellation & refund handling | **PASS** | `payment_status` stayed `'captured'` (not `'refunded'`), `manualRefundRequired = true`, audit note appended |
| 13 | Invalid direct transitions & financial edits + `anon` admin RPC | **PASS** | Trigger raised `Forbidden:...` on `pending->processing` & `total_amount`; `anon` rejected (`401 42501`) on `admin_accept_order` & `admin_cancel_order` |
| 14 | Historical order preservation & integrity | **PASS** (on Staging); **Proposed** (on Prod) | Staging `c74b221c-...` & all counts preserved; Production `channel = 'legacy'` backfill awaits Prod rollout approval |

---

## D. Rollback / Recovery Plan

- **Reversible DDL (without data loss):**
  - Drop newly added functions: `DROP FUNCTION IF EXISTS public.admin_accept_order(UUID);`, `admin_cancel_order(UUID, TEXT)`, `get_guest_order_confirmation(UUID)`, `submit_whatsapp_order(JSONB, TEXT, TEXT, TEXT, JSONB, TEXT);`.
  - Restore `public.enforce_order_immutable_fields()` to its `20260813000004` definition (captured in `backups/.../schema.sql`).
  - Revoke newly added grants: `REVOKE UPDATE ON public.orders FROM service_role;` and `REVOKE SELECT ON public.orders, public.order_items, public.payments, public.customization_requests FROM authenticated;`.
  - Drop added columns (`channel`, `confirmed_at`, `confirmed_by`, `cancelled_at`, `cancellation_reason`) only if rolling back before new WhatsApp orders are created.
- **Full `public` schema recovery:** Restore `public_backup.dump` into a disposable project or Production via `pg_restore` (note: Auth/Storage schemas are outside `public_backup.dump`).

---

## E. Post-Execution Verification SQL (`--read-only`)

```sql
-- 1. Verify added orders columns & default
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'orders'
  AND column_name IN ('channel', 'confirmed_at', 'confirmed_by', 'cancelled_at', 'cancellation_reason')
ORDER BY column_name;

-- 2. Verify confirmed_by FK targets auth.users(id)
SELECT conname, pg_get_constraintdef(oid) AS def
FROM pg_constraint
WHERE conrelid = 'public.orders'::regclass
  AND conname IN ('orders_confirmed_by_fkey', 'orders_channel_check');

-- 3. Verify all 5 historical orders remain intact with channel = 'legacy'
SELECT count(*)::int AS total_orders,
       count(*) FILTER (WHERE channel = 'legacy')::int AS legacy_orders
FROM public.orders;

-- 4. Verify required functions, SECURITY DEFINER, search_path, and grants
SELECT p.proname,
       pg_get_function_identity_arguments(p.oid) AS args,
       p.prosecdef,
       p.proconfig,
       has_function_privilege('public', p.oid, 'EXECUTE') AS pub_exec,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_exec,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS auth_exec
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'submit_whatsapp_order',
    'get_guest_order_confirmation',
    'admin_cancel_order',
    'admin_accept_order',
    'enforce_order_immutable_fields'
  )
ORDER BY p.proname;

-- 5. Verify RLS enabled and narrow table privileges
SELECT c.relname,
       c.relrowsecurity AS rls_enabled,
       has_table_privilege('authenticated', c.oid, 'SELECT') AS auth_select,
       has_table_privilege('service_role', c.oid, 'SELECT') AS sr_select,
       has_table_privilege('service_role', c.oid, 'UPDATE') AS sr_update
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('orders', 'order_items', 'payments', 'customization_requests', 'products')
ORDER BY c.relname;

-- 6. Verify inventory & payment integrity
SELECT (SELECT count(*)::int FROM public.products WHERE stock < 0) AS negative_stock_count,
       (SELECT count(*)::int FROM (SELECT order_id FROM public.payments WHERE status = 'captured' GROUP BY order_id HAVING count(*) > 1) s) AS dup_captured_payments;
```
