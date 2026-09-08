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

// Web Crypto HMAC SHA-256 helper
async function computeHmacSha256(secret: string, body: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const bodyData = encoder.encode(body);

  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signatureArrayBuffer = await crypto.subtle.sign('HMAC', cryptoKey, bodyData);
  const signatureBytes = new Uint8Array(signatureArrayBuffer);

  return Array.from(signatureBytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const rzpKeySecret = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Server environment missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }

    if (!rzpKeySecret) {
      return new Response(
        JSON.stringify({ error: 'RAZORPAY_KEY_SECRET not configured in Edge Function environment' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Authenticate user from Authorization header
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

    const body = await req.json();
    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = body;

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return new Response(
        JSON.stringify({ error: 'Missing required payment verification fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 2. Fetch order from DB and verify ownership & status
    const { data: targetOrder, error: targetOrderErr } = await supabaseAdmin
      .from('orders')
      .select('id, user_id, payment_status, status')
      .eq('id', orderId)
      .single();

    if (targetOrderErr || !targetOrder) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (targetOrder.user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: You do not own this order' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (targetOrder.payment_status === 'captured') {
      return new Response(
        JSON.stringify({ success: true, message: 'Order is already marked as paid' }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Compute HMAC SHA-256 signature
    const payload = `${razorpayOrderId}|${razorpayPaymentId}`;
    const expectedSignature = await computeHmacSha256(rzpKeySecret, payload);

    const isValid = expectedSignature.toLowerCase() === razorpaySignature.toLowerCase();

    if (!isValid) {
      console.warn(`[verify-payment] Signature mismatch for order ${orderId}`);
      // Record failed payment attempt in database
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'failed',
          provider_payment_id: razorpayPaymentId,
          updated_at: new Date().toISOString(),
        })
        .eq('order_id', orderId)
        .eq('provider_order_id', razorpayOrderId);

      return new Response(
        JSON.stringify({ success: false, error: 'Invalid Razorpay payment signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Signature is valid! Call single atomic PostgreSQL RPC to verify stock, decrement stock, and update statuses
    const { data: finalizeRes, error: finalizeErr } = await supabaseAdmin.rpc('finalize_order_payment', {
      p_order_id: orderId,
      p_provider_payment_id: razorpayPaymentId,
    });

    if (finalizeErr) {
      console.error('[verify-payment] Order finalization failed in database:', finalizeErr.message);

      // Record failed payment attempt in database
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'failed',
          provider_payment_id: razorpayPaymentId,
          updated_at: new Date().toISOString(),
        })
        .eq('order_id', orderId)
        .eq('provider_order_id', razorpayOrderId);

      return new Response(
        JSON.stringify({ success: false, error: finalizeErr.message || 'Inventory allocation failed during payment verification' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId: targetOrder.id,
        paymentStatus: 'captured',
        status: 'processing',
        alreadyProcessed: finalizeRes?.already_processed || false,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[verify-payment] Exception:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Internal server error during payment verification' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
