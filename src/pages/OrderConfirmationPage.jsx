import React from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useOrders } from '../context/OrderContext';
import { useCart } from '../context/CartContext';
import { CheckCircle2, Package, MapPin, Calendar, ChevronRight, ArrowLeft, AlertCircle, Clock, MessageSquare, ExternalLink } from 'lucide-react';

const FULFILLMENT_STATUS_META = {
  pending: {
    label: 'Pending Confirmation',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  processing: {
    label: 'Processing',
    badgeClass: 'bg-[#F4F6F3] text-[#1F2933] border-[#C8D3C3]',
  },
  shipped: {
    label: 'Shipped',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
  delivered: {
    label: 'Delivered',
    badgeClass: 'bg-[#5E6F52]/10 text-[#5E6F52] border-[#5E6F52]/25',
  },
  cancelled: {
    label: 'Cancelled',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
  },
};

export function getFulfillmentStatusMeta(status) {
  const normalized = String(status || 'pending').toLowerCase();
  return FULFILLMENT_STATUS_META[normalized] || {
    label: normalized ? normalized.charAt(0).toUpperCase() + normalized.slice(1) : 'Pending Confirmation',
    badgeClass: 'bg-[#F8F7F4] text-[#1F2933] border-[#E6E4DF]',
  };
}

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const location = useLocation();
  const { getOrderById } = useOrders();
  const { totalItems } = useCart();

  const storedRecovery = React.useMemo(() => {
    if (!orderId) return null;
    try {
      const raw = sessionStorage.getItem(`starx_wa_recovery_${orderId}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }, [orderId]);

  const rawWhatsappUrl = location.state?.whatsappUrl || storedRecovery?.whatsappUrl;
  const whatsappUrl =
    typeof rawWhatsappUrl === 'string' && rawWhatsappUrl.startsWith('https://wa.me/')
      ? rawWhatsappUrl
      : null;
  const popupBlocked = Boolean(
    location.state?.popupBlocked ?? storedRecovery?.popupBlocked
  );

  const [order, setOrder] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    async function loadOrder() {
      if (!orderId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const data = await getOrderById(orderId);
        setOrder(data);
      } catch (err) {
        console.error('Failed to load order confirmation:', err);
      } finally {
        setLoading(false);
      }
    }
    loadOrder();
  }, [orderId, getOrderById]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans flex flex-col justify-between">
        <Navbar cartCount={totalItems} />
        <main className="pt-32 pb-16 flex-grow flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-[#E6E4DF] border-t-[#5E6F52] rounded-full animate-spin"></div>
            <p className="text-xs text-[#667085] font-medium tracking-wide">Loading order details...</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isPaid = order && (order.paymentStatus === 'captured' || order.paymentStatus === 'paid');
  const fulfillmentMeta = order ? getFulfillmentStatusMeta(order.status) : null;

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* Top Navbar */}
      <Navbar cartCount={totalItems} />

      <main className="pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full flex-1">
        
        {/* Status Header */}
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-10 shadow-xs text-center mb-8 animate-in zoom-in-95 duration-200">
          {!order ? (
            <>
              <div className="w-16 h-16 rounded-full bg-[#E6E4DF]/60 text-[#667085] flex items-center justify-center mx-auto mb-4 border border-[#E6E4DF]">
                <AlertCircle className="w-8 h-8" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#667085]">
                Order Record Not Found
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
                Order Details Unavailable
              </h1>
              <p className="text-xs text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
                We could not find an active order record for ID #{orderId}. If you placed an enquiry or order via WhatsApp, our team will coordinate the details with you directly.
              </p>
            </>
          ) : order.status === 'cancelled' ? (
            <>
              <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4 border border-red-200">
                <AlertCircle className="w-8 h-8" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-red-600">
                {isPaid ? 'Order Cancelled — Payment Captured' : 'Order Cancelled'}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
                Order Cancelled
              </h1>
              <p className="text-xs text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
                {isPaid
                  ? 'This order has been cancelled. Since payment was previously captured, our team will coordinate any manual refund directly with you.'
                  : 'This order has been cancelled and will not be fulfilled.'}
              </p>
            </>
          ) : isPaid ? (
            <>
              <div className="w-16 h-16 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto mb-4 border border-[#5E6F52]/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E6F52]">
                Payment Confirmed & Order Recorded
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
                Thank You for Your Order!
              </h1>
              <p className="text-xs text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
                Your payment was verified and your order has been placed. A historical record has been saved to your account.
              </p>
            </>
          ) : (
            <>
              <div className="w-16 h-16 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto mb-4 border border-[#5E6F52]/20">
                <Clock className="w-8 h-8" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E6F52]">
                {order.paymentStatus === 'unpaid'
                  ? 'Order Received — Payment Pending / WhatsApp Order'
                  : `Order Status: ${order.status.toUpperCase()}`}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
                Order Received
              </h1>
              <p className="text-xs text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
                Your order details have been recorded. For offline or WhatsApp ordering, payment and dispatch details will be confirmed directly by our team.
              </p>
            </>
          )}

          {order && (
            <div className="mt-6 p-4 bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl max-w-md mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="text-left">
                <span className="text-[10px] text-[#667085] uppercase tracking-wider block">Order ID</span>
                <span className="font-bold text-[#1F2933]">#{order.orderNumber || order.id}</span>
              </div>
              <div className="text-center">
                <span className="text-[10px] text-[#667085] uppercase tracking-wider block mb-0.5">Order Status</span>
                <span
                  data-testid="order-fulfillment-status"
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${fulfillmentMeta.badgeClass}`}
                >
                  {fulfillmentMeta.label}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#667085] uppercase tracking-wider block">
                  {isPaid ? 'Total Paid' : 'Order Total'}
                </span>
                <span className="font-bold text-[#5E6F52]">₹{order.total?.toLocaleString('en-IN')}</span>
              </div>
            </div>
          )}

          {/* WhatsApp Recovery Action (when navigated from checkout) */}
          {whatsappUrl && !isPaid && (
            <div className="mt-6 p-4 bg-[#F4F6F3] border border-[#C8D3C3] rounded-2xl max-w-md mx-auto space-y-3 text-center">
              <p className="text-xs text-[#1F2933] leading-relaxed">
                {popupBlocked
                  ? 'Your browser may have blocked the automatic WhatsApp window. Click below to open WhatsApp and send your order reference to our team.'
                  : 'Need to reopen your WhatsApp chat? Use the button below to message our team with your order reference.'}
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-pill-primary text-xs py-3 px-6 shadow-xs gap-2 inline-flex items-center justify-center"
              >
                <MessageSquare className="w-4 h-4 text-emerald-400" />
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
            </div>
          )}

          {/* Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard/orders"
              className="btn-pill-primary text-xs py-3 px-6 shadow-xs gap-2"
            >
              <Package className="w-4 h-4" />
              <span>View Orders in Dashboard</span>
            </Link>
            <Link
              to="/products"
              className="px-6 py-3 rounded-full border border-[#E6E4DF] text-xs font-bold text-[#1F2933] hover:bg-[#F8F7F4] transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>

        {/* Order Breakdown Snapshot */}
        {order && (
          <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <h3 className="font-serif text-lg font-bold text-[#1F2933] flex items-center gap-2">
              <Package className="w-4 h-4 text-[#5E6F52]" />
              <span>Order Details Breakdown</span>
            </h3>

            {/* Items */}
            <div className="divide-y divide-[#E6E4DF] border border-[#E6E4DF] rounded-2xl overflow-hidden">
              {order.items?.map((it, idx) => (
                <div key={idx} className="p-3.5 flex items-center gap-3.5 bg-white">
                  <img src={it.image} alt={it.name} className="w-12 h-12 object-cover rounded-xl border border-[#E6E4DF] shrink-0" />
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-[#1F2933] truncate">{it.name}</h5>
                    <p className="text-[10px] text-[#667085]">Qty: {it.quantity} × ₹{it.price?.toLocaleString('en-IN')}</p>
                  </div>
                  <span className="text-xs font-bold text-[#1F2933]">₹{(it.price * it.quantity).toLocaleString('en-IN')}</span>
                </div>
              ))}
            </div>

            {/* Shipping Snapshot */}
            {order.shippingAddress && (
              <div className="bg-[#F8F7F4] border border-[#E6E4DF] p-4 rounded-2xl">
                <div className="flex items-center gap-2 text-xs font-bold text-[#1F2933] mb-1">
                  <MapPin className="w-4 h-4 text-[#5E6F52]" />
                  <span>Delivery Address Snapshot</span>
                </div>
                <p className="text-xs text-[#667085] leading-relaxed">
                  {[
                    order.shippingAddress.name,
                    order.shippingAddress.street || order.shippingAddress.address1,
                    order.shippingAddress.city,
                    order.shippingAddress.state,
                    order.shippingAddress.pin,
                  ].filter(Boolean).join(', ')}
                </p>
              </div>
            )}
          </div>
        )}

      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
