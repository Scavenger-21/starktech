import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.112.3';

function getCorsHeaders(req: Request) {
  const allowedOrigin = Deno.env.get('ALLOWED_ORIGIN');
  const requestOrigin = req.headers.get('origin');
  const origin = allowedOrigin || requestOrigin || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-razorpay-signature',
  };
}

// Web Crypto HMAC SHA-256 helper for raw webhook payload signature validation
async function computeHmacSha256(secret: string, bodyText: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const bodyData = encoder.encode(bodyText);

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
    // Accepts dedicated RAZORPAY_WEBHOOK_SECRET or falls back to RAZORPAY_KEY_SECRET
    const webhookSecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET') || Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error('Server environment missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    }

    if (!webhookSecret) {
      return new Response(
        JSON.stringify({ error: 'RAZORPAY_WEBHOOK_SECRET / RAZORPAY_KEY_SECRET not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 1. Extract raw body text and signature header
    const rzpSignature = req.headers.get('x-razorpay-signature');
    if (!rzpSignature) {
      return new Response(
        JSON.stringify({ error: 'Missing x-razorpay-signature header' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const rawBody = await req.text();

    // 2. Verify Razorpay HMAC signature
    const expectedSignature = await computeHmacSha256(webhookSecret, rawBody);
    if (expectedSignature.toLowerCase() !== rzpSignature.toLowerCase()) {
      console.warn('[razorpay-webhook] Invalid signature received');
      return new Response(
        JSON.stringify({ error: 'Invalid webhook signature' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Parse JSON event payload
    const event = JSON.parse(rawBody);
    const eventType = event.event;
    console.log(`[razorpay-webhook] Received valid event: ${eventType}`);

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);
    const now = new Date().toISOString();

    if (eventType === 'payment.captured' || eventType === 'payment.authorized') {
      const paymentEntity = event.payload?.payment?.entity;
      if (!paymentEntity) {
        return new Response(JSON.stringify({ error: 'Invalid payload structure' }), { status: 400, headers: corsHeaders });
      }

      const rzpPaymentId = paymentEntity.id;
      const rzpOrderId = paymentEntity.order_id;
      const supabaseOrderId = paymentEntity.notes?.supabase_order_id;

      // Locate order by UUID from notes OR by provider_order_id in payments table
      let targetOrderId = supabaseOrderId;

      if (!targetOrderId && rzpOrderId) {
        const { data: payRow } = await supabaseAdmin
          .from('payments')
          .select('order_id')
          .eq('provider_order_id', rzpOrderId)
          .maybeSingle();

        if (payRow) targetOrderId = payRow.order_id;
      }

      if (!targetOrderId) {
        console.warn(`[razorpay-webhook] Could not match order for Razorpay order ID ${rzpOrderId}`);
        return new Response(JSON.stringify({ warning: 'Order record not found for webhook' }), { status: 200, headers: corsHeaders });
      }

      // Check existing order status (idempotency check — avoid double processing)
      const { data: existingOrder } = await supabaseAdmin
        .from('orders')
        .select('id, payment_status, status')
        .eq('id', targetOrderId)
        .single();

      if (existingOrder?.payment_status === 'captured') {
        console.log(`[razorpay-webhook] Order ${targetOrderId} is already captured. Skipping duplicate processing.`);
        return new Response(JSON.stringify({ success: true, message: 'Already processed' }), { status: 200, headers: corsHeaders });
      }

      // Atomically update payment record
      await supabaseAdmin
        .from('payments')
        .update({
          status: 'captured',
          provider_payment_id: rzpPaymentId,
          updated_at: now,
        })
        .eq('order_id', targetOrderId);

      // Update order status
      await supabaseAdmin
        .from('orders')
        .update({
          payment_status: 'captured',
          status: 'processing',
          updated_at: now,
        })
        .eq('id', targetOrderId);

      console.log(`[razorpay-webhook] Order ${targetOrderId} successfully marked as captured & processing.`);
    } else if (eventType === 'payment.failed') {
      const paymentEntity = event.payload?.payment?.entity;
      const rzpOrderId = paymentEntity?.order_id;
      const supabaseOrderId = paymentEntity?.notes?.supabase_order_id;

      if (supabaseOrderId) {
        await supabaseAdmin
          .from('payments')
          .update({
            status: 'failed',
            provider_payment_id: paymentEntity?.id,
            updated_at: now,
          })
          .eq('order_id', supabaseOrderId);
      }
    }

    return new Response(
      JSON.stringify({ success: true, event: eventType }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    console.error('[razorpay-webhook] Error:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Internal server error processing webhook' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
