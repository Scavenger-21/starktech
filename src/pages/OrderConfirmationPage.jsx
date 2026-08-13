import React from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { useOrders } from '../context/OrderContext';
import { useCart } from '../context/CartContext';
import { CheckCircle2, Package, MapPin, Calendar, ChevronRight, ArrowLeft } from 'lucide-react';

export default function OrderConfirmationPage() {
  const { orderId } = useParams();
  const { getOrderById } = useOrders();
  const { totalItems } = useCart();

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

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* Top Navbar */}
      <Navbar cartCount={totalItems} />

      <main className="pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto w-full flex-1">
        
        {/* Celebration Header */}
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-10 shadow-xs text-center mb-8 animate-in zoom-in-95 duration-200">
          <div className="w-16 h-16 rounded-full bg-[#5E6F52]/10 text-[#5E6F52] flex items-center justify-center mx-auto mb-4 border border-[#5E6F52]/20">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E6F52]">
            Payment Successful & Order Recorded
          </span>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
            Thank You for Your Order!
          </h1>
          <p className="text-xs text-[#667085] mt-2 max-w-md mx-auto leading-relaxed">
            Your order has been successfully placed. A historical snapshot has been saved to your customer account.
          </p>

          {order ? (
            <div className="mt-6 p-4 bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl max-w-md mx-auto flex items-center justify-between text-xs">
              <div className="text-left">
                <span className="text-[10px] text-[#667085] uppercase tracking-wider block">Order ID</span>
                <span className="font-bold text-[#1F2933]">#{order.id}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-[#667085] uppercase tracking-wider block">Total Paid</span>
                <span className="font-bold text-[#5E6F52]">₹{order.total?.toLocaleString('en-IN')}</span>
              </div>
            </div>
          ) : null}

          {/* Action CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/dashboard/orders"
              className="btn-pill-primary text-xs py-3 px-6 shadow-xs gap-2"
            >
              <Package className="w-4 h-4" />
              <span>View Order in Dashboard</span>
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
                  {order.shippingAddress.name} — {order.shippingAddress.street}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pin}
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
