import React, { useState, useEffect } from 'react';
import AdminLayout from '../../components/AdminLayout';
import {
  getAdminProducts,
  setProductFeatured,
  updateProductsFeaturedOrder,
  getAdminReviews,
  setReviewFeatured,
  updateReviewsFeaturedOrder
} from '../../lib/adminFeatured';

export default function AdminFeaturedPage() {
  const [activeTab, setActiveTab] = useState('products'); // 'products' | 'reviews'

  // Products state
  const [productsList, setProductsList] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);

  // Reviews state
  const [reviewsList, setReviewsList] = useState([]);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);
  const [isAddReviewOpen, setIsAddReviewOpen] = useState(false);

  // Feedback states
  const [statusMessage, setStatusMessage] = useState({ text: '', isError: false });

  const showStatus = (text, isError = false) => {
    setStatusMessage({ text, isError });
    setTimeout(() => setStatusMessage({ text: '', isError: false }), 3500);
  };

  // Load products & reviews
  const loadData = async () => {
    setIsLoadingProducts(true);
    setIsLoadingReviews(true);
    const [prods, revs] = await Promise.all([getAdminProducts(), getAdminReviews()]);
    setProductsList(prods);
    setReviewsList(revs);
    setIsLoadingProducts(false);
    setIsLoadingReviews(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Filter lists
  const featuredProducts = productsList
    .filter((p) => p.featured)
    .sort((a, b) => a.featured_order - b.featured_order);

  const availableProducts = productsList.filter((p) => !p.featured);

  const featuredReviews = reviewsList
    .filter((r) => r.is_featured)
    .sort((a, b) => a.featured_order - b.featured_order);

  const availableReviews = reviewsList.filter((r) => !r.is_featured);

  // ---------------------------------------------------------------------------
  // Featured Products Handlers
  // ---------------------------------------------------------------------------
  const handleAddProduct = async (productId) => {
    const nextOrder = featuredProducts.length > 0
      ? Math.max(...featuredProducts.map((p) => p.featured_order)) + 1
      : 1;

    const res = await setProductFeatured(productId, true, nextOrder);
    if (res.error) {
      showStatus(res.error, true);
    } else {
      showStatus('Product added to Featured section.');
      setIsAddProductOpen(false);
      loadData();
    }
  };

  const handleRemoveProduct = async (productId) => {
    const res = await setProductFeatured(productId, false, 0);
    if (res.error) {
      showStatus(res.error, true);
    } else {
      showStatus('Product removed from Featured section.');
      loadData();
    }
  };

  const handleMoveProduct = async (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === featuredProducts.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const items = [...featuredProducts];
    const [moved] = items.splice(index, 1);
    items.splice(targetIndex, 0, moved);

    // Re-index orders
    const updates = items.map((item, idx) => ({
      id: item.id,
      featured_order: idx + 1
    }));

    // Optimistic UI update
    setProductsList((prev) =>
      prev.map((p) => {
        const match = updates.find((u) => u.id === p.id);
        return match ? { ...p, featured_order: match.featured_order } : p;
      })
    );

    const res = await updateProductsFeaturedOrder(updates);
    if (res.error) {
      showStatus(res.error, true);
      loadData();
    } else {
      showStatus('Product order updated.');
    }
  };

  // ---------------------------------------------------------------------------
  // Featured Reviews Handlers
  // ---------------------------------------------------------------------------
  const handleAddReview = async (reviewId) => {
    const nextOrder = featuredReviews.length > 0
      ? Math.max(...featuredReviews.map((r) => r.featured_order)) + 1
      : 1;

    const res = await setReviewFeatured(reviewId, true, nextOrder);
    if (res.error) {
      showStatus(res.error, true);
    } else {
      showStatus('Customer review featured on landing page.');
      setIsAddReviewOpen(false);
      loadData();
    }
  };

  const handleRemoveReview = async (reviewId) => {
    const res = await setReviewFeatured(reviewId, false, 0);
    if (res.error) {
      showStatus(res.error, true);
    } else {
      showStatus('Review removed from Featured section.');
      loadData();
    }
  };

  const handleMoveReview = async (index, direction) => {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === featuredReviews.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const items = [...featuredReviews];
    const [moved] = items.splice(index, 1);
    items.splice(targetIndex, 0, moved);

    const updates = items.map((item, idx) => ({
      id: item.id,
      featured_order: idx + 1
    }));

    setReviewsList((prev) =>
      prev.map((r) => {
        const match = updates.find((u) => u.id === r.id);
        return match ? { ...r, featured_order: match.featured_order } : r;
      })
    );

    const res = await updateReviewsFeaturedOrder(updates);
    if (res.error) {
      showStatus(res.error, true);
      loadData();
    } else {
      showStatus('Review order updated.');
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E6E0] pb-5">
          <div>
            <span className="text-[10px] font-bold text-[#6B7280] tracking-widest uppercase">
              Landing Page Control
            </span>
            <h1 className="text-xl sm:text-2xl font-bold text-[#172330] mt-0.5">
              Featured Content Management
            </h1>
            <p className="text-xs text-[#6B7280] mt-1">
              Select and reorder products and real customer reviews shown on the main landing page.
            </p>
          </div>

          {/* Tab Switcher */}
          <div className="flex items-center gap-1 bg-[#E8E6E0]/60 p-1 rounded-lg">
            <button
              onClick={() => setActiveTab('products')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'products'
                  ? 'bg-white text-[#172330] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#172330]'
              }`}
            >
              Featured Products ({featuredProducts.length})
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                activeTab === 'reviews'
                  ? 'bg-white text-[#172330] shadow-xs'
                  : 'text-[#6B7280] hover:text-[#172330]'
              }`}
            >
              Featured Reviews ({featuredReviews.length})
            </button>
          </div>
        </div>

        {/* Status Alert Banner */}
        {statusMessage.text && (
          <div
            className={`p-3 rounded-lg text-xs font-semibold flex items-center justify-between transition-all ${
              statusMessage.isError
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
            }`}
          >
            <span>{statusMessage.text}</span>
            <button onClick={() => setStatusMessage({ text: '', isError: false })} className="text-xs opacity-60 hover:opacity-100">
              ✕
            </button>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 1: FEATURED PRODUCTS MANAGEMENT                                 */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-[#E8E6E0]">
              <div>
                <h3 className="text-sm font-bold text-[#172330]">
                  Landing Page "Featured Products" Section
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Products in this list appear dynamically in the homepage product grid.
                </p>
              </div>
              <button
                onClick={() => setIsAddProductOpen(true)}
                className="px-3.5 py-2 bg-[#172330] text-white text-xs font-semibold rounded-lg hover:bg-[#243447] transition-colors flex items-center gap-1.5"
              >
                <span>+ Add Product to Featured</span>
              </button>
            </div>

            {isLoadingProducts ? (
              <div className="py-12 text-center text-xs text-[#6B7280]">Loading products...</div>
            ) : featuredProducts.length > 0 ? (
              <div className="bg-white border border-[#E8E6E0] rounded-xl overflow-hidden shadow-xs divide-y divide-[#E8E6E0]">
                {featuredProducts.map((prod, idx) => (
                  <div key={prod.id} className="p-4 flex items-center justify-between gap-4 hover:bg-[#F7F7F4]/50 transition-colors">
                    <div className="flex items-center gap-3.5 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-full bg-[#F4F4F0] text-[#172330] text-xs font-bold flex items-center justify-center shrink-0 border border-[#E8E6E0]">
                        {idx + 1}
                      </span>
                      {prod.image && (
                        <img src={prod.image} alt={prod.name} className="w-12 h-12 object-cover rounded-lg border border-[#E8E6E0] shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-bold text-[#172330] truncate">{prod.name}</h4>
                        <div className="flex items-center gap-2 text-[11px] text-[#6B7280] mt-0.5">
                          <span>{prod.price_display || `₹${prod.price}`}</span>
                          <span>•</span>
                          <span className="bg-[#F4F4F0] px-2 py-0.5 rounded text-[10px] text-[#172330] font-medium">
                            {prod.tag || 'Product'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleMoveProduct(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 border border-[#E8E6E0] rounded-md text-xs font-bold hover:bg-[#F4F4F0] disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => handleMoveProduct(idx, 'down')}
                        disabled={idx === featuredProducts.length - 1}
                        className="p-1.5 border border-[#E8E6E0] rounded-md text-xs font-bold hover:bg-[#F4F4F0] disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => handleRemoveProduct(prod.id)}
                        className="px-2.5 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-md transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-dashed border-[#E8E6E0] rounded-xl p-8 text-center">
                <p className="text-xs font-semibold text-[#172330]">No Products Featured</p>
                <p className="text-[11px] text-[#6B7280] mt-1">
                  Click "+ Add Product to Featured" above to select products from your catalog.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* TAB 2: FEATURED REVIEWS MANAGEMENT                                  */}
        {/* ------------------------------------------------------------------- */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-[#E8E6E0]">
              <div>
                <h3 className="text-sm font-bold text-[#172330]">
                  Landing Page "Trusted by Creators & Engineers" Section
                </h3>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Select real customer reviews from <code className="bg-[#F4F4F0] px-1 rounded">product_reviews</code> to display on the landing page.
                </p>
              </div>
              <button
                onClick={() => setIsAddReviewOpen(true)}
                className="px-3.5 py-2 bg-[#172330] text-white text-xs font-semibold rounded-lg hover:bg-[#243447] transition-colors flex items-center gap-1.5"
              >
                <span>+ Select Review to Feature</span>
              </button>
            </div>

            {isLoadingReviews ? (
              <div className="py-12 text-center text-xs text-[#6B7280]">Loading reviews...</div>
            ) : featuredReviews.length > 0 ? (
              <div className="bg-white border border-[#E8E6E0] rounded-xl overflow-hidden shadow-xs divide-y divide-[#E8E6E0]">
                {featuredReviews.map((rev, idx) => (
                  <div key={rev.id} className="p-4 flex items-start justify-between gap-4 hover:bg-[#F7F7F4]/50 transition-colors">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <span className="w-6 h-6 rounded-full bg-[#F4F4F0] text-[#172330] text-xs font-bold flex items-center justify-center shrink-0 border border-[#E8E6E0] mt-0.5">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#172330]">
                            {rev.author_display_name || 'Verified Customer'}
                          </span>
                          <span className="text-amber-500 text-xs">
                            {'★'.repeat(rev.rating)}
                          </span>
                          {rev.is_verified_purchase && (
                            <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                              Verified Purchase
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#172330] italic bg-[#F8F7F4] p-2.5 rounded-lg border border-[#E8E6E0] leading-relaxed">
                          "{rev.body}"
                        </p>
                        <p className="text-[10px] text-[#6B7280]">
                          Product ID: {rev.product_id} • Reviewed on {new Date(rev.created_at).toLocaleDateString('en-IN')}
                        </p>
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2 shrink-0 self-start">
                      <button
                        onClick={() => handleMoveReview(idx, 'up')}
                        disabled={idx === 0}
                        className="p-1.5 border border-[#E8E6E0] rounded-md text-xs font-bold hover:bg-[#F4F4F0] disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Up"
                      >
                        ↑
                      </button>
                      <button
                        onClick={() => handleMoveReview(idx, 'down')}
                        disabled={idx === featuredReviews.length - 1}
                        className="p-1.5 border border-[#E8E6E0] rounded-md text-xs font-bold hover:bg-[#F4F4F0] disabled:opacity-30 disabled:cursor-not-allowed"
                        title="Move Down"
                      >
                        ↓
                      </button>
                      <button
                        onClick={() => handleRemoveReview(rev.id)}
                        className="px-2.5 py-1.5 border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-md transition-colors"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white border border-dashed border-[#E8E6E0] rounded-xl p-8 text-center">
                <p className="text-xs font-semibold text-[#172330]">No Reviews Featured</p>
                <p className="text-[11px] text-[#6B7280] mt-1 max-w-sm mx-auto">
                  Click "+ Select Review to Feature" above to select verified customer reviews to showcase on your landing page.
                </p>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* MODAL: ADD PRODUCT TO FEATURED                                      */}
        {/* ------------------------------------------------------------------- */}
        {isAddProductOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-md w-full p-5 border border-[#E8E6E0] shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E8E6E0] pb-3">
                <h3 className="text-sm font-bold text-[#172330]">Select Product to Feature</h3>
                <button onClick={() => setIsAddProductOpen(false)} className="text-xs text-[#6B7280] hover:text-[#172330]">
                  ✕
                </button>
              </div>

              {availableProducts.length > 0 ? (
                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {availableProducts.map((p) => (
                    <div key={p.id} className="p-3 bg-[#F8F7F4] border border-[#E8E6E0] rounded-lg flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#172330] truncate">{p.name}</p>
                        <p className="text-[10px] text-[#6B7280]">{p.price_display || `₹${p.price}`}</p>
                      </div>
                      <button
                        onClick={() => handleAddProduct(p.id)}
                        className="px-3 py-1 bg-[#172330] text-white text-xs font-semibold rounded hover:bg-[#243447]"
                      >
                        Add
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6B7280] py-4 text-center">
                  All active products are already featured.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------- */}
        {/* MODAL: SELECT REVIEW TO FEATURE                                     */}
        {/* ------------------------------------------------------------------- */}
        {isAddReviewOpen && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full p-5 border border-[#E8E6E0] shadow-xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E8E6E0] pb-3">
                <h3 className="text-sm font-bold text-[#172330]">Select Customer Review to Feature</h3>
                <button onClick={() => setIsAddReviewOpen(false)} className="text-xs text-[#6B7280] hover:text-[#172330]">
                  ✕
                </button>
              </div>

              {availableReviews.length > 0 ? (
                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {availableReviews.map((r) => (
                    <div key={r.id} className="p-3 bg-[#F8F7F4] border border-[#E8E6E0] rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#172330]">{r.author_display_name || 'Customer'}</span>
                          <span className="text-amber-500 text-xs">{'★'.repeat(r.rating)}</span>
                        </div>
                        <button
                          onClick={() => handleAddReview(r.id)}
                          className="px-3 py-1 bg-[#172330] text-white text-xs font-semibold rounded hover:bg-[#243447]"
                        >
                          Feature Review
                        </button>
                      </div>
                      <p className="text-xs text-[#172330] italic line-clamp-2">"{r.body}"</p>
                      <p className="text-[10px] text-[#6B7280]">
                        Product: {r.product_id} • {new Date(r.created_at).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6B7280] py-4 text-center">
                  No un-featured customer reviews available.
                </p>
              )}
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
}
