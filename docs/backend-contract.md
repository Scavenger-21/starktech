# STARX LABS — BACKEND & ADMIN PORTAL CONTRACT DOCUMENTATION

This document defines the architecture, database schema, security boundaries, and integration contracts for the **STARX LABS E-Commerce Application**.

It is specifically designed for the developer who will build the **Admin Portal** or extend backend APIs.

---

## 1. Overview & Architecture Security Principles

1. **Client Isolation**: The React/Vite customer frontend connects to Supabase using `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. **Row Level Security (RLS)**: Enforced on all public tables (`profiles`, `addresses`, `categories`, `products`, `product_variants`, `orders`, `order_items`, `payments`, `customization_requests`).
3. **No Direct Order/Payment Writes by Clients**:
   - Clients CANNOT insert/update/delete `orders` directly.
   - Clients CANNOT insert/update/delete `order_items` directly.
   - Clients CANNOT insert/update/delete `payments` directly.
4. **Trusted Execution Boundary**: Order creation, server-side price validation, stock reservation, Razorpay order creation, and payment signature verification execute in **Supabase Edge Functions** using the `SUPABASE_SERVICE_ROLE_KEY`.

---

## 2. Supabase Tables & Schema Contract

### 2.1 `profiles`
- **PK**: `id` (`UUID` -> `auth.users(id)`)
- **Columns**: `full_name`, `email`, `phone`, `created_at`, `updated_at`
- **RLS**: Customer can SELECT/INSERT/UPDATE their own profile (`auth.uid() = id`).
- **Admin Portal Action**: Admin can SELECT all profiles for customer management. Admin MUST NOT alter `id` or auth bindings.

### 2.2 `addresses`
- **PK**: `id` (`UUID`)
- **FK**: `user_id` (`UUID` -> `profiles(id)`)
- **Columns**: `label`, `full_name`, `phone`, `address_line_1`, `address_line_2`, `city`, `state`, `postal_code`, `country`, `is_default`, `created_at`, `updated_at`
- **RLS**: Customer can CRUD their own addresses (`auth.uid() = user_id`).
- **Admin Portal Action**: Admin can SELECT customer addresses associated with active orders for shipping fulfillment.

### 2.3 `categories`
- **PK**: `id` (`UUID`)
- **Columns**: `slug` (UNIQUE), `name`, `tagline`, `description`, `image_url`, `item_count`, `is_active`, `created_at`, `updated_at`
- **RLS**: Public SELECT where `is_active = true`.
- **Admin Portal Action**:
  - Admin can CREATE/UPDATE/DEACTIVATE categories.
  - Admin updates `is_active` to hide/show categories.
  - Admin updates `item_count`.

### 2.4 `products`
- **PK**: `id` (`TEXT`, e.g. `'p1'`)
- **FK**: `category_id` (`UUID` -> `categories(id)`)
- **Columns**: `slug` (UNIQUE), `name`, `description`, `price`, `original_price`, `price_display`, `rating`, `reviews_count`, `customizable`, `tag`, `stock`, `featured`, `image`, `images` (JSONB array), `specs` (JSONB array), `specifications` (JSONB array), `customization_fields` (JSONB array), `source_category_label`, `sub_category`, `is_active`, `created_at`, `updated_at`
- **RLS**: Public SELECT where `is_active = true`.
- **Admin Portal Action**:
  - Admin can CREATE new products and UPDATE price, stock, description, images, specifications, and `is_active`.
  - Admin can adjust `stock` manually for inventory restocking.

### 2.5 `product_variants`
- **PK**: `id` (`UUID`)
- **FK**: `product_id` (`TEXT` -> `products(id)`)
- **Columns**: `variant_group`, `options` (JSONB array), `created_at`, `updated_at`
- **RLS**: Public SELECT for active products.
- **Admin Portal Action**: Admin can add/edit variant options (e.g., gang counts, materials).

### 2.6 `orders`
- **PK**: `id` (`UUID`)
- **FK**: `user_id` (`UUID` -> `profiles(id)`)
- **Columns**:
  - `order_number` (`TEXT`, UNIQUE, e.g. `'ST-2026-84920'`)
  - `status` (`TEXT`, CHECK: `'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'`)
  - `payment_status` (`TEXT`, CHECK: `'unpaid' | 'authorized' | 'captured' | 'failed' | 'refunded'`)
  - `currency` (`TEXT`, default `'INR'`)
  - `subtotal` (`NUMERIC`)
  - `shipping_amount` (`NUMERIC`)
  - `tax_amount` (`NUMERIC`)
  - `discount_amount` (`NUMERIC`)
  - `total_amount` (`NUMERIC`)
  - `shipping_address_snapshot` (`JSONB` — frozen historical address at purchase time)
  - `customer_name`, `customer_email`, `customer_phone`, `notes`, `created_at`, `updated_at`
- **RLS**: Customer can SELECT their own orders (`auth.uid() = user_id`). Direct client INSERT/UPDATE/DELETE is BLOCKED.
- **Admin Portal Action**:
  - **Admin updates `status`**: `'processing'` -> `'shipped'` -> `'delivered'` or `'cancelled'`.
  - **Admin MUST NOT directly alter financial columns** (`subtotal`, `total_amount`) on completed orders to maintain immutable audit records.

### 2.7 `order_items`
- **PK**: `id` (`UUID`)
- **FK**: `order_id` (`UUID` -> `orders(id)`), `product_id` (`TEXT` -> `products(id)`)
- **Columns**: `product_name`, `quantity`, `unit_price`, `subtotal`, `selected_variants` (JSONB), `customization_summary`, `created_at`
- **RLS**: Customer can SELECT items for their own orders. Direct client INSERT/UPDATE/DELETE is BLOCKED.
- **Admin Portal Action**: Read-only historical purchase snapshot for order fulfillment.

### 2.8 `payments`
- **PK**: `id` (`UUID`)
- **FK**: `order_id` (`UUID` -> `orders(id)`)
- **Columns**: `provider` (`'razorpay'`), `provider_order_id`, `provider_payment_id`, `amount`, `currency`, `status` (`'created' | 'attempted' | 'captured' | 'failed' | 'refunded'`), `created_at`, `updated_at`
- **RLS**: Customer can SELECT payments for their own orders. Direct client INSERT/UPDATE/DELETE is BLOCKED.
- **Admin Portal Action**: Read-only verification of payment records and gateway transaction IDs (`provider_payment_id`).

### 2.9 `customization_requests`
- **PK**: `id` (`UUID`)
- **FK**: `order_id`, `user_id`, `product_id`
- **Columns**: `description`, `whatsapp_reference`, `status` (`'pending' | 'reviewed' | 'in_progress' | 'completed' | 'cancelled'`), `notes`, `created_at`, `updated_at`
- **RLS**: Customer can SELECT/INSERT their own requests.
- **Admin Portal Action**: Admin updates `status` and `notes` as custom build progresses.

---

## 3. Edge Functions Contract & Input/Output Schemas

### 3.1 `create-order`
- **Endpoint**: `/functions/v1/create-order`
- **Method**: `POST`
- **Auth**: Required (`Authorization: Bearer <user_jwt>`)
- **Request Body**:
  ```json
  {
    "items": [
      {
        "productId": "p1",
        "quantity": 2,
        "selectedVariants": { "Base Material": "Natural Walnut" },
        "customizationSummary": "Engraving: Happy Anniversary"
      }
    ],
    "customerName": "Jane Doe",
    "customerEmail": "jane@example.com",
    "customerPhone": "+91 98765 43210",
    "shippingAddress": {
      "name": "Jane Doe",
      "phone": "+91 98765 43210",
      "street": "123 Innovation Way",
      "city": "Bengaluru",
      "state": "Karnataka",
      "pin": "560100",
      "country": "India"
    }
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "orderId": "uuid-v4",
    "orderNumber": "ST-2026-84920",
    "subtotal": 2598.00,
    "totalAmount": 2598.00,
    "status": "pending"
  }
  ```

### 3.2 `create-razorpay-order`
- **Endpoint**: `/functions/v1/create-razorpay-order`
- **Method**: `POST`
- **Auth**: Required (`Authorization: Bearer <user_jwt>`)
- **Request Body**:
  ```json
  { "orderId": "uuid-v4" }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "razorpayOrderId": "order_Kxyz123456",
    "amount": 259800,
    "currency": "INR",
    "key": "rzp_test_public_key_id"
  }
  ```

### 3.3 `verify-payment`
- **Endpoint**: `/functions/v1/verify-payment`
- **Method**: `POST`
- **Auth**: Required (`Authorization: Bearer <user_jwt>`)
- **Request Body**:
  ```json
  {
    "orderId": "uuid-v4",
    "razorpayOrderId": "order_Kxyz123456",
    "razorpayPaymentId": "pay_Kxyz789012",
    "razorpaySignature": "computed_hmac_sha256_hex_string"
  }
  ```
- **Response (200 OK)**:
  ```json
  {
    "success": true,
    "orderId": "uuid-v4",
    "orderNumber": "ST-2026-84920",
    "paymentStatus": "captured",
    "status": "processing"
  }
  ```

---

## 4. PostgreSQL Functions

### `public.decrement_stock(p_product_id TEXT, p_quantity INTEGER)`
- **Security**: `SECURITY DEFINER`, `SET search_path = public, pg_temp`.
- **Permissions**: `REVOKE ALL FROM PUBLIC, anon, authenticated; GRANT EXECUTE TO service_role;`
- **Behavior**: Locks `products` row `FOR UPDATE`, verifies stock availability, decrements stock atomically, throws exception if stock < requested quantity.

---

## 5. Environment Variables Matrix

| Variable Name | Environment | Purpose | Public/Secret |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Frontend (`.env`) | Supabase REST / Auth URL | Public |
| `VITE_SUPABASE_ANON_KEY` | Frontend (`.env`) | Supabase Anonymous Key | Public |
| `VITE_RAZORPAY_KEY_ID` | Frontend (`.env`) | Razorpay Test Key ID | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions (Secrets) | Bypass RLS for order/payment writes | **SECRET** |
| `RAZORPAY_KEY_ID` | Edge Functions (Secrets) | Razorpay API Basic Auth ID | **SECRET** |
| `RAZORPAY_KEY_SECRET` | Edge Functions (Secrets) | Razorpay HMAC & API Secret | **SECRET** |

---

## 6. Admin Portal Guidelines & Permissions

When building the Admin Portal:
1. **Authentication**: Admin accounts MUST use an admin role check (e.g. `auth.jwt() -> role = 'admin'` or custom `admin_users` table).
2. **Order Lifecycle Updates**: Admin updates `orders.status` (`'processing'` -> `'shipped'` -> `'delivered'`).
3. **Customization Requests**: Admin updates `customization_requests.status` and adds engineering progress `notes`.
4. **Stock Restocking**: Admin updates `products.stock` when new inventory arrives.
