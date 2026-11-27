import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import CartDrawer from '../components/CartDrawer';
import SearchModal from '../components/SearchModal';
import ProjectConfiguratorModal from '../components/ProjectConfiguratorModal';
import ProductDetailModal from '../components/ProductDetailModal';
import AddressFormModal from '../components/AddressFormModal';
import OrderDetailModal from '../components/OrderDetailModal';
import ProductCard from '../components/ProductCard';

import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { useOrders } from '../context/OrderContext';
import { getMyReviews, updateReview, deleteReview } from '../lib/reviews';
import { products } from '../data/products';

import {
  User,
  Package,
  Heart,
  MapPin,
  LogOut,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Check,
  ShoppingBag,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Star
} from 'lucide-react';

// ---------------------------------------------------------------------------
// 1. Dashboard Sub-Views
// ---------------------------------------------------------------------------

function DashboardOverviewTab({ onNavigateTab }) {
  const { user, profile } = useAuth();
  const { recentOrder } = useOrders();
  const { items: wishlistItems } = useWishlist();
  const [selectedOrder, setSelectedOrder] = useState(null);

  // User reviews state
  const [myReviews, setMyReviews] = useState([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [editRating, setEditRating] = useState(5);
  const [editBody, setEditBody] = useState('');
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);

  const displayName = profile?.full_name || user?.name || user?.email?.split('@')[0] || 'Engineer';

  const productMap = useMemo(() => {
    const map = {};
    (products || []).forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, []);

  useEffect(() => {
    async function loadReviews() {
      setIsLoadingReviews(true);
      const data = await getMyReviews();
      setMyReviews(data || []);
      setIsLoadingReviews(false);
    }
    if (user) {
      loadReviews();
    } else {
      setMyReviews([]);
      setIsLoadingReviews(false);
    }
  }, [user]);

  const handleStartEdit = (rev) => {
    setEditingReviewId(rev.id);
    setEditRating(rev.rating);
    setEditBody(rev.body || '');
    setEditError('');
  };

  const handleSaveEdit = async (reviewId) => {
    if (!editBody.trim()) {
      setEditError('Review text cannot be empty.');
      return;
    }
    setIsSavingEdit(true);
    setEditError('');
    const res = await updateReview(reviewId, { rating: editRating, body: editBody });
    setIsSavingEdit(false);
    if (res.error) {
      setEditError(res.error);
    } else if (res.data) {
      setMyReviews((prev) =>
        prev.map((r) =>
          r.id === reviewId
            ? { ...r, rating: res.data.rating, body: res.data.body, updated_at: res.data.updated_at }
            : r
        )
      );
      setEditingReviewId(null);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm('Are you sure you want to delete this review?')) return;
    setDeletingReviewId(reviewId);
    const res = await deleteReview(reviewId);
    setDeletingReviewId(null);
    if (res.error) {
      alert(res.error);
    } else {
      setMyReviews((prev) => prev.filter((r) => r.id !== reviewId));
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      
      {/* Account Context Banner */}
      <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#5E6F52]">
              Customer Account
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2933] mt-1">
              Welcome back, {displayName}
            </h2>
            <p className="text-xs text-[#667085] mt-1">
              {user?.email} · Member since {user?.created_at ? new Date(user.created_at).getFullYear() : '2026'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateTab('/dashboard/orders')}
              className="btn-pill-primary text-xs py-2.5 px-4 shadow-xs gap-1.5"
            >
              <Package className="w-3.5 h-3.5" />
              <span>View Orders</span>
            </button>
          </div>
        </div>
      </div>

      {/* Grid: Recent Order & Quick Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent Order Card */}
        <div className="lg:col-span-2 bg-white border border-[#E6E4DF] rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg font-bold text-[#1F2933] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#5E6F52]" />
                <span>Recent Order</span>
              </h3>
              <button
                onClick={() => onNavigateTab('/dashboard/orders')}
                className="text-xs font-semibold text-[#5E6F52] hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recentOrder ? (
              <div className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-2">
                  <div>
                    <span className="text-xs font-bold text-[#1F2933]">Order #{recentOrder.id}</span>
                    <p className="text-[10px] text-[#667085]">
                      Placed on {new Date(recentOrder.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>
                  <span className="bg-[#5E6F52]/10 text-[#5E6F52] border border-[#5E6F52]/20 text-[10px] font-bold px-2.5 py-1 rounded-full">
                    {recentOrder.status || 'Confirmed'}
                  </span>
                </div>

                <div className="space-y-2">
                  {recentOrder.items?.slice(0, 2).map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-xs">
                      <img src={item.image} alt={item.name} className="w-10 h-10 object-cover rounded-lg border border-[#E6E4DF]" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[#1F2933] truncate">{item.name}</p>
                        <p className="text-[10px] text-[#667085]">Qty: {item.quantity}</p>
                      </div>
                      <span className="font-bold text-[#1F2933]">₹{item.price?.toLocaleString('en-IN')}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#E6E4DF] flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1F2933]">Total: ₹{recentOrder.total?.toLocaleString('en-IN')}</span>
                  <button
                    onClick={() => setSelectedOrder(recentOrder)}
                    className="text-xs font-semibold text-[#5E6F52] hover:underline"
                  >
                    View Details & Snapshot
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center bg-[#F8F7F4] border border-dashed border-[#E6E4DF] rounded-2xl">
                <Package className="w-8 h-8 text-[#9CA3AF] mx-auto mb-2" />
                <p className="text-xs font-semibold text-[#1F2933]">No orders placed yet</p>
                <p className="text-[11px] text-[#667085] mt-1">Explore our engineering catalog and custom services.</p>
                <Link to="/products" className="btn-pill-primary text-xs py-2 px-4 mt-3 inline-flex">
                  Browse Products
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Quick Access Account Links */}
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#1F2933] mb-4">
              Quick Shortcuts
            </h3>

            <div className="space-y-2">
              <button
                onClick={() => onNavigateTab('/dashboard/orders')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] text-xs font-semibold text-[#1F2933] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Package className="w-4 h-4 text-[#5E6F52]" />
                  <span>Orders & History</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#667085] group-hover:text-[#5E6F52]" />
              </button>

              <button
                onClick={() => onNavigateTab('/dashboard/wishlist')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] text-xs font-semibold text-[#1F2933] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <Heart className="w-4 h-4 text-[#5E6F52]" />
                  <span>Saved Wishlist Items</span>
                </div>
                <span className="text-[10px] bg-[#5E6F52]/10 text-[#5E6F52] px-2 py-0.5 rounded-full font-bold">
                  {wishlistItems.length}
                </span>
              </button>

              <button
                onClick={() => onNavigateTab('/dashboard/addresses')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] text-xs font-semibold text-[#1F2933] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#5E6F52]" />
                  <span>Saved Delivery Addresses</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#667085] group-hover:text-[#5E6F52]" />
              </button>

              <button
                onClick={() => onNavigateTab('/dashboard/profile')}
                className="w-full flex items-center justify-between p-3 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] hover:border-[#5E6F52] text-xs font-semibold text-[#1F2933] transition-colors group"
              >
                <div className="flex items-center gap-2.5">
                  <User className="w-4 h-4 text-[#5E6F52]" />
                  <span>Account Information</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#667085] group-hover:text-[#5E6F52]" />
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Full-width My Reviews Card */}
      <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#5E6F52]/10 border border-[#5E6F52]/20 flex items-center justify-center text-[#5E6F52]">
              <Star className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#1F2933]">
                My Product Reviews
              </h3>
              <p className="text-xs text-[#667085]">
                Manage reviews you've submitted for purchased products
              </p>
            </div>
          </div>
          <span className="text-xs font-bold bg-[#F8F7F4] border border-[#E6E4DF] text-[#1F2933] px-3 py-1 rounded-full">
            {myReviews.length} {myReviews.length === 1 ? 'Review' : 'Reviews'}
          </span>
        </div>

        {isLoadingReviews ? (
          <div className="py-12 text-center">
            <div className="w-6 h-6 border-2 border-[#5E6F52] border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            <p className="text-xs text-[#667085]">Loading your reviews...</p>
          </div>
        ) : myReviews.length > 0 ? (
          <div className="space-y-4">
            {myReviews.map((rev) => {
              const prod = productMap[rev.product_id] || {
                id: rev.product_id,
                name: `Product #${rev.product_id}`,
                slug: rev.product_id,
                image: null,
              };
              const isEditing = editingReviewId === rev.id;

              return (
                <div
                  key={rev.id}
                  className="bg-[#F8F7F4] border border-[#E6E4DF] rounded-2xl p-5 transition-colors"
                >
                  {isEditing ? (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-3">
                        <h4 className="text-xs font-bold text-[#1F2933]">
                          Editing Review for {prod.name}
                        </h4>
                        <button
                          onClick={() => setEditingReviewId(null)}
                          className="text-[#667085] hover:text-[#1F2933] text-xs font-semibold"
                        >
                          Cancel
                        </button>
                      </div>

                      {editError && (
                        <div className="text-xs text-red-600 font-semibold bg-red-50 p-2.5 rounded-xl border border-red-200">
                          {editError}
                        </div>
                      )}

                      {/* Rating selection */}
                      <div>
                        <label className="block text-xs font-semibold text-[#1F2933] mb-1">
                          Rating
                        </label>
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setEditRating(star)}
                              className="p-1 focus:outline-none transition-transform hover:scale-110"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  star <= editRating
                                    ? 'text-amber-400 fill-amber-400'
                                    : 'text-gray-300'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Review body selection */}
                      <div>
                        <label className="block text-xs font-semibold text-[#1F2933] mb-1">
                          Review Text
                        </label>
                        <textarea
                          rows={3}
                          value={editBody}
                          onChange={(e) => setEditBody(e.target.value)}
                          className="w-full bg-white border border-[#E6E4DF] rounded-xl p-3 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
                        />
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => setEditingReviewId(null)}
                          className="border border-[#E6E4DF] rounded-full px-4 py-1.5 text-xs font-semibold text-[#1F2933] hover:bg-white"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isSavingEdit}
                          onClick={() => handleSaveEdit(rev.id)}
                          className="btn-pill-primary text-xs py-1.5 px-4 shadow-xs"
                        >
                          {isSavingEdit ? 'Saving...' : 'Save Changes'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5 flex-1 min-w-0">
                        {prod.image ? (
                          <img
                            src={prod.image}
                            alt={prod.name}
                            className="w-14 h-14 object-cover rounded-xl border border-[#E6E4DF] shrink-0"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-[#E6E4DF]/50 rounded-xl border border-[#E6E4DF] flex items-center justify-center text-[#667085] shrink-0">
                            <ShoppingBag className="w-6 h-6" />
                          </div>
                        )}

                        <div className="space-y-1 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              to={`/products/${prod.slug || prod.id}`}
                              className="font-serif text-base font-bold text-[#1F2933] hover:text-[#5E6F52] transition-colors truncate flex items-center gap-1 group"
                            >
                              <span>{prod.name}</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#5E6F52]" />
                            </Link>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {/* Rating Stars */}
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-3.5 h-3.5 ${
                                    star <= rev.rating
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>

                            {/* Verified Badge */}
                            {rev.is_verified_purchase && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-[#5E6F52]/10 text-[#5E6F52] border border-[#5E6F52]/20 px-2 py-0.5 rounded-full">
                                <Check className="w-3 h-3" />
                                <span>Verified Purchase</span>
                              </span>
                            )}

                            <span className="text-[11px] text-[#667085]">
                              Reviewed on {new Date(rev.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>

                          {rev.body && (
                            <p className="text-xs text-[#1F2933] mt-2 leading-relaxed bg-white/60 p-3 rounded-xl border border-[#E6E4DF]/60">
                              "{rev.body}"
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 self-end sm:self-start shrink-0">
                        <button
                          onClick={() => handleStartEdit(rev)}
                          className="p-2 rounded-xl border border-[#E6E4DF] bg-white text-[#1F2933] hover:bg-[#F8F7F4] hover:border-[#5E6F52] transition-colors flex items-center gap-1.5 text-xs font-semibold shadow-2xs"
                          title="Edit review"
                        >
                          <Edit2 className="w-3.5 h-3.5 text-[#5E6F52]" />
                          <span>Edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(rev.id)}
                          disabled={deletingReviewId === rev.id}
                          className="p-2 rounded-xl border border-[#E6E4DF] bg-white text-red-600 hover:bg-red-50 hover:border-red-200 transition-colors flex items-center gap-1.5 text-xs font-semibold shadow-2xs"
                          title="Delete review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{deletingReviewId === rev.id ? 'Deleting...' : 'Delete'}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center bg-[#F8F7F4] border border-dashed border-[#E6E4DF] rounded-2xl">
            <Star className="w-8 h-8 text-[#9CA3AF] mx-auto mb-2" />
            <p className="text-xs font-semibold text-[#1F2933]">No Reviews Submitted Yet</p>
            <p className="text-[11px] text-[#667085] mt-1 max-w-md mx-auto">
              Share your experience on products you've purchased. Verified reviews help other engineers make informed choices.
            </p>
            <Link to="/products" className="btn-pill-primary text-xs py-2 px-4 mt-3 inline-flex">
              Explore Store Catalog
            </Link>
          </div>
        )}
      </div>

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}


function DashboardOrdersTab() {
  const { orders } = useOrders();
  const [selectedOrder, setSelectedOrder] = useState(null);

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#1F2933]">Order History</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            View completed purchases & immutable shipping snapshots
          </p>
        </div>
      </div>

      {orders.length > 0 ? (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="bg-white border border-[#E6E4DF] rounded-3xl p-5 shadow-xs hover:border-[#5E6F52] transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E4DF] pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-serif text-base font-bold text-[#1F2933]">Order #{ord.id}</span>
                    <span className="bg-[#5E6F52]/10 text-[#5E6F52] border border-[#5E6F52]/20 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                      {ord.status || 'Confirmed'}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#667085]">
                    Placed on {new Date(ord.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-xs text-[#667085] block">Total Amount</span>
                  <span className="font-serif text-base font-bold text-[#1F2933]">
                    ₹{ord.total?.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* Items Preview */}
              <div className="py-3 space-y-2">
                {ord.items?.map((it, idx) => (
                  <div key={idx} className="flex items-center gap-3 text-xs">
                    <img src={it.image} alt={it.name} className="w-10 h-10 object-cover rounded-lg border border-[#E6E4DF] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#1F2933] truncate">{it.name}</p>
                      <p className="text-[10px] text-[#667085]">Quantity: {it.quantity}</p>
                    </div>
                    <span className="font-bold text-[#1F2933]">₹{(it.price * it.quantity).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-[#E6E4DF] flex items-center justify-between">
                <span className="text-[11px] text-[#667085]">
                  Payment: {ord.paymentMethod || 'Demo Payment'} ({ord.paymentStatus || 'Paid'})
                </span>
                <button
                  onClick={() => setSelectedOrder(ord)}
                  className="btn-pill-primary text-xs py-1.5 px-4 shadow-xs"
                >
                  View Order Details
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-12 text-center shadow-xs">
          <Package className="w-12 h-12 text-[#9CA3AF] mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-[#1F2933]">No Order History</h3>
          <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
            You haven't placed any orders yet. Completed purchases will appear here with full snapshots.
          </p>
          <Link to="/products" className="btn-pill-primary text-xs py-2.5 px-5 mt-4 inline-flex">
            Explore Store Catalog
          </Link>
        </div>
      )}

      <OrderDetailModal order={selectedOrder} onClose={() => setSelectedOrder(null)} />
    </div>
  );
}

function DashboardWishlistTab() {
  const { items, remove } = useWishlist();
  const { add: addToCart } = useCart();
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#1F2933]">Saved Wishlist Items</h2>
        <p className="text-xs text-[#667085] mt-0.5">
          Products you've saved for quick access ({items.length})
        </p>
      </div>

      {items.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((prod) => (
            <div key={prod.id} className="relative group">
              <ProductCard
                product={prod}
                onAddToCart={(p) => addToCart(p)}
                onQuickView={(p) => setQuickViewProduct(p)}
              />
              <button
                onClick={() => remove(prod.id)}
                title="Remove from wishlist"
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 border border-[#E6E4DF] text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors shadow-xs"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-12 text-center shadow-xs">
          <Heart className="w-12 h-12 text-[#9CA3AF] mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-[#1F2933]">Your Wishlist is Empty</h3>
          <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
            Browse our catalog and save items you want to keep an eye on.
          </p>
          <Link to="/products" className="btn-pill-primary text-xs py-2.5 px-5 mt-4 inline-flex">
            Discover Products
          </Link>
        </div>
      )}

      <ProductDetailModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(p) => addToCart(p)}
      />
    </div>
  );
}

function DashboardAddressesTab() {
  const { user, addresses: authAddresses, removeAddress, saveAddress } = useAuth();
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressToEdit, setAddressToEdit] = useState(null);

  const addresses = authAddresses || [];

  const handleOpenAdd = () => {
    setAddressToEdit(null);
    setIsAddressModalOpen(true);
  };

  const handleOpenEdit = (addr) => {
    setAddressToEdit(addr);
    setIsAddressModalOpen(true);
  };

  const handleMakeDefault = (addr) => {
    saveAddress({ ...addr, isDefault: true });
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#1F2933]">Saved Addresses</h2>
          <p className="text-xs text-[#667085] mt-0.5">
            Manage your delivery locations for fast checkout
          </p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="btn-pill-primary text-xs py-2.5 px-4 shadow-xs gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Address</span>
        </button>
      </div>

      {addresses.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`bg-white border rounded-3xl p-5 shadow-xs relative flex flex-col justify-between transition-all ${
                addr.isDefault ? 'border-[#5E6F52] ring-1 ring-[#5E6F52]/30' : 'border-[#E6E4DF]'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#F8F7F4] text-[#1F2933] border border-[#E6E4DF]">
                    {addr.label || 'Delivery Address'}
                  </span>
                  {addr.isDefault && (
                    <span className="bg-[#5E6F52]/10 text-[#5E6F52] text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-[#5E6F52]/20 flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      Default
                    </span>
                  )}
                </div>

                <h4 className="font-serif text-base font-bold text-[#1F2933]">{addr.name}</h4>
                <p className="text-xs text-[#667085] mt-1 leading-relaxed">{addr.street}</p>
                <p className="text-xs text-[#667085]">
                  {addr.city}, {addr.state} - {addr.pin}
                </p>
                {addr.phone && <p className="text-xs text-[#667085] mt-1">Phone: {addr.phone}</p>}
              </div>

              <div className="pt-4 border-t border-[#E6E4DF] mt-4 flex items-center justify-between">
                {!addr.isDefault ? (
                  <button
                    onClick={() => handleMakeDefault(addr)}
                    className="text-[11px] font-semibold text-[#5E6F52] hover:underline"
                  >
                    Set as default
                  </button>
                ) : (
                  <span className="text-[11px] text-[#667085]">Default Address</span>
                )}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(addr)}
                    className="p-1.5 rounded-lg border border-[#E6E4DF] text-[#1F2933] hover:bg-[#F8F7F4]"
                    title="Edit address"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => removeAddress(addr.id)}
                    className="p-1.5 rounded-lg border border-[#E6E4DF] text-red-500 hover:bg-red-50"
                    title="Delete address"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-[#E6E4DF] rounded-3xl p-12 text-center shadow-xs">
          <MapPin className="w-12 h-12 text-[#9CA3AF] mx-auto mb-3" />
          <h3 className="font-serif text-lg font-bold text-[#1F2933]">No Saved Addresses</h3>
          <p className="text-xs text-[#667085] mt-1 max-w-sm mx-auto">
            Add your shipping address to speed up your engineering lab checkouts.
          </p>
          <button
            onClick={handleOpenAdd}
            className="btn-pill-primary text-xs py-2.5 px-5 mt-4 inline-flex gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Delivery Address</span>
          </button>
        </div>
      )}

      <AddressFormModal
        isOpen={isAddressModalOpen}
        onClose={() => setIsAddressModalOpen(false)}
        addressToEdit={addressToEdit}
      />
    </div>
  );
}

function DashboardProfileTab() {
  const { user, profile, updateProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name || user?.name || '');
  const [phone, setPhone] = useState(profile?.phone || user?.phone || '');
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name || '');
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError('Name is required');
      return;
    }

    const res = await updateProfile({ full_name: name, phone });
    if (res && res.error) {
      setError(res.error);
    } else {
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-200">
      <div>
        <h2 className="font-serif text-2xl font-bold text-[#1F2933]">Account Information</h2>
        <p className="text-xs text-[#667085] mt-0.5">
          Manage your personal details and contact preferences
        </p>
      </div>

      <div className="bg-white border border-[#E6E4DF] rounded-3xl p-6 sm:p-8 max-w-xl shadow-xs">
        
        {savedSuccess && (
          <div className="mb-4 bg-[#5E6F52]/10 border border-[#5E6F52]/30 rounded-2xl p-3.5 text-xs text-[#5E6F52] font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Profile information updated successfully!</span>
          </div>
        )}

        {error && (
          <div className="mb-4 bg-red-50 border border-red-200 rounded-2xl p-3.5 text-xs text-red-600 font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#1F2933] mb-1">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3.5 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2933] mb-1">Email Address</label>
            <input
              type="email"
              value={user?.email || ''}
              disabled
              className="w-full bg-[#E6E4DF]/40 border border-[#E6E4DF] rounded-xl px-3.5 py-2.5 text-xs text-[#667085] cursor-not-allowed"
            />
            <p className="text-[10px] text-[#667085] mt-1">
              Email address is associated with your account login credentials and cannot be modified.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1F2933] mb-1">Phone Number</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full bg-[#F8F7F4] border border-[#E6E4DF] rounded-xl px-3.5 py-2.5 text-xs text-[#1F2933] focus:outline-none focus:border-[#5E6F52]"
            />
          </div>

          <div className="pt-4 border-t border-[#E6E4DF] flex justify-end">
            <button type="submit" className="btn-pill-primary text-xs py-2.5 px-6 shadow-xs">
              Save Profile Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. Main Dashboard Page Layout Component
// ---------------------------------------------------------------------------

export default function DashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const { totalItems } = useCart();

  // Modal states for navbar overlays
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isProjectWizardOpen, setIsProjectWizardOpen] = useState(false);

  // Tab path mapping
  const currentPath = location.pathname;

  const tabs = [
    { path: '/dashboard', label: 'Overview', icon: User },
    { path: '/dashboard/orders', label: 'Orders', icon: Package },
    { path: '/dashboard/wishlist', label: 'Saved Items', icon: Heart },
    { path: '/dashboard/addresses', label: 'Addresses', icon: MapPin },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const renderActiveTabContent = () => {
    if (currentPath === '/dashboard/orders') return <DashboardOrdersTab />;
    if (currentPath === '/dashboard/wishlist') return <DashboardWishlistTab />;
    if (currentPath === '/dashboard/addresses') return <DashboardAddressesTab />;
    if (currentPath === '/dashboard/profile') return <DashboardOverviewTab onNavigateTab={(p) => navigate(p)} />;
    return <DashboardOverviewTab onNavigateTab={(p) => navigate(p)} />;
  };

  return (
    <div className="min-h-screen bg-[#F8F7F4] text-[#1F2933] font-sans selection:bg-[#5E6F52] selection:text-white flex flex-col justify-between">
      
      {/* Top Navigation Bar */}
      <Navbar
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenSearch={() => setIsSearchOpen(true)}
        cartCount={totalItems}
      />

      {/* Main Content Area */}
      <main className="pt-24 sm:pt-28 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex-1">
        
        {/* Compact Pill Sub-Navigation Bar */}
        <div className="mb-8 overflow-x-auto pb-2 scrollbar-none">
          <div className="flex items-center gap-2 bg-white border border-[#E6E4DF] p-1.5 rounded-full shadow-xs w-max">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive =
                tab.path === '/dashboard'
                  ? currentPath === '/dashboard'
                  : currentPath.startsWith(tab.path);

              return (
                <button
                  key={tab.path}
                  onClick={() => navigate(tab.path)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-[#1F2933] text-white shadow-xs'
                      : 'text-[#667085] hover:text-[#1F2933] hover:bg-[#F8F7F4]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            <div className="h-4 w-px bg-[#E6E4DF] mx-1" />

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Tab Content Container */}
        {renderActiveTabContent()}

      </main>

      {/* Footer */}
      <Footer onOpenProjectWizard={() => setIsProjectWizardOpen(true)} />

      {/* Shared Overlays */}
      <AuthModal isOpen={isAuthOpen} onClose={() => setIsAuthOpen(false)} />
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
      <SearchModal isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <ProjectConfiguratorModal
        isOpen={isProjectWizardOpen}
        onClose={() => setIsProjectWizardOpen(false)}
      />
    </div>
  );
}
