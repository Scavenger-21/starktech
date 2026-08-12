import React from 'react';
import { X, Package, MapPin, CreditCard, Calendar, CheckCircle2 } from 'lucide-react';

export default function OrderDetailModal({ order, onClose }) {
  if (!order) return null;

  const formatDate = (isoString) => {
    try {
      return new Date(isoString).toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[24px] max-w-2xl w-full p-6 sm:p-8 border border-[#E6E4DF] shadow-2xl relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#F8F7F4] border border-[#E6E4DF] flex items-center justify-center text-[#1F2933] hover:bg-[#1F2933] hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Order Header */}
        <div className="mb-6 pb-5 border-b border-[#E6E4DF]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-[#5E6F52]" />
                <h3 className="font-serif text-xl font-bold text-[#1F2933]">
                  Order #{order.id}
                </h3>
              </div>
              <p className="text-xs text-[#667085] mt-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                <span>Placed on {formatDate(order.createdAt)}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="bg-[#5E6F52]/10 text-[#5E6F52] border border-[#5E6F52]/20 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {order.status || 'Confirmed'}
              </span>
            </div>
          </div>
        </div>

        {/* Content Body */}
        <div className="space-y-6">
          
          {/* Purchased Items List */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5E6F52] mb-3">
              Ordered Items ({order.items?.length || 0})
            </h4>
            <div className="divide-y divide-[#E6E4DF] border border-[#E6E4DF] rounded-2xl overflow-hidden bg-[#F8F7F4]/50">
              {order.items?.map((item, idx) => (
                <div key={idx} className="p-3.5 flex items-center gap-3.5 bg-white">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-14 object-cover rounded-xl border border-[#E6E4DF] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold text-[#1F2933] truncate">
                      {item.name}
                    </h5>
                    <p className="text-[11px] text-[#667085] mt-0.5">
                      Qty: {item.quantity} × ₹{item.price?.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div className="text-xs font-bold text-[#1F2933] shrink-0">
                    ₹{((item.price || 0) * (item.quantity || 1)).toLocaleString('en-IN')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Grid for Shipping Address & Payment Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Delivery Address Snapshot */}
            <div className="bg-[#F8F7F4] border border-[#E6E4DF] p-4 rounded-2xl">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1F2933] mb-2">
                <MapPin className="w-4 h-4 text-[#5E6F52]" />
                <span>Shipping Address (Historical Snapshot)</span>
              </div>
              {order.shippingAddress ? (
                <div className="text-xs text-[#667085] space-y-0.5 leading-relaxed">
                  <p className="font-semibold text-[#1F2933]">{order.shippingAddress.name}</p>
                  <p>{order.shippingAddress.street}</p>
                  <p>{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pin}</p>
                  {order.shippingAddress.phone && <p>Phone: {order.shippingAddress.phone}</p>}
                </div>
              ) : (
                <p className="text-xs text-[#667085]">Standard Store Delivery</p>
              )}
            </div>

            {/* Payment Summary */}
            <div className="bg-[#F8F7F4] border border-[#E6E4DF] p-4 rounded-2xl">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1F2933] mb-2">
                <CreditCard className="w-4 h-4 text-[#5E6F52]" />
                <span>Payment Summary</span>
              </div>
              <div className="text-xs text-[#667085] space-y-1.5">
                <div className="flex justify-between">
                  <span>Payment Method:</span>
                  <span className="font-semibold text-[#1F2933]">{order.paymentMethod || 'Demo Payment'}</span>
                </div>
                <div className="flex justify-between">
                  <span>Payment Status:</span>
                  <span className="font-semibold text-[#5E6F52]">{order.paymentStatus || 'Paid'}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E6E4DF] font-bold text-sm text-[#1F2933]">
                  <span>Total Paid:</span>
                  <span>₹{order.total?.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
