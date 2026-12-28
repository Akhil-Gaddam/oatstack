import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { PRODUCTS, TESTIMONIALS } from '../data/products';
import { db } from '../lib/firebase';
import { useStore } from './StoreContext';

const REVIEWS_STORAGE_KEY = 'oat_stack_reviews_v1';
const FEEDBACK_STORAGE_KEY = 'oat_stack_feedback_v1';

export function getReviewProductIds(review) {
  if (!review) return [];
  if (Array.isArray(review.productIds) && review.productIds.length > 0) {
    return review.productIds;
  }
  if (review.productId) return [review.productId];
  return ['general'];
}

export function getReviewProductNames(review, catalog = PRODUCTS) {
  const ids = getReviewProductIds(review);
  return ids.map((id) => {
    if (id === 'general') return 'General Stall Experience';
    const found = catalog.find((p) => p.id === id);
    return found ? found.name : review?.productName || 'OAT STACK Item';
  });
}

export function getReviewHighlights(review) {
  if (!review) return [];
  if (Array.isArray(review.highlights)) return review.highlights.filter(Boolean);
  if (review.category) return [review.category];
  return [];
}

const SEEDED_REVIEWS = [
  {
    id: 'seed-maya',
    productIds: ['sunrise-nutty-overnight-oats'],
    productNames: ['Sunrise Nutty Overnight Oats'],
    productId: 'sunrise-nutty-overnight-oats',
    productName: 'Sunrise Nutty Overnight Oats',
    author: TESTIMONIALS[0].author,
    role: TESTIMONIALS[0].role,
    rating: 5,
    highlights: ['Taste & Flavour', 'Fresh Ingredients'],
    comment: TESTIMONIALS[0].quote,
    createdAt: '2026-12-01T07:30:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-jordan',
    productIds: ['power-protein-oats-bowl'],
    productNames: ['Power Protein Oats Bowl'],
    productId: 'power-protein-oats-bowl',
    productName: 'Power Protein Oats Bowl',
    author: TESTIMONIALS[1].author,
    role: TESTIMONIALS[1].role,
    rating: 5,
    highlights: ['Quick Service', 'Good Portion'],
    comment: TESTIMONIALS[1].quote,
    createdAt: '2026-12-02T08:15:00.000Z',
    isSeeded: true,
  },
  {
    id: 'seed-elena',
    productIds: ['tropical-delight-chia-bowl'],
    productNames: ['Chia Bowl with Fresh Fruits'],
    productId: 'tropical-delight-chia-bowl',
    productName: 'Chia Bowl with Fresh Fruits',
    author: TESTIMONIALS[2].author,
    role: TESTIMONIALS[2].role,
    rating: 5,
    highlights: ['Fresh Ingredients', 'Taste & Flavour'],
    comment: TESTIMONIALS[2].quote,
    createdAt: '2026-12-03T09:00:00.000Z',
    isSeeded: true,
  },
];

function loadReviews() {
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return SEEDED_REVIEWS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEEDED_REVIEWS;
    return parsed.filter(
      (r) =>
        r &&
        typeof r.id === 'string' &&
        typeof r.author === 'string' &&
        typeof r.comment === 'string' &&
        Number.isFinite(Number(r.rating))
    );
  } catch {
    return SEEDED_REVIEWS;
  }
}

function loadFeedbackList() {
  try {
    const raw = window.localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (f) =>
        f &&
        typeof f.id === 'string' &&
        typeof f.name === 'string' &&
        typeof f.message === 'string'
    );
  } catch {
    return [];
  }
}

const ReviewContext = createContext(null);

export function ReviewProvider({ children }) {
  const {
    products,
    hiddenReviewIds,
    hideReviewId,
    clearHiddenReviews,
    pushDeletedBackup,
  } = useStore();
  const [rawReviews, setRawReviews] = useState(loadReviews);
  const [feedbackList, setFeedbackList] = useState(loadFeedbackList);

  const hiddenSet = useMemo(() => new Set(hiddenReviewIds || []), [hiddenReviewIds]);

  const reviews = useMemo(
    () => rawReviews.filter((r) => !hiddenSet.has(r.id)),
    [rawReviews, hiddenSet]
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(rawReviews));
    } catch {
      // Ignore storage write failures gracefully
    }
  }, [rawReviews]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(feedbackList));
    } catch {
      // Ignore storage write failures gracefully
    }
  }, [feedbackList]);

  // Live Firestore sync for public reviews across all devices (even when empty!)
  useEffect(() => {
    const q = query(collection(db, 'reviews'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const remote = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        const remoteIds = new Set(remote.map((r) => r.id));
        const merged = [
          ...remote,
          ...SEEDED_REVIEWS.filter((seed) => !remoteIds.has(seed.id)),
        ];
        setRawReviews(merged);
      },
      () => {
        // Keep local cache gracefully if offline
      }
    );
    return () => unsubscribe();
  }, []);

  // Live Firestore sync for private stall-owner feedback
  useEffect(() => {
    const q = query(collection(db, 'feedback'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        setFeedbackList(list);
      },
      () => {
        // Keep local cache gracefully
      }
    );
    return () => unsubscribe();
  }, []);

  const addReview = useCallback(
    ({ productIds = [], productId, author = '', rating, highlights = [], comment }) => {
      const rawIds =
        Array.isArray(productIds) && productIds.length > 0
          ? productIds
          : productId
          ? [productId]
          : [];

      const validIds = Array.from(
        new Set(
          rawIds.filter(
            (id) => id === 'general' || products.some((p) => p.id === id)
          )
        )
      );

      const finalIds = validIds.length > 0 ? validIds : ['general'];
      const finalNames = finalIds.map((id) => {
        if (id === 'general') return 'General Stall Experience';
        const match = products.find((p) => p.id === id);
        return match ? match.name : 'OAT STACK Item';
      });

      const normalizedHighlights = Array.isArray(highlights)
        ? Array.from(new Set(highlights.filter(Boolean)))
        : [];

      const newEntry = {
        id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productIds: finalIds,
        productNames: finalNames,
        productId: finalIds[0],
        productName: finalNames.join(', '),
        author: String(author || 'Customer').trim(),
        role: 'Verified Customer',
        rating: Math.min(5, Math.max(1, Number(rating) || 5)),
        highlights: normalizedHighlights,
        comment: String(comment || '').trim(),
        createdAt: new Date().toISOString(),
        isSeeded: false,
      };

      setRawReviews((prev) => [newEntry, ...prev]);
      setDoc(doc(db, 'reviews', newEntry.id), newEntry).catch(() => {});
      return newEntry;
    },
    [products]
  );

  const deleteReview = useCallback(
    (reviewId) => {
      setRawReviews((prev) => {
        const target = prev.find((r) => r.id === reviewId);
        if (target && typeof pushDeletedBackup === 'function') {
          pushDeletedBackup({
            type: 'review',
            label: `Deleted review by "${target.author || 'Customer'}" (${target.rating || 5}★)`,
            data: { review: target },
          });
        }
        return prev.filter((r) => r.id !== reviewId);
      });
      hideReviewId(reviewId);
      deleteDoc(doc(db, 'reviews', reviewId)).catch(() => {});
    },
    [hideReviewId, pushDeletedBackup]
  );

  const resetReviews = useCallback(() => {
    if (
      Array.isArray(hiddenReviewIds) &&
      hiddenReviewIds.length > 0 &&
      typeof pushDeletedBackup === 'function'
    ) {
      pushDeletedBackup({
        type: 'reviews_reset',
        label: `Reset Reviews (${hiddenReviewIds.length} hidden restored)`,
        data: { hiddenReviewIds },
      });
    }
    clearHiddenReviews();
    setRawReviews(SEEDED_REVIEWS);
  }, [clearHiddenReviews, hiddenReviewIds, pushDeletedBackup]);

  const addFeedback = useCallback(({ name, contact = '', topic = 'Suggestion', message }) => {
    const entry = {
      id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(name || '').trim(),
      contact: String(contact || '').trim(),
      topic: String(topic || 'Suggestion').trim(),
      message: String(message || '').trim(),
      read: false,
      createdAt: new Date().toISOString(),
    };
    setFeedbackList((prev) => [entry, ...prev]);
    setDoc(doc(db, 'feedback', entry.id), entry).catch(() => {});
    return entry;
  }, []);

  const markFeedbackRead = useCallback((feedbackId) => {
    setFeedbackList((prev) =>
      prev.map((item) => (item.id === feedbackId ? { ...item, read: true } : item))
    );
    updateDoc(doc(db, 'feedback', feedbackId), { read: true }).catch(() => {});
  }, []);

  const deleteFeedback = useCallback(
    (feedbackId) => {
      setFeedbackList((prev) => {
        const target = prev.find((item) => item.id === feedbackId);
        if (target && typeof pushDeletedBackup === 'function') {
          pushDeletedBackup({
            type: 'feedback',
            label: `Deleted feedback from "${target.name || 'Customer'}"`,
            data: { feedback: target },
          });
        }
        return prev.filter((item) => item.id !== feedbackId);
      });
      deleteDoc(doc(db, 'feedback', feedbackId)).catch(() => {});
    },
    [pushDeletedBackup]
  );

  const unreadFeedbackCount = useMemo(
    () => feedbackList.filter((item) => !item.read).length,
    [feedbackList]
  );

  const getProductReviews = useCallback(
    (productId) => reviews.filter((r) => getReviewProductIds(r).includes(productId)),
    [reviews]
  );

  const getProductStats = useCallback(
    (productId) => {
      const list = reviews.filter((r) => getReviewProductIds(r).includes(productId));
      if (list.length === 0) return { average: 0, count: 0 };
      const sum = list.reduce((acc, r) => acc + r.rating, 0);
      return {
        average: Number((sum / list.length).toFixed(1)),
        count: list.length,
      };
    },
    [reviews]
  );

  const overallStats = useMemo(() => {
    if (reviews.length === 0) return { average: 0, count: 0 };
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return {
      average: Number((sum / reviews.length).toFixed(1)),
      count: reviews.length,
    };
  }, [reviews]);

  const value = useMemo(
    () => ({
      reviews,
      overallStats,
      addReview,
      deleteReview,
      resetReviews,
      getProductReviews,
      getProductStats,
      feedbackList,
      unreadFeedbackCount,
      addFeedback,
      markFeedbackRead,
      deleteFeedback,
    }),
    [
      reviews,
      overallStats,
      addReview,
      deleteReview,
      resetReviews,
      getProductReviews,
      getProductStats,
      feedbackList,
      unreadFeedbackCount,
      addFeedback,
      markFeedbackRead,
      deleteFeedback,
    ]
  );

  return <ReviewContext.Provider value={value}>{children}</ReviewContext.Provider>;
}

export function useReviews() {
  const ctx = useContext(ReviewContext);
  if (!ctx) {
    throw new Error('useReviews must be used within a ReviewProvider');
  }
  return ctx;
}
