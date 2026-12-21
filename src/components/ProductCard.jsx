import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Flame, Leaf, ShoppingBag, Star, Wheat, Zap } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useReviews } from '../context/ReviewContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';

export default function ProductCard({ product, compactAction = false }) {
  const { addItem } = useCart();
  const { getProductStats } = useReviews();
  const { isProductSoldOut, isOrderingActive } = useStore();
  const [justAdded, setJustAdded] = useState(false);
  const [imgError, setImgError] = useState(false);

  const soldOut = isProductSoldOut(product.id);
  const hasStrikePrice = Number(product.displayPrice) > Number(product.price);
  const ratingStats = getProductStats(product.id);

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
      1
    );
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
  };

  const nutritionItems = [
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
    <article className="bg-surface-container rounded-lg p-4 border border-outline-variant shadow-sm flex flex-col gap-3.5 h-full transition-transform duration-state-change ease-state-change hover:-translate-y-1">
      {/* 1. Product Photograph */}
      <Link
        to={`/product/${product.id}`}
        className="block w-full aspect-square rounded-md bg-surface-container-high overflow-hidden relative focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      >
        {!imgError ? (
          <img
            src={product.image}
            alt={product.name}
            onError={() => setImgError(true)}
            className={`w-full h-full object-cover transition-transform duration-surface-enter ${
              soldOut ? 'opacity-60 grayscale-[35%]' : 'hover:scale-105'
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-on-surface-variant font-label text-label-md p-4 text-center">
            {product.name}
          </div>
        )}
        {soldOut && (
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-error text-on-error font-label text-label-sm shadow-sm">
            Completed · Sold Out
          </span>
        )}
      </Link>

      {/* 2. Product Name + 4 & 5. Crossed-out Original Price & Prominent Final Selling Price */}
      <header className="flex items-start justify-between gap-3 px-1">
        <div className="flex items-start gap-2 min-w-0">
          {product.veg && (
            <span
              className="inline-flex items-center justify-center w-4 h-4 border border-success rounded-sm mt-1 shrink-0"
              title="Vegetarian"
              aria-label="Vegetarian"
            >
              <span className="w-2 h-2 rounded-full bg-success" />
            </span>
          )}
          <h3 className="font-title text-title-lg text-primary leading-snug">
            <Link
              to={`/product/${product.id}`}
              className="hover:text-accent transition-colors"
            >
              {product.name}
            </Link>
          </h3>
        </div>

        <div className="flex flex-col items-end shrink-0">
          {hasStrikePrice && (
            <del
              aria-label={`Original price ${formatPrice(product.displayPrice)}`}
              className="font-mono text-body-sm text-outline line-through tabular-nums leading-tight"
            >
              {formatPrice(product.displayPrice)}
            </del>
          )}
          <span className="font-mono text-title-lg font-bold text-primary tabular-nums leading-tight">
            {formatPrice(product.price)}
          </span>
        </div>
      </header>

      {/* 3. Rating Badge + Short, Attractive Description */}
      <div className="px-1 flex-1 flex flex-col gap-3">
        <Link
          to={`/product/${product.id}#product-reviews`}
          className="inline-flex items-center gap-1.5 self-start text-label-sm font-label text-on-surface-variant hover:text-primary transition-colors"
        >
          <Star
            className="w-3.5 h-3.5 text-accent fill-accent shrink-0"
            aria-hidden="true"
          />
          {ratingStats.count > 0 ? (
            <span className="tabular-nums text-primary font-semibold">
              {ratingStats.average} ({ratingStats.count}{' '}
              {ratingStats.count === 1 ? 'review' : 'reviews'})
            </span>
          ) : (
            <span>No reviews yet · Rate it</span>
          )}
        </Link>

        <p className="font-body text-body-sm text-on-surface-variant text-pretty">
          {product.description}
        </p>

        {/* 6–9. Nutritional Information (Calories, Protein, Carbs, Fibre) */}
        <div className="mt-auto bg-surface-container-low rounded-md p-3 border border-outline-variant flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-title text-label-md text-primary">
              Nutrition Facts
            </span>
            {product.nutrition?.statusLabel && (
              <span
                className={`font-label text-label-sm px-2.5 py-0.5 rounded-full ${
                  product.nutrition.isPlaceholder
                    ? 'text-on-accent-container bg-accent-container'
                    : 'text-on-primary-container bg-primary-container'
                }`}
              >
                {product.nutrition.statusLabel}
              </span>
            )}
          </div>

          <dl className="grid grid-cols-2 gap-2">
            {nutritionItems.map((entry) => {
              const Icon = entry.icon;
              return (
                <div
                  key={entry.label}
                  className="bg-surface-container rounded-sm px-2.5 py-2 border border-outline-variant/60 flex flex-col gap-0.5"
                >
                  <dt className="flex items-center gap-1 font-body text-label-sm text-on-surface-variant">
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${entry.iconColor}`} aria-hidden="true" />
                    <span>{entry.label}</span>
                  </dt>
                  <dd className="font-headline font-bold text-title-md text-primary tabular-nums">
                    {entry.value}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>

      {/* 10. Add to Cart & View Details */}
      <footer className="px-1 pb-1 pt-2 border-t border-outline-variant flex items-center gap-2">
        <Link
          to={`/product/${product.id}`}
          className={`${
            compactAction ? 'px-3 py-2' : 'flex-1 px-3 py-2.5'
          } inline-flex items-center justify-center bg-surface-container text-primary border border-primary rounded-full font-body transition-colors duration-state-change hover:bg-primary-container`}
        >
          <span className="text-label-md whitespace-nowrap">View Details</span>
        </Link>
        {isOrderingActive && (
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={soldOut}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 ${
              compactAction ? 'px-3 py-2' : 'px-3 py-2.5'
            } rounded-full font-body transition-transform duration-state-change ${
              soldOut
                ? 'bg-surface-container-high text-on-surface-variant border border-outline-variant cursor-not-allowed'
                : 'bg-accent text-on-accent hover:opacity-95 active:scale-95'
            }`}
          >
            {soldOut ? (
              <span className="text-label-md whitespace-nowrap">Sold Out</span>
            ) : justAdded ? (
              <>
                <Check className="w-4 h-4" aria-hidden="true" />
                <span className="text-label-md whitespace-nowrap">Added!</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span className="text-label-md whitespace-nowrap">Add to Cart</span>
              </>
            )}
          </button>
        )}
      </footer>
    </article>
  );
}
