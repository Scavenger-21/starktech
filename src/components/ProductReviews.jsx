import React, { useState, useEffect, useCallback } from 'react';
import { Star, CheckCircle2, AlertCircle, Edit2, Trash2, LogIn, ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  getProductReviews,
  getMyReview,
  checkPurchaseEligibility,
  submitReview,
  updateReview,
  deleteReview,
  computeReviewStats,
} from '../lib/reviews';

// ---------------------------------------------------------------------------
// StarSelector — interactive 1–5 star picker
// ---------------------------------------------------------------------------
function StarSelector({ value, onChange, disabled }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= (hovered || value);
        return (
          <button
            key={star}
            type="button"
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
            className="p-0.5 transition-transform hover:scale-110 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Star
              className={`w-6 h-6 transition-colors ${
                filled ? 'text-[#B08D57] fill-[#B08D57]' : 'text-[#E6E4DF]'
              }`}
            />
          </button>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// StarDisplay — read-only star row
// ---------------------------------------------------------------------------
function StarDisplay({ rating, size = 'sm' }) {
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${cls} ${star <= rating ? 'text-[#B08D57] fill-[#B08D57]' : 'text-[#E6E4DF]'}`}
        />
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// RatingDistribution bar chart
// ---------------------------------------------------------------------------
function RatingDistribution({ distribution, total }) {
  return (
    <div className="space-y-1.5">
      {[5, 4, 3, 2, 1].map((star) => {
        const count = distribution[star] || 0;
        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <div key={star} className="flex items-center gap-2 text-xs">
            <span className="text-[#667085] w-4 text-right shrink-0">{star}</span>
            <Star className="w-3 h-3 text-[#B08D57] fill-[#B08D57] shrink-0" />
            <div className="flex-1 h-1.5 bg-[#F3F1EC] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#B08D57] rounded-full transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[#667085] w-5 shrink-0">{count}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ReviewCard — single review display
// ---------------------------------------------------------------------------
function ReviewCard({ review, isOwn, onEdit, onDelete, deleting }) {
  const date = new Date(review.created_at).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-xs text-[#1F2933]">
              {review.author_display_name || 'Customer'}
            </span>
            {review.is_verified_purchase && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EFF3EC] border border-[#C5D3BC] text-[#3A5C33] text-[10px] font-semibold">
                <CheckCircle2 className="w-2.5 h-2.5" />
                Verified Purchase
              </span>
            )}
          </div>
          <StarDisplay rating={review.rating} />
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-[#667085] whitespace-nowrap">{date}</span>
          {isOwn && (
            <>
              <button
                onClick={onEdit}
                title="Edit your review"
                className="p-1 rounded-lg text-[#667085] hover:text-[#1F2933] hover:bg-[#E6E4DF] transition-colors"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onDelete}
                disabled={deleting}
                title="Delete your review"
                className="p-1 rounded-lg text-[#667085] hover:text-red-500 hover:bg-red-50 transition-colors disabled:opacity-40"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>
      {review.body && (
        <p className="text-xs text-[#667085] leading-relaxed">{review.body}</p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// ReviewForm — write / edit review
// ---------------------------------------------------------------------------
function ReviewForm({ existingReview, onSubmit, onCancel, submitting, submitError }) {
  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [body, setBody] = useState(existingReview?.body || '');
  const isEdit = Boolean(existingReview);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (rating === 0) return;
    onSubmit({ rating, body });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF]">
      <h3 className="text-sm font-semibold text-[#1F2933]">
        {isEdit ? 'Edit Your Review' : 'Write a Review'}
      </h3>

      <div className="space-y-1">
        <label className="text-xs font-medium text-[#667085]">Your Rating</label>
        <StarSelector value={rating} onChange={setRating} disabled={submitting} />
        {rating === 0 && (
          <p className="text-[10px] text-[#B08D57]">Please select a star rating.</p>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-[#667085]">
          Review <span className="text-[10px]">(optional, max 2000 chars)</span>
        </label>
        <textarea
          rows={3}
          maxLength={2000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          disabled={submitting}
          placeholder="Share your experience with this product..."
          className="w-full bg-white border border-[#E6E4DF] rounded-xl px-3.5 py-2 text-xs text-[#1F2933] placeholder-[#A0A8B0] focus:outline-none focus:border-[#5E6F52] resize-none transition-colors disabled:opacity-60"
        />
        <p className="text-[10px] text-[#A0A8B0] text-right">{body.length}/2000</p>
      </div>

      {submitError && (
        <div className="flex items-center gap-2 px-3 py-2 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="submit"
          disabled={submitting || rating === 0}
          className="btn-pill-primary text-xs py-2.5 px-5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? (isEdit ? 'Saving…' : 'Submitting…') : (isEdit ? 'Save Changes' : 'Submit Review')}
        </button>
        {isEdit && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="btn-pill-secondary text-xs py-2.5 px-4"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

// ---------------------------------------------------------------------------
// ProductReviews — main exported component
// ---------------------------------------------------------------------------
export default function ProductReviews({ product, onOpenAuth }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();

  // Data state
  const [reviews, setReviews] = useState([]);
  const [myReview, setMyReview] = useState(null);
  const [isEligible, setIsEligible] = useState(false);
  const [stats, setStats] = useState({ average: 0, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } });

  // Loading/operation state
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [loadingEligibility, setLoadingEligibility] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [editMode, setEditMode] = useState(false);

  const productId = product?.id;

  // Load reviews (public, no auth needed)
  const loadReviews = useCallback(async () => {
    if (!productId) return;
    setLoadingReviews(true);
    const data = await getProductReviews(productId);
    setReviews(data);
    setStats(computeReviewStats(data));
    setLoadingReviews(false);
  }, [productId]);

  // Load user-specific data (own review + eligibility)
  const loadUserData = useCallback(async () => {
    if (!productId || !user) {
      setMyReview(null);
      setIsEligible(false);
      return;
    }
    setLoadingEligibility(true);
    const [mine, eligible] = await Promise.all([
      getMyReview(productId),
      checkPurchaseEligibility(productId),
    ]);
    setMyReview(mine);
    setIsEligible(eligible);
    setLoadingEligibility(false);
  }, [productId, user]);

  useEffect(() => { loadReviews(); }, [loadReviews]);
  useEffect(() => {
    if (!authLoading) loadUserData();
  }, [loadUserData, authLoading]);

  // Handlers
  const handleSubmit = async ({ rating, body }) => {
    setSubmitting(true);
    setSubmitError('');
    const { data, error } = await submitReview({ productId, rating, body });
    setSubmitting(false);
    if (error) {
      setSubmitError(error);
      return;
    }
    setMyReview(data);
    setEditMode(false);
    await loadReviews();
  };

  const handleUpdate = async ({ rating, body }) => {
    if (!myReview) return;
    setSubmitting(true);
    setSubmitError('');
    const { data, error } = await updateReview(myReview.id, { rating, body });
    setSubmitting(false);
    if (error) {
      setSubmitError(error);
      return;
    }
    setMyReview(data);
    setEditMode(false);
    await loadReviews();
  };

  const handleDelete = async () => {
    if (!myReview || !window.confirm('Delete your review? This cannot be undone.')) return;
    setDeleting(true);
    const { error } = await deleteReview(myReview.id);
    setDeleting(false);
    if (error) {
      setSubmitError(error);
      return;
    }
    setMyReview(null);
    setEditMode(false);
    await loadReviews();
  };

  // -------------------------------------------------------------------------
  // Render helpers
  // -------------------------------------------------------------------------

  // Rating summary header (right side)
  const RatingSummary = () => {
    if (stats.count === 0) return null;
    return (
      <div className="flex items-center gap-1.5 bg-[#F8F7F4] border border-[#E6E4DF] px-3 py-1.5 rounded-full text-xs font-bold text-[#1F2933]">
        <Star className="w-4 h-4 text-[#B08D57] fill-[#B08D57]" />
        <span>{stats.average} / 5</span>
      </div>
    );
  };

  // "Write a review" section
  const WriteSection = () => {
    if (authLoading || loadingEligibility) return null;

    // Not logged in
    if (!isAuthenticated) {
      return (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF]">
          <div className="w-8 h-8 rounded-full bg-white border border-[#E6E4DF] flex items-center justify-center shrink-0">
            <LogIn className="w-4 h-4 text-[#5E6F52]" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-[#1F2933]">Sign in to leave a review</p>
            <p className="text-[11px] text-[#667085]">Reviews are open to verified purchasers.</p>
          </div>
          <button
            onClick={onOpenAuth}
            className="btn-pill-secondary text-xs py-2 px-4 shrink-0"
          >
            Sign In
          </button>
        </div>
      );
    }

    // Logged in but already has a review — show it inline (edit/delete)
    if (myReview) {
      if (editMode) {
        return (
          <ReviewForm
            existingReview={myReview}
            onSubmit={handleUpdate}
            onCancel={() => { setEditMode(false); setSubmitError(''); }}
            submitting={submitting}
            submitError={submitError}
          />
        );
      }
      // Review exists and not editing — the review card handles edit/delete buttons
      return null;
    }

    // Logged in, no review yet, but not eligible
    if (!isEligible) {
      return (
        <div className="flex items-center gap-3 p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF]">
          <div className="w-8 h-8 rounded-full bg-white border border-[#E6E4DF] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-4 h-4 text-[#667085]" />
          </div>
          <div>
            <p className="text-xs font-semibold text-[#1F2933]">Reviews are for verified purchasers</p>
            <p className="text-[11px] text-[#667085]">
              Only customers with a delivered order of this product can submit a review.
            </p>
          </div>
        </div>
      );
    }

    // Eligible and no review yet — show write form
    return (
      <ReviewForm
        existingReview={null}
        onSubmit={handleSubmit}
        onCancel={null}
        submitting={submitting}
        submitError={submitError}
      />
    );
  };

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="bg-white rounded-[32px] p-6 sm:p-8 border border-[#E6E4DF] shadow-soft mb-12 space-y-6">

      {/* Section header */}
      <div className="flex items-center justify-between border-b border-[#E6E4DF] pb-4">
        <div>
          <h2 className="text-xl font-serif text-[#1F2933] flex items-center gap-2">
            <Star className="w-5 h-5 text-[#B08D57] fill-[#B08D57]" />
            <span>Customer Reviews</span>
          </h2>
          <p className="text-xs text-[#667085] mt-0.5">
            {loadingReviews
              ? 'Loading reviews…'
              : stats.count > 0
                ? `${stats.count} verified review${stats.count > 1 ? 's' : ''} for ${product?.name}`
                : 'Customer feedback and verified ratings'}
          </p>
        </div>
        <RatingSummary />
      </div>

      {/* Rating breakdown + Write CTA — side by side on wider screens */}
      {stats.count > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
          {/* Aggregate stats */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl font-serif font-bold text-[#1F2933]">{stats.average}</span>
              <div className="space-y-0.5">
                <StarDisplay rating={Math.round(stats.average)} size="md" />
                <p className="text-xs text-[#667085]">{stats.count} review{stats.count > 1 ? 's' : ''}</p>
              </div>
            </div>
            <RatingDistribution distribution={stats.distribution} total={stats.count} />
          </div>
          {/* Write-review section */}
          <WriteSection />
        </div>
      )}

      {/* Write-review section when there are no reviews yet */}
      {stats.count === 0 && !loadingReviews && (
        <WriteSection />
      )}

      {/* Review list */}
      {loadingReviews ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="p-4 rounded-2xl bg-[#F8F7F4] border border-[#E6E4DF] space-y-2 animate-pulse">
              <div className="h-3 w-32 bg-[#E6E4DF] rounded" />
              <div className="h-3 w-24 bg-[#E6E4DF] rounded" />
              <div className="h-3 w-full bg-[#E6E4DF] rounded" />
            </div>
          ))}
        </div>
      ) : reviews.length > 0 ? (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <ReviewCard
              key={rev.id}
              review={rev}
              isOwn={user && rev.user_id === user.id}
              onEdit={() => { setEditMode(true); setSubmitError(''); }}
              onDelete={handleDelete}
              deleting={deleting}
            />
          ))}
        </div>
      ) : (
        <div className="py-8 text-center space-y-2 bg-[#F8F7F4] rounded-2xl border border-[#E6E4DF]">
          <Star className="w-8 h-8 text-[#E6E4DF] mx-auto" />
          <p className="font-serif font-bold text-sm text-[#1F2933]">No reviews yet</p>
          <p className="text-xs text-[#667085]">Be the first to leave a review for this product.</p>
        </div>
      )}
    </div>
  );
}
