import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Flame, Leaf, Minus, Plus, ShoppingBag, Wheat, Zap } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import ReviewForm from '../components/ReviewForm';
import StarRating from '../components/StarRating';
import { useCart } from '../context/CartContext';
import {
  getReviewHighlights,
  getReviewProductIds,
  useReviews,
} from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';

export default function ProductDetails() {
  const { id } = useParams();
  const { addItem } = useCart();
  const { getProductReviews, getProductStats } = useReviews();
  const {
    isProductSoldOut,
    isOrderingActive,
    formattedHoursRange,
    closedReason,
    products,
  } = useStore();

  const product = useMemo(
    () => products.find((item) => item.id === id) || null,
    [id, products]
  );

  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  if (!product) {
    return (
      <section className="max-w-7xl mx-auto px-page-margin py-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant p-8 sm:p-12 text-center flex flex-col items-center gap-gutter-md">
          <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary">
            Item Not Found
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            We couldn&apos;t find the menu item you&apos;re looking for. Explore our full menu to pick your fresh fuel.
          </p>
          <Link
            to="/menu"
            className="inline-flex items-center justify-center bg-accent text-on-accent px-7 py-3.5 rounded-full font-label text-label-lg hover:opacity-95"
          >
            Back to Full Menu
          </Link>
        </div>
      </section>
    );
  }

  const soldOut = isProductSoldOut(product.id);
  const productReviews = getProductReviews(product.id);
  const ratingStats = getProductStats(product.id);
  const hasStrikePrice = Number(product.displayPrice) > Number(product.price);
  const totalPrice = product.price * quantity;

  const relatedProducts = products.filter((p) => p.id !== product.id).slice(0, 3);

  const handleAddToCart = () => {
    if (soldOut) return;
    addItem(
      {
        cartItemId: `${product.id}::standard`,
        productId: product.id,
        name: product.name,
        subtitle: '',
        unitPrice: product.price,
        image: product.image,
      },
      quantity
    );
  };

  const nutritionRows = [
    {
      label: 'Calories',
      value: product.nutrition?.calories ?? 'TBD',
      icon: Flame,
      iconColor: 'text-accent',
    },
    {
      label: 'Protein',
      value: product.nutrition?.protein ?? 'TBD',
      icon: Zap,
      iconColor: 'text-primary',
    },
    {
      label: 'Carbs',
      value: product.nutrition?.carbs ?? 'TBD',
      icon: Wheat,
      iconColor: 'text-on-surface-variant',
    },
    {
      label: 'Fibre',
      value: product.nutrition?.fibre ?? 'TBD',
      icon: Leaf,
      iconColor: 'text-success',
    },
  ];

  return (
    <div>
      {/* Breadcrumb & Quick Back/Forward Bar */}
      <div className="max-w-7xl mx-auto px-page-margin pt-gutter-lg pb-gutter-sm flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-body-sm text-on-surface-variant"
        >
          <Link to="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span aria-hidden="true">/</span>
          <Link to="/menu" className="hover:text-primary transition-colors">
            Menu
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-primary font-label text-label-md">{product.name}</span>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 text-primary font-label text-label-sm hover:text-accent"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Menu</span>
          </Link>
          {isOrderingActive && (
            <>
              <span className="text-outline-variant" aria-hidden="true">·</span>
              <Link
                to="/cart"
                className="inline-flex items-center gap-1.5 text-primary font-label text-label-sm hover:text-accent"
              >
                <span>View Cart</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Main Product Split Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-gutter-lg lg:py-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-xl">
          {/* Left Section: Dedicated Product Photograph */}
          <div className="lg:col-span-6 flex flex-col gap-gutter-md">
            <div className="relative rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-square">
              <img
                src={product.image}
                alt={product.name}
                className={`w-full h-full object-cover ${
                  soldOut ? 'opacity-65 grayscale-[30%]' : ''
                }`}
              />
              {soldOut && (
                <div className="absolute top-4 right-4">
                  <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-error text-on-error font-label text-label-md shadow-sm">
                    Completed · Sold Out Today
                  </span>
                </div>
              )}
              {product.veg && (
                <div className="absolute top-4 left-4">
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container border border-outline-variant shadow-sm">
                    <span
                      className="inline-flex items-center justify-center w-4 h-4 border border-success rounded-sm shrink-0"
                      aria-hidden="true"
                    >
                      <span className="w-2 h-2 rounded-full bg-success" />
                    </span>
                    <span className="font-label text-label-md text-primary">
                      100% Vegetarian
                    </span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right Section: Product Details & Order Action */}
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
                {product.badgeLabel || product.category}
              </span>

              <h1 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
                {product.name}
              </h1>

              <a
                href="#product-reviews"
                className="inline-flex items-center gap-2 self-start hover:opacity-85 transition-opacity"
              >
                <StarRating value={ratingStats.count > 0 ? ratingStats.average : 5} size="sm" />
                <span className="font-label text-label-md text-on-surface-variant">
                  {ratingStats.count > 0
                    ? `${ratingStats.average} · ${ratingStats.count} ${
                        ratingStats.count === 1 ? 'Review' : 'Reviews'
                      }`
                    : 'Be the first to review'}
                </span>
              </a>

              <div className="flex items-baseline gap-gutter-md">
                <span className="font-mono text-headline-md text-primary font-bold tabular-nums">
                  {formatPrice(product.price)}
                </span>
                {hasStrikePrice && (
                  <del className="font-mono text-title-md text-outline line-through tabular-nums">
                    {formatPrice(product.displayPrice)}
                  </del>
                )}
                <span className="font-body text-body-sm text-on-surface-variant">
                  Freshly prepared · Incl. of taxes
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
                {product.description}
              </p>
            </div>

            {/* Ingredients (Names Only — No Weights or Preparation Measurements) */}
            {product.ingredients?.length > 0 && (
              <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
                <h2 className="font-title text-title-md text-primary">Ingredients</h2>
                <div className="flex flex-wrap gap-gutter-xs">
                  {product.ingredients.map((ingredient) => (
                    <span
                      key={ingredient}
                      className="px-3 py-1 rounded-full bg-surface-container border border-outline-variant font-label text-label-md text-on-surface"
                    >
                      {ingredient}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Nutritional Information Card */}
            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-md">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-primary">
                    Nutritional Information
                  </h2>
                  {product.nutrition?.statusLabel && (
                    <span
                      className={`font-label text-label-md px-3 py-1 rounded-full ${
                        product.nutrition.isPlaceholder
                          ? 'text-on-accent-container bg-accent-container'
                          : 'text-on-primary-container bg-primary-container'
                      }`}
                    >
                      {product.nutrition.statusLabel}
                    </span>
                  )}
                </div>
                <p className="font-body text-body-sm text-on-surface-variant">
                  {product.nutrition?.note}
                </p>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                {nutritionRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div
                      key={row.label}
                      className="bg-surface-container-low rounded-md p-3.5 border border-outline-variant flex flex-col gap-1"
                    >
                      <dt className="flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant">
                        <Icon className={`w-4 h-4 shrink-0 ${row.iconColor}`} aria-hidden="true" />
                        <span>{row.label}</span>
                      </dt>
                      <dd className="font-headline font-bold text-title-lg text-primary tabular-nums">
                        {row.value}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            {/* Freshness & Packaging */}
            <div className="bg-surface-container-low rounded-lg p-5 border border-outline-variant flex flex-col gap-1.5">
              <h2 className="font-title text-title-md text-primary">
                Freshness &amp; Packaging
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                {product.prepNote}
              </p>
            </div>

            {/* Quantity Selector + Add to Cart (or Timings / Offline Box) */}
            {isOrderingActive ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md pt-gutter-sm">
                <div className="inline-flex items-center justify-between bg-surface-container border border-outline-variant rounded-full px-3 py-2 sm:w-36">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={soldOut || quantity <= 1}
                    aria-label="Decrease quantity"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-primary hover:bg-primary-container disabled:opacity-40 transition-colors"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span className="font-mono text-title-md text-primary tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    disabled={soldOut}
                    aria-label="Increase quantity"
                    className="w-8 h-8 rounded-full inline-flex items-center justify-center text-primary hover:bg-primary-container disabled:opacity-40 transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={soldOut}
                  className={`flex-1 inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change ${
                    soldOut
                      ? 'bg-surface-container-high text-on-surface-variant border border-outline-variant cursor-not-allowed'
                      : 'bg-accent text-on-accent hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent'
                  }`}
                >
                  <ShoppingBag className="w-5 h-5" aria-hidden="true" />
                  <span className="text-label-lg">
                    {soldOut
                      ? 'Completed · Sold Out Today'
                      : `Add to Cart · ${formatPrice(totalPrice)}`}
                  </span>
                </button>
              </div>
            ) : (
              <div className="bg-primary-container/50 rounded-xl border border-primary/25 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-title text-title-md text-primary">
                    {closedReason === 'manual'
                      ? 'Stall Currently Closed'
                      : closedReason === 'outside_hours'
                        ? 'Closed Outside Stall Hours'
                        : 'Available Fresh at Our Stall (Offline Only)'}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    Stall Timings: <strong>{formattedHoursRange}</strong> ·{' '}
                    {closedReason === 'manual' || closedReason === 'outside_hours'
                      ? 'Online ordering & stall are closed right now.'
                      : 'Online ordering is paused — visit our stall to enjoy fresh!'}
                  </span>
                </div>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-1.5 bg-primary text-on-primary px-5 py-2.5 rounded-full font-label text-label-md hover:opacity-95"
                >
                  <span>Stall Location</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Customer Reviews & Feedback Section (Existing Reviews First, Big Write a Review Below) */}
      <section
        id="product-reviews"
        className="bg-surface-container-low border-t border-outline-variant py-section-sm lg:py-section-lg"
      >
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-primary">
                Customer Reviews for {product.name}
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                {ratingStats.count > 0
                  ? `${ratingStats.average} out of 5 stars based on ${ratingStats.count} ${
                      ratingStats.count === 1 ? 'review' : 'reviews'
                    }`
                  : 'No reviews yet for this item. Be the first to rate it below!'}
              </p>
            </div>
            {ratingStats.count > 0 && (
              <div className="inline-flex items-center gap-2 bg-surface-container border border-outline-variant px-4 py-2 rounded-full">
                <StarRating value={ratingStats.average} size="sm" />
                <span className="font-mono text-label-md text-primary tabular-nums">
                  {ratingStats.average}
                </span>
              </div>
            )}
          </div>

          {productReviews.length === 0 ? (
            <div className="bg-surface-container rounded-xl border border-outline-variant p-6 text-on-surface-variant font-body text-body-md">
              Customers haven&apos;t left a review for <strong>{product.name}</strong> yet. Use the Write a Review form below to leave the first rating!
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              {productReviews.map((rev) => {
                const reviewHighlights = getReviewHighlights(rev);
                const otherItemsCount = getReviewProductIds(rev).filter(
                  (pid) => pid !== product.id
                ).length;
                return (
                  <article
                    key={rev.id}
                    className="bg-surface-container rounded-xl border border-outline-variant p-5 shadow-sm flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <StarRating value={rev.rating} size="sm" />
                          <span className="font-mono text-label-sm text-primary tabular-nums">
                            {rev.rating}/5
                          </span>
                        </div>
                        {otherItemsCount > 0 && (
                          <span className="font-label text-label-sm text-on-surface-variant bg-surface-container-low border border-outline-variant px-2.5 py-0.5 rounded-full">
                            +{otherItemsCount} more item{otherItemsCount > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>

                      {reviewHighlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {reviewHighlights.map((tag) => (
                            <span
                              key={tag}
                              className="font-label text-label-sm text-on-primary-container bg-primary-container px-2.5 py-0.5 rounded-full"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <p className="font-body text-body-md text-on-surface text-pretty">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                      <span className="font-title text-title-md text-primary">
                        {rev.author}
                      </span>
                      <span className="font-body text-label-sm text-on-surface-variant">
                        {rev.role}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Always-Visible Compact Write a Review Form Below Existing Reviews */}
          <div className="pt-gutter-xs flex flex-col gap-3">
            <ReviewForm
              primaryProductId={product.id}
              title={`Write a Review for ${product.name}`}
              subtitle="Pre-selected for this item — you can also check other menu items from your order."
            />
          </div>
        </div>
      </section>

      {/* Related Products Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg border-t border-outline-variant">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              More From Our Menu
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Freshly prepared bowls and healthy bites you might enjoy.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-accent transition-colors"
          >
            <span>Back to Full Menu</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          {relatedProducts.map((related) => (
            <ProductCard key={related.id} product={related} compactAction />
          ))}
        </div>
      </section>
    </div>
  );
}
