import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.112.3';

const LOCAL_DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:4173',
  'http://localhost:4174',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:4173',
  'http://127.0.0.1:4174',
];

function getAllowedOrigins(): Set<string> {
  const configured = (Deno.env.get('ALLOWED_ORIGIN') || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return new Set(configured.length > 0 ? configured : LOCAL_DEV_ORIGINS);
}

function getCorsHeaders(req: Request): { headers: Record<string, string>; originAllowed: boolean } {
  const requestOrigin = req.headers.get('origin');
  const baseHeaders: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };

  if (!requestOrigin) {
    // Non-browser / server-to-server request with no Origin header; never emit '*'
    return { headers: baseHeaders, originAllowed: true };
  }

  const allowedOrigins = getAllowedOrigins();
  if (!allowedOrigins.has(requestOrigin)) {
    return { headers: baseHeaders, originAllowed: false };
  }

  return {
    headers: {
      ...baseHeaders,
      'Access-Control-Allow-Origin': requestOrigin,
      Vary: 'Origin',
    },
    originAllowed: true,
  };
}

const ALLOWED_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

// Strictly allow only forward fulfillment transitions via this endpoint.
// Confirmation (pending -> processing) MUST use admin_confirm_order() RPC.
// Cancellation (* -> cancelled) MUST use admin_cancel_order() RPC.
const ALLOWED_FULFILLMENT_TRANSITIONS: Record<string, string[]> = {
  processing: ['shipped'],
  shipped: ['delivered'],
};

serve(async (req) => {
  const { headers: corsHeaders, originAllowed } = getCorsHeaders(req);
  if (!originAllowed) {
    return new Response(
      JSON.stringify({ error: 'Origin not allowed' }),
      { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Server environment missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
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
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);

    if (userErr || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: Invalid auth token' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Verify caller is an authenticated admin (app_metadata.role === 'admin')
    const userRole = user.app_metadata?.role;
    if (userRole !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin privilege required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const body = await req.json();
    const { orderId, status, notes } = body;

    if (!orderId || !status) {
      return new Response(
        JSON.stringify({ error: 'orderId and status are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return new Response(
        JSON.stringify({ error: `Invalid status '${status}'. Allowed values: ${ALLOWED_STATUSES.join(', ')}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Fetch existing order to verify existence and current status
    const { data: existingOrder, error: fetchErr } = await supabaseAdmin
      .from('orders')
      .select('id, status, payment_status, total_amount')
      .eq('id', orderId)
      .single();

    if (fetchErr || !existingOrder) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Enforce strict state-transition rules (never bypass confirmation or cancellation RPCs)
    if (status !== existingOrder.status) {
      if (existingOrder.status === 'pending' && status === 'processing') {
        return new Response(
          JSON.stringify({
            error: 'Order confirmation (pending -> processing) must use the Confirm Order workflow to validate and deduct inventory.',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (status === 'cancelled') {
        return new Response(
          JSON.stringify({
            error: 'Order cancellation must use the Cancel Order workflow to handle inventory safely.',
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const allowedNext = ALLOWED_FULFILLMENT_TRANSITIONS[existingOrder.status] || [];
      if (!allowedNext.includes(status)) {
        return new Response(
          JSON.stringify({
            error: `Invalid status transition from '${existingOrder.status}' to '${status}'.`,
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // 5. Update ONLY allowed operational fields (status, notes, updated_at)
    // Financial and payment fields are strictly untouched; optimistic concurrency check on previous status
    const updatePayload: Record<string, any> = {
      status,
      updated_at: new Date().toISOString(),
    };

    if (typeof notes === 'string') {
      updatePayload.notes = notes;
    }

    const { data: updatedOrder, error: updateErr } = await supabaseAdmin
      .from('orders')
      .update(updatePayload)
      .eq('id', orderId)
      .eq('status', existingOrder.status)
      .select('id, order_number, status, payment_status, updated_at')
      .maybeSingle();

    if (updateErr) {
      throw new Error(`Failed to update order status: ${updateErr.message}`);
    }

    if (!updatedOrder) {
      return new Response(
        JSON.stringify({ error: 'Order status changed concurrently; please refresh and retry.' }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId: updatedOrder.id,
        orderNumber: updatedOrder.order_number,
        previousStatus: existingOrder.status,
        newStatus: updatedOrder.status,
        paymentStatus: updatedOrder.payment_status,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[update-order-status] Exception:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
