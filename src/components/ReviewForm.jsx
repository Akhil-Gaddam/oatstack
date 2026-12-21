import { useEffect, useState } from 'react';
import { Check, CheckCircle2, Send } from 'lucide-react';
import { useReviews } from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';
import { isValidPersonName } from '../utils/validation';
import StarRating from './StarRating';

const LIKE_OPTIONS = [
  'Taste & Flavour',
  'Fresh Ingredients',
  'Good Portion',
  'Quick Service',
  'Clean Packaging',
  'Great Value',
];

const RATING_LABELS = {
  5: '5/5 · Loved it',
  4: '4/5 · Great',
  3: '3/5 · Good',
  2: '2/5 · Okay',
  1: '1/5 · Needs work',
};

export default function ReviewForm({
  primaryProductId = null,
  fixedProductId = null,
  title = 'Write a Review',
  subtitle = 'Select the items you tried — each selected item gets your rating automatically.',
  onSubmitted,
}) {
  const { addReview } = useReviews();
  const { products, identifyVisitor } = useStore();
  const initialProductId = primaryProductId || fixedProductId || null;

  const [selectedItemIds, setSelectedItemIds] = useState(() =>
    initialProductId ? [initialProductId] : []
  );
  const [rating, setRating] = useState(5);
  const [highlights, setHighlights] = useState([]);
  const [author, setAuthor] = useState('');
  const [comment, setComment] = useState('');
  const [errors, setErrors] = useState({});
  const [submittedMsg, setSubmittedMsg] = useState('');

  useEffect(() => {
    setSelectedItemIds(initialProductId ? [initialProductId] : []);
    setErrors({});
    setSubmittedMsg('');
  }, [initialProductId]);

  const toggleItemSelection = (id) => {
    setSelectedItemIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      if (next.length > 0 && errors.items) {
        setErrors((e) => ({ ...e, items: undefined }));
      }
      return next;
    });
  };

  const toggleHighlight = (tag) => {
    setHighlights((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};

    if (selectedItemIds.length === 0) {
      nextErrors.items =
        'Please select at least one menu item (or General Stall Experience).';
    }
    if (!author.trim()) {
      nextErrors.author = 'Please enter your name.';
    } else if (!isValidPersonName(author)) {
      nextErrors.author =
        'Invalid name. Please enter a valid name using letters only.';
    }
    if (comment.trim().length < 8) {
      nextErrors.comment = 'Please share a brief review (at least 8 characters).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const saved = addReview({
      productIds: selectedItemIds,
      author,
      rating,
      highlights,
      comment,
    });
    identifyVisitor?.({ name: author });

    setSelectedItemIds(initialProductId ? [initialProductId] : []);
    setHighlights([]);
    setAuthor('');
    setComment('');
    setRating(5);
    setSubmittedMsg(
      `Thanks, ${saved.author}! Your ${saved.rating}/5 review is live for ${saved.productNames.join(', ')}.`
    );
    setTimeout(() => setSubmittedMsg(''), 4500);

    if (typeof onSubmitted === 'function') {
      onSubmitted(saved);
    }
  };

  return (
    <div className="max-w-3xl bg-surface-container rounded-xl border border-outline-variant p-5 sm:p-6 shadow-sm flex flex-col gap-4">
      <div className="flex flex-col gap-0.5">
        <h3 className="font-headline text-headline-sm text-primary">{title}</h3>
        {subtitle && (
          <p className="font-body text-body-sm text-on-surface-variant text-pretty">
            {subtitle}
          </p>
        )}
      </div>

      {submittedMsg && (
        <div
          role="status"
          className="bg-primary-container text-on-primary-container rounded-lg p-3 flex items-center gap-2 font-body text-body-sm"
        >
          <CheckCircle2 className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
          <span>{submittedMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {/* Rating + Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-start">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-md text-on-surface">
              Your Rating *
            </span>
            <div className="flex items-center gap-2.5 bg-surface-container-low rounded-md border border-outline-variant px-3 py-2">
              <StarRating value={rating} onChange={setRating} size="md" />
              <span className="font-mono text-label-sm text-primary tabular-nums">
                {RATING_LABELS[rating]}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label
              htmlFor={`review-author-${initialProductId || 'general'}`}
              className="font-label text-label-md text-on-surface"
            >
              Your Name *
            </label>
            <input
              id={`review-author-${initialProductId || 'general'}`}
              type="text"
              value={author}
              onChange={(e) => {
                setAuthor(e.target.value);
                if (errors.author) setErrors((prev) => ({ ...prev, author: undefined }));
              }}
              aria-invalid={Boolean(errors.author)}
              placeholder="e.g. Rohan Verma"
              className={`rounded-md border bg-surface-container-low px-3.5 py-2 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${
                errors.author
                  ? 'border-error focus:border-error focus:ring-error/20'
                  : 'border-outline-variant focus:border-primary focus:ring-primary/20'
              }`}
            />
            {errors.author && (
              <p role="alert" className="text-label-sm text-error">
                {errors.author}
              </p>
            )}
          </div>
        </div>

        {/* Mandatory Multi-Select Menu Items & Experience */}
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface">
              Select Menu Item(s) or Experience *
            </span>
            <span className="font-label text-label-sm text-primary">
              {selectedItemIds.length === 0
                ? 'Pick 1 or more'
                : `${selectedItemIds.length} selected`}
            </span>
          </div>

          <div
            role="group"
            aria-label="Select menu items or experience"
            className="flex flex-wrap gap-2"
          >
            {products.map((item) => {
              const selected = selectedItemIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleItemSelection(item.id)}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-label text-label-sm transition-colors ${
                    selected
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-surface-container-low border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-primary border-primary text-on-primary'
                        : 'border-outline bg-surface-container'
                    }`}
                  >
                    {selected && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span>{item.name}</span>
                  <span className="font-mono text-on-surface-variant">
                    ({formatPrice(item.price)})
                  </span>
                </button>
              );
            })}

            {(() => {
              const selected = selectedItemIds.includes('general');
              return (
                <button
                  type="button"
                  onClick={() => toggleItemSelection('general')}
                  aria-pressed={selected}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border font-label text-label-sm transition-colors ${
                    selected
                      ? 'bg-primary-container border-primary text-on-primary-container'
                      : 'bg-surface-container-low border-outline-variant text-on-surface hover:border-primary'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-sm border flex items-center justify-center shrink-0 ${
                      selected
                        ? 'bg-primary border-primary text-on-primary'
                        : 'border-outline bg-surface-container'
                    }`}
                  >
                    {selected && <Check className="w-2.5 h-2.5" />}
                  </span>
                  <span>General Stall Experience</span>
                </button>
              );
            })()}
          </div>

          {errors.items && (
            <p role="alert" className="text-label-sm text-error">
              {errors.items}
            </p>
          )}
        </div>

        {/* Multi-Select What did you like */}
        <div className="flex flex-col gap-1.5">
          <span className="font-label text-label-md text-on-surface">
            What did you like?{' '}
            <span className="font-body text-body-sm text-on-surface-variant font-normal">
              (Optional — select multiple)
            </span>
          </span>
          <div className="flex flex-wrap gap-1.5">
            {LIKE_OPTIONS.map((tag) => {
              const active = highlights.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleHighlight(tag)}
                  aria-pressed={active}
                  className={`inline-flex items-center gap-1 px-3 py-1 rounded-full font-label text-label-sm transition-colors ${
                    active
                      ? 'bg-primary text-on-primary border border-primary'
                      : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                  }`}
                >
                  {active && <Check className="w-3 h-3" aria-hidden="true" />}
                  <span>{tag}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Review Comment */}
        <div className="flex flex-col gap-1">
          <label
            htmlFor={`review-comment-${initialProductId || 'general'}`}
            className="font-label text-label-md text-on-surface"
          >
            Your Review *
          </label>
          <textarea
            id={`review-comment-${initialProductId || 'general'}`}
            rows={2}
            value={comment}
            onChange={(e) => {
              setComment(e.target.value);
              if (errors.comment) setErrors((prev) => ({ ...prev, comment: undefined }));
            }}
            aria-invalid={Boolean(errors.comment)}
            placeholder="Share your thoughts on taste, freshness, and portion..."
            className={`rounded-md border bg-surface-container-low px-3.5 py-2 font-body text-body-sm text-on-surface focus:outline-none focus:ring-2 ${
              errors.comment
                ? 'border-error focus:border-error focus:ring-error/20'
                : 'border-outline-variant focus:border-primary focus:ring-primary/20'
            }`}
          />
          {errors.comment && (
            <p role="alert" className="text-label-sm text-error">
              {errors.comment}
            </p>
          )}
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-5 py-2.5 rounded-full font-body text-label-lg hover:opacity-95 active:scale-95 transition-transform self-start"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>Post Review</span>
        </button>
      </form>
    </div>
  );
}
