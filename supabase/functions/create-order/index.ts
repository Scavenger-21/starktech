import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.112.3';

function getCorsHeaders(req: Request) {
  const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN');
  const requestOrigin = req.headers.get('origin');
  const origin = allowedOrigin || requestOrigin || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const secretKeysEnv = Deno.env.get('SUPABASE_SECRET_KEYS');
    const serviceRoleEnv = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    let secretKey: string | undefined;
    if (secretKeysEnv) {
      const secretKeys = JSON.parse(secretKeysEnv);
      secretKey = secretKeys['default'];
    } else {
      secretKey = serviceRoleEnv;
    }

    if (!supabaseUrl || !secretKey) {
      throw new Error('Server environment missing SUPABASE_URL, SUPABASE_SECRET_KEYS, or SUPABASE_SERVICE_ROLE_KEY');
    }

    // 1. Authenticate user from Authorization JWT header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing Authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const token = authHeader.replace('Bearer ', '');
    const supabaseAdmin = createClient(supabaseUrl, secretKey);
    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);

    if (userErr || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid auth token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { items, customerName, customerEmail, customerPhone, shippingAddress } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Cart items are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch authoritative product data from database (NEVER trust client prices/stock)
    const productIds = items.map((i: any) => i.productId);
    const { data: dbProducts, error: prodErr } = await supabaseAdmin
      .from('products')
      .select('id, name, price, stock, is_active')
      .in('id', productIds);

    if (prodErr || !dbProducts) {
      throw new Error(`Failed to fetch product metadata: ${prodErr?.message}`);
    }

    const productMap = new Map(dbProducts.map((p: any) => [p.id, p]));

    // 3. Server-side validation of products, stock, and price calculation
    let calculatedSubtotal = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const dbProd: any = productMap.get(item.productId);

      if (!dbProd) {
        return new Response(
          JSON.stringify({ error: `Product not found: ${item.productId}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!dbProd.is_active) {
        return new Response(
          JSON.stringify({ error: `Product is no longer active: ${dbProd.name}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (item.quantity <= 0 || !Number.isInteger(item.quantity)) {
        return new Response(
          JSON.stringify({ error: `Invalid quantity for ${dbProd.name}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (dbProd.stock < item.quantity) {
        return new Response(
          JSON.stringify({ error: `Insufficient stock for ${dbProd.name}. Available: ${dbProd.stock}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const unitPrice = Number(dbProd.price);
      const lineSubtotal = unitPrice * item.quantity;
      calculatedSubtotal += lineSubtotal;

      validatedItems.push({
        productId: dbProd.id,
        name: dbProd.name,
        quantity: item.quantity,
        unitPrice,
        subtotal: lineSubtotal,
        selectedVariants: item.selectedVariants || {},
        customizationSummary: item.customizationSummary || '',
      });
    }

    // 4. Generate unique order number (e.g. ST-2026-8492)
    const orderNumber = `ST-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const shippingAmount = 0; // "Calculated at checkout" / flat free shipping
    const taxAmount = 0;
    const totalAmount = calculatedSubtotal + shippingAmount + taxAmount;

    // 5. Create Order record using service_role
    const { data: newOrder, error: orderInsErr } = await supabaseAdmin
      .from('orders')
      .insert({
        user_id: user.id,
        order_number: orderNumber,
        status: 'pending',
        payment_status: 'unpaid',
        currency: 'INR',
        subtotal: calculatedSubtotal,
        shipping_amount: shippingAmount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        customer_name: customerName || user.email?.split('@')[0],
        customer_email: customerEmail || user.email,
        customer_phone: customerPhone || '',
        shipping_address_snapshot: shippingAddress || {},
      })
      .select()
      .single();

    if (orderInsErr || !newOrder) {
      throw new Error(`Failed to create order: ${orderInsErr?.message}`);
    }

    // 6. Create Order Items using service_role
    const orderItemsRows = validatedItems.map((vi) => ({
      order_id: newOrder.id,
      product_id: vi.productId,
      product_name: vi.name,
      quantity: vi.quantity,
      unit_price: vi.unitPrice,
      subtotal: vi.subtotal,
      selected_variants: vi.selectedVariants,
      customization_summary: vi.customizationSummary,
    }));

    const { error: itemsInsErr } = await supabaseAdmin
      .from('order_items')
      .insert(orderItemsRows);

    if (itemsInsErr) {
      throw new Error(`Failed to create order items: ${itemsInsErr.message}`);
    }

    // 7. Decrement stock using atomic RPC function
    try {
      for (const vi of validatedItems) {
        const { error: stockErr } = await supabaseAdmin.rpc('decrement_stock', {
          p_product_id: vi.productId,
          p_quantity: vi.quantity,
        });

        if (stockErr) {
          throw new Error(`Insufficient stock or inventory allocation failed for ${vi.name}: ${stockErr.message}`);
        }
      }
    } catch (stockEx: any) {
      console.error('[create-order] Stock decrement failed, rolling back order:', stockEx.message);
      // Clean up orphaned pending order
      await supabaseAdmin.from('orders').delete().eq('id', newOrder.id);
      throw stockEx;
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId: newOrder.id,
        orderNumber: newOrder.order_number,
        subtotal: newOrder.subtotal,
        totalAmount: newOrder.total_amount,
        status: newOrder.status,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[create-order] Exception:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Internal server error during order creation' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
