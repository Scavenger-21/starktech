import React, { useState, useEffect, useCallback } from 'react';
import {
  Image as ImageIcon,
  Layers,
  Star,
  MessageSquare,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import {
  getAdminProducts,
  setProductFeatured,
  updateProductsFeaturedOrder,
  getAdminReviews,
  setReviewFeatured,
  updateReviewsFeaturedOrder,
} from '../../lib/adminFeatured';
import {
  uploadLandingImage,
  getAdminHeroImages,
  createHeroImage,
  updateHeroImage,
  deleteHeroImage,
  reorderHeroImages,
  getAdminCoreServices,
  createCoreService,
  updateCoreService,
  deleteCoreService,
  reorderCoreServices,
} from '../../lib/adminLanding';

const ICON_OPTIONS = ['Sparkles', 'Cpu', 'CircuitBoard', 'Box', 'Wrench', 'Plane', 'Radio'];

export default function AdminLandingPageEditsPage() {
  const [activeTab, setActiveTab] = useState('hero'); // 'hero' | 'services' | 'products' | 'reviews'
  const [statusMessage, setStatusMessage] = useState({ text: '', isError: false });

  // Hero state
  const [heroList, setHeroList] = useState([]);
  const [heroLoading, setHeroLoading] = useState(true);
  const [heroModal, setHeroModal] = useState(null); // null | { mode: 'create'|'edit', item }
  const [heroUploading, setHeroUploading] = useState(false);

  // Core Services state
  const [servicesList, setServicesList] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [serviceModal, setServiceModal] = useState(null);
  const [serviceUploading, setServiceUploading] = useState(false);

  // Featured Products & Reviews state
  const [productsList, setProductsList] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [isAddProductOpen, setIsAddProductOpen] = useState(false);

  const [reviewsList, setReviewsList] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [isAddReviewOpen, setIsAddReviewOpen] = useState(false);

  const showStatus = useCallback((text, isError = false) => {
    setStatusMessage({ text, isError });
    setTimeout(() => setStatusMessage({ text: '', isError: false }), 4000);
  }, []);

  const loadAll = useCallback(async () => {
    setHeroLoading(true);
    setServicesLoading(true);
    setProductsLoading(true);
    setReviewsLoading(true);

    const [heroRes, svcRes, prods, revs] = await Promise.all([
      getAdminHeroImages(),
      getAdminCoreServices(),
      getAdminProducts(),
      getAdminReviews(),
    ]);

    setHeroList(heroRes.data || []);
    if (heroRes.error) showStatus(`Hero table notice: ${heroRes.error}`, true);
    setServicesList(svcRes.data || []);
    if (svcRes.error) showStatus(`Core Services notice: ${svcRes.error}`, true);

    setProductsList(prods || []);
    setReviewsList(revs || []);
    setHeroLoading(false);
    setServicesLoading(false);
    setProductsLoading(false);
    setReviewsLoading(false);
  }, [showStatus]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // ---------------------------------------------------------------------------
  // Hero Handlers
  // ---------------------------------------------------------------------------
  const handleHeroFile = async (file) => {
    if (!file || !heroModal) return;
    setHeroUploading(true);
    try {
      const url = await uploadLandingImage(file, 'hero');
      setHeroModal((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      showStatus(err.message, true);
    } finally {
      setHeroUploading(false);
    }
  };

  const handleSaveHero = async (e) => {
    e.preventDefault();
    if (!heroModal.title?.trim() || !heroModal.image_url?.trim()) {
      showStatus('Title and image URL are required.', true);
      return;
    }
    const res =
      heroModal.mode === 'create'
        ? await createHeroImage({
            ...heroModal,
            display_order: heroList.length + 1,
          })
        : await updateHeroImage(heroModal.id, heroModal);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus(heroModal.mode === 'create' ? 'Hero image added.' : 'Hero image updated.');
      setHeroModal(null);
      loadAll();
    }
  };

  const handleDeleteHero = async (item) => {
    if (!window.confirm(`Remove hero image "${item.title}"?`)) return;
    const res = await deleteHeroImage(item.id);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Hero image removed.');
      loadAll();
    }
  };

  const handleMoveHero = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= heroList.length) return;
    const reordered = [...heroList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swap, 0, moved);
    const updates = reordered.map((it, idx) => ({ id: it.id, display_order: idx + 1 }));
    setHeroList(reordered.map((it, idx) => ({ ...it, display_order: idx + 1 })));
    const res = await reorderHeroImages(updates);
    if (res.error) {
      showStatus(res.error, true);
      loadAll();
    } else showStatus('Hero display order updated.');
  };

  // ---------------------------------------------------------------------------
  // Core Services Handlers
  // ---------------------------------------------------------------------------
  const handleServiceFile = async (file) => {
    if (!file || !serviceModal) return;
    setServiceUploading(true);
    try {
      const url = await uploadLandingImage(file, 'service');
      setServiceModal((prev) => ({ ...prev, image_url: url }));
    } catch (err) {
      showStatus(err.message, true);
    } finally {
      setServiceUploading(false);
    }
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    if (!serviceModal.title?.trim() || !serviceModal.image_url?.trim()) {
      showStatus('Service title and image URL are required.', true);
      return;
    }
    const res =
      serviceModal.mode === 'create'
        ? await createCoreService({
            ...serviceModal,
            display_order: servicesList.length + 1,
          })
        : await updateCoreService(serviceModal.id, serviceModal);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus(serviceModal.mode === 'create' ? 'Core service added.' : 'Core service updated.');
      setServiceModal(null);
      loadAll();
    }
  };

  const handleDeleteService = async (svc) => {
    if (!window.confirm(`Delete Core Service "${svc.title}"? Product categories will not be affected.`)) return;
    const res = await deleteCoreService(svc.id);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Core service deleted.');
      loadAll();
    }
  };

  const handleMoveService = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= servicesList.length) return;
    const reordered = [...servicesList];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swap, 0, moved);
    const updates = reordered.map((it, idx) => ({ id: it.id, display_order: idx + 1 }));
    setServicesList(reordered.map((it, idx) => ({ ...it, display_order: idx + 1 })));
    const res = await reorderCoreServices(updates);
    if (res.error) {
      showStatus(res.error, true);
      loadAll();
    } else showStatus('Core Services order updated.');
  };

  // ---------------------------------------------------------------------------
  // Featured Products & Reviews Handlers (Reused)
  // ---------------------------------------------------------------------------
  const featuredProducts = productsList
    .filter((p) => p.featured)
    .sort((a, b) => a.featured_order - b.featured_order);
  const availableProducts = productsList.filter((p) => !p.featured && p.is_active !== false);

  const featuredReviews = reviewsList
    .filter((r) => r.is_featured)
    .sort((a, b) => a.featured_order - b.featured_order);
  const availableReviews = reviewsList.filter((r) => !r.is_featured);

  const handleAddFeaturedProduct = async (productId) => {
    const nextOrder = featuredProducts.length > 0 ? Math.max(...featuredProducts.map((p) => p.featured_order)) + 1 : 1;
    const res = await setProductFeatured(productId, true, nextOrder);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Product added to Featured section.');
      setIsAddProductOpen(false);
      loadAll();
    }
  };

  const handleRemoveFeaturedProduct = async (productId) => {
    const res = await setProductFeatured(productId, false, 0);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Product removed from Featured section.');
      loadAll();
    }
  };

  const handleMoveFeaturedProduct = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= featuredProducts.length) return;
    const reordered = [...featuredProducts];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swap, 0, moved);
    const updates = reordered.map((item, idx) => ({ id: item.id, featured_order: idx + 1 }));
    const res = await updateProductsFeaturedOrder(updates);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Featured products order updated.');
      loadAll();
    }
  };

  const handleAddFeaturedReview = async (reviewId) => {
    const nextOrder = featuredReviews.length > 0 ? Math.max(...featuredReviews.map((r) => r.featured_order)) + 1 : 1;
    const res = await setReviewFeatured(reviewId, true, nextOrder);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Review added to Featured section.');
      setIsAddReviewOpen(false);
      loadAll();
    }
  };

  const handleRemoveFeaturedReview = async (reviewId) => {
    const res = await setReviewFeatured(reviewId, false, 0);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Review removed from Featured section (original review preserved).');
      loadAll();
    }
  };

  const handleMoveFeaturedReview = async (index, dir) => {
    const swap = index + dir;
    if (swap < 0 || swap >= featuredReviews.length) return;
    const reordered = [...featuredReviews];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(swap, 0, moved);
    const updates = reordered.map((item, idx) => ({ id: item.id, featured_order: idx + 1 }));
    const res = await updateReviewsFeaturedOrder(updates);
    if (res.error) showStatus(res.error, true);
    else {
      showStatus('Featured reviews order updated.');
      loadAll();
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6 max-w-6xl">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl font-bold text-[#1F2933]">Landing Page Edits</h1>
            <p className="text-xs text-[#667085] mt-1">
              Manage Storefront Hero images, independent Core Services, Featured Products, and Featured Reviews.
            </p>
          </div>
          {statusMessage.text && (
            <div
              className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                statusMessage.isError
                  ? 'bg-red-50 text-red-700 border border-red-200'
                  : 'bg-[#F4F6F3] text-[#5E6F52] border border-[#C8D3C3]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}
        </div>

        {/* 4-Area Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E6E4DF] pb-3">
          {[
            { id: 'hero', label: `Hero Section (${heroList.length})`, icon: ImageIcon },
            { id: 'services', label: `Core Services (${servicesList.length})`, icon: Layers },
            { id: 'products', label: `Featured Products (${featuredProducts.length})`, icon: Star },
            { id: 'reviews', label: `Featured Reviews (${featuredReviews.length})`, icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#1F2933] text-white shadow-xs'
                    : 'bg-white text-[#667085] border border-[#E6E4DF] hover:text-[#1F2933]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: HERO SECTION */}
        {activeTab === 'hero' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#667085]">
                First 6 active images populate the Storefront Hero collage in order.
              </p>
              <button
                type="button"
                onClick={() =>
                  setHeroModal({ mode: 'create', title: '', alt_text: '', image_url: '', is_active: true })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5E6F52] text-white text-xs font-semibold hover:bg-[#49573f] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Hero Image</span>
              </button>
            </div>

            {heroLoading ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">Loading hero images...</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {heroList.map((item, idx) => (
                  <div key={item.id} className="admin-card p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="h-40 rounded-xl overflow-hidden bg-[#F3F1EC] border border-[#E6E4DF] mb-3">
                        <img src={item.image_url} alt={item.alt_text || item.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-[#1F2933] truncate">{item.title}</h3>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            item.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {item.is_active ? `#${idx + 1} Active` : 'Hidden'}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#E6E4DF]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleMoveHero(idx, -1)}
                          disabled={idx === 0}
                          className="p-1.5 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveHero(idx, 1)}
                          disabled={idx === heroList.length - 1}
                          className="p-1.5 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setHeroModal({ mode: 'edit', ...item })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6E4DF] text-xs font-medium hover:bg-[#F8F7F4] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHero(item)}
                          className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CORE SERVICES */}
        {activeTab === 'services' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <p className="text-xs text-[#667085]">
                Independent of product categories. Editing categories does not affect Core Services.
              </p>
              <button
                type="button"
                onClick={() =>
                  setServiceModal({
                    mode: 'create',
                    title: '',
                    description: '',
                    image_url: '',
                    icon: 'Sparkles',
                    is_active: true,
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5E6F52] text-white text-xs font-semibold hover:bg-[#49573f] cursor-pointer self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Core Service</span>
              </button>
            </div>

            {servicesLoading ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">Loading core services...</div>
            ) : (
              <div className="space-y-3">
                {servicesList.map((svc, idx) => (
                  <div
                    key={svc.id}
                    className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={svc.image_url}
                        alt={svc.title}
                        className="w-16 h-16 rounded-xl object-cover border border-[#E6E4DF] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F4F6F3] text-[#5E6F52]">
                            #{idx + 1} · {svc.icon}
                          </span>
                          <h3 className="text-sm font-semibold text-[#1F2933] truncate">{svc.title}</h3>
                          {!svc.is_active && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                              Inactive
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#667085] line-clamp-2 mt-1">{svc.description}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveService(idx, -1)}
                        disabled={idx === 0}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                        aria-label="Move up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveService(idx, 1)}
                        disabled={idx === servicesList.length - 1}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                        aria-label="Move down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setServiceModal({ mode: 'edit', ...svc })}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#E6E4DF] text-xs font-medium hover:bg-[#F8F7F4] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(svc)}
                        className="p-2 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                        aria-label="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: FEATURED PRODUCTS */}
        {activeTab === 'products' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#667085]">Select existing catalog products to showcase on the landing page.</p>
              <button
                type="button"
                onClick={() => setIsAddProductOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5E6F52] text-white text-xs font-semibold hover:bg-[#49573f] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Featured Product</span>
              </button>
            </div>

            {productsLoading ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">Loading products...</div>
            ) : featuredProducts.length === 0 ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">No featured products selected.</div>
            ) : (
              <div className="space-y-3">
                {featuredProducts.map((prod, idx) => (
                  <div key={prod.id} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={prod.image} alt={prod.name} className="w-12 h-12 rounded-xl object-cover border border-[#E6E4DF] shrink-0" />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-semibold text-[#1F2933] truncate">{prod.name}</h3>
                          {prod.is_active === false && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                              Inactive in Catalog
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#667085]">{prod.price_display || `₹${prod.price}`}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMoveFeaturedProduct(idx, -1)}
                        disabled={idx === 0}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveFeaturedProduct(idx, 1)}
                        disabled={idx === featuredProducts.length - 1}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeaturedProduct(prod.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: FEATURED REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[#667085]">
                Select genuine verified customer reviews to showcase on the landing page. Removing from featured preserves the original review.
              </p>
              <button
                type="button"
                onClick={() => setIsAddReviewOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#5E6F52] text-white text-xs font-semibold hover:bg-[#49573f] cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Featured Review</span>
              </button>
            </div>

            {reviewsLoading ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">Loading reviews...</div>
            ) : featuredReviews.length === 0 ? (
              <div className="admin-card p-8 text-center text-xs text-[#667085]">No featured reviews selected.</div>
            ) : (
              <div className="space-y-3">
                {featuredReviews.map((rev, idx) => (
                  <div key={rev.id} className="admin-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#1F2933]">
                        <span>{rev.author_display_name || 'Verified Customer'}</span>
                        <span className="text-amber-500">{'★'.repeat(rev.rating || 5)}</span>
                        <span className="text-[#667085] font-normal">({rev.products?.name || rev.product_id})</span>
                      </div>
                      <p className="text-xs text-[#667085] mt-1 line-clamp-2">{rev.body}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleMoveFeaturedReview(idx, -1)}
                        disabled={idx === 0}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveFeaturedReview(idx, 1)}
                        disabled={idx === featuredReviews.length - 1}
                        className="p-2 rounded-lg border border-[#E6E4DF] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFeaturedReview(rev.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Unfeature</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* HERO MODAL */}
      {heroModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveHero} className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E6E4DF] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#1F2933]">
                {heroModal.mode === 'create' ? 'Add Hero Image' : 'Edit Hero Image'}
              </h2>
              <button type="button" onClick={() => setHeroModal(null)} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {heroModal.image_url && (
              <div className="h-44 rounded-2xl overflow-hidden border border-[#E6E4DF] bg-[#F3F1EC]">
                <img src={heroModal.image_url} alt={heroModal.alt_text || 'Preview'} className="w-full h-full object-cover" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Title</label>
              <input
                type="text"
                required
                value={heroModal.title || ''}
                onChange={(e) => setHeroModal({ ...heroModal, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Alt Text</label>
              <input
                type="text"
                value={heroModal.alt_text || ''}
                onChange={(e) => setHeroModal({ ...heroModal, alt_text: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Image URL or Upload (PNG/JPG/WEBP ≤ 5MB)</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={heroModal.image_url || ''}
                  onChange={(e) => setHeroModal({ ...heroModal, image_url: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#F8F7F4] text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{heroUploading ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={heroUploading}
                    onChange={(e) => handleHeroFile(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#1F2933]">
              <input
                type="checkbox"
                checked={heroModal.is_active !== false}
                onChange={(e) => setHeroModal({ ...heroModal, is_active: e.target.checked })}
              />
              <span>Active on Storefront Hero</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setHeroModal(null)} className="px-4 py-2 rounded-full border border-[#E6E4DF] text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={heroUploading} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1F2933] text-white text-xs font-semibold cursor-pointer">
                <Check className="w-3.5 h-3.5" />
                <span>Save Hero Image</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CORE SERVICE MODAL */}
      {serviceModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <form onSubmit={handleSaveService} className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E6E4DF] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#1F2933]">
                {serviceModal.mode === 'create' ? 'Add Core Service' : 'Edit Core Service'}
              </h2>
              <button type="button" onClick={() => setServiceModal(null)} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {serviceModal.image_url && (
              <div className="h-36 rounded-2xl overflow-hidden border border-[#E6E4DF] bg-[#F3F1EC]">
                <img src={serviceModal.image_url} alt={serviceModal.title || 'Preview'} className="w-full h-full object-cover" />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Service Title</label>
              <input
                type="text"
                required
                value={serviceModal.title || ''}
                onChange={(e) => setServiceModal({ ...serviceModal, title: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Description</label>
              <textarea
                rows={3}
                value={serviceModal.description || ''}
                onChange={(e) => setServiceModal({ ...serviceModal, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#1F2933] mb-1">Icon</label>
                <select
                  value={serviceModal.icon || 'Sparkles'}
                  onChange={(e) => setServiceModal({ ...serviceModal, icon: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs bg-white"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs text-[#1F2933]">
                  <input
                    type="checkbox"
                    checked={serviceModal.is_active !== false}
                    onChange={(e) => setServiceModal({ ...serviceModal, is_active: e.target.checked })}
                  />
                  <span>Active on Landing Page</span>
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1F2933] mb-1">Image URL or Upload (PNG/JPG/WEBP ≤ 5MB)</label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  value={serviceModal.image_url || ''}
                  onChange={(e) => setServiceModal({ ...serviceModal, image_url: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-[#E6E4DF] text-xs"
                />
                <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6E4DF] bg-[#F8F7F4] text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>{serviceUploading ? 'Uploading...' : 'Upload'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    disabled={serviceUploading}
                    onChange={(e) => handleServiceFile(e.target.files?.[0])}
                  />
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setServiceModal(null)} className="px-4 py-2 rounded-full border border-[#E6E4DF] text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={serviceUploading} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#1F2933] text-white text-xs font-semibold cursor-pointer">
                <Check className="w-3.5 h-3.5" />
                <span>Save Service</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ADD FEATURED PRODUCT PICKER */}
      {isAddProductOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E6E4DF] shadow-2xl space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#1F2933]">Select Product to Feature</h2>
              <button type="button" onClick={() => setIsAddProductOpen(false)} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 flex-1">
              {availableProducts.length === 0 ? (
                <p className="text-xs text-[#667085] py-6 text-center">All active products are already featured.</p>
              ) : (
                availableProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAddFeaturedProduct(p.id)}
                    className="w-full flex items-center justify-between p-3 rounded-2xl border border-[#E6E4DF] hover:border-[#5E6F52] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={p.image} alt={p.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                      <span className="text-xs font-semibold text-[#1F2933] truncate">{p.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-[#5E6F52] shrink-0">+ Feature</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ADD FEATURED REVIEW PICKER */}
      {isAddReviewOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 border border-[#E6E4DF] shadow-2xl space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold text-[#1F2933]">Select Genuine Review to Feature</h2>
              <button type="button" onClick={() => setIsAddReviewOpen(false)} className="p-1 text-[#667085] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 flex-1">
              {availableReviews.length === 0 ? (
                <p className="text-xs text-[#667085] py-6 text-center">No additional reviews available.</p>
              ) : (
                availableReviews.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleAddFeaturedReview(r.id)}
                    className="w-full p-3 rounded-2xl border border-[#E6E4DF] hover:border-[#5E6F52] text-left cursor-pointer space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#1F2933]">
                      <span>{r.author_display_name || 'Verified Customer'} · {'★'.repeat(r.rating || 5)}</span>
                      <span className="text-[#5E6F52]">+ Feature</span>
                    </div>
                    <p className="text-xs text-[#667085] line-clamp-2">{r.body}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
