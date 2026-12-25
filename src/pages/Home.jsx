import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Clock,
  Heart,
  Leaf,
  MapPin,
  Navigation,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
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
import {
  BOWL_BUILDER_OPTIONS,
  PRODUCTS,
  STORE_CONFIG,
  formatPrice,
  getGoogleMapsDirectionsUrl,
} from '../data/products';

export default function Home() {
  const { addItem } = useCart();
  const { reviews, overallStats } = useReviews();
  const {
    isStallOpen,
    hoursBadge,
    summaryHours,
    closedMessage,
    isOrderingActive,
    stallLocation,
    brandProfile,
    products,
    builderOptions,
  } = useStore();

  const bestSellers = useMemo(() => {
    const tagged = products.filter((product) => product.isBestSeller);
    return (tagged.length > 0 ? tagged : products).slice(0, 4);
  }, [products]);
  const featuredHeroProduct = products[0] || PRODUCTS[0];

  const [selectedBase, setSelectedBase] = useState(() => builderOptions.bases[0]);
  const [selectedProtein, setSelectedProtein] = useState(null);
  const [selectedToppings, setSelectedToppings] = useState(() =>
    builderOptions.toppings.slice(0, 2)
  );

  // Sync builder selections whenever owner edits bases/spreads/toppings live
  useEffect(() => {
    setSelectedBase((prev) => {
      const match = builderOptions.bases.find((b) => b.id === prev?.id);
      return match || builderOptions.bases[0];
    });
    setSelectedProtein((prev) =>
      prev ? builderOptions.proteins.find((p) => p.id === prev.id) || null : null
    );
    setSelectedToppings((prev) =>
      prev
        .map((t) => builderOptions.toppings.find((bt) => bt.id === t.id))
        .filter(Boolean)
    );
  }, [builderOptions]);

  const toggleProtein = (protein) => {
    setSelectedProtein((prev) => (prev?.id === protein.id ? null : protein));
  };

  const toggleTopping = (topping) => {
    setSelectedToppings((prev) => {
      const exists = prev.some((item) => item.id === topping.id);
      if (exists) {
        return prev.filter((item) => item.id !== topping.id);
      }
      return [...prev, topping];
    });
  };

  const customPrice = useMemo(() => {
    const toppingsTotal = selectedToppings.reduce((sum, t) => sum + t.priceDelta, 0);
    return (
      builderOptions.basePrice +
      (selectedBase?.priceDelta || 0) +
      (selectedProtein?.priceDelta || 0) +
      toppingsTotal
    );
  }, [builderOptions.basePrice, selectedBase, selectedProtein, selectedToppings]);

  const customSummaryText = useMemo(() => {
    const toppingNames = selectedToppings.length
      ? selectedToppings.map((t) => t.name).join(', ')
      : 'No extra toppings';
    const spreadPart = selectedProtein
      ? selectedProtein.name
      : 'No Spread / No Added Sweetness';
    return `${selectedBase.name} + ${spreadPart} + ${toppingNames}`;
  }, [selectedBase, selectedProtein, selectedToppings]);

  const handleAddCustomBowl = () => {
    if (!isOrderingActive) return;
    const toppingIds = selectedToppings
      .map((t) => t.id)
      .sort()
      .join(',');
    const toppingNames = selectedToppings.map((t) => t.name);
    const spreadName = selectedProtein
      ? selectedProtein.name
      : 'None (No spread / No added sweetness)';
    addItem(
      {
        cartItemId: `custom-${selectedBase.id}-${selectedProtein ? selectedProtein.id : 'plain'}-${toppingIds || 'none'}`,
        productId: `custom-${selectedBase.id}`,
        isCustomStack: true,
        name: `Custom Stack · ${selectedBase.name}`,
        customBuild: {
          base: selectedBase.name,
          spread: spreadName,
          toppings: toppingNames,
        },
        subtitle: `Base: ${selectedBase.name} · Spread/Sweetener: ${spreadName} · Toppings: ${
          toppingNames.length ? toppingNames.join(', ') : 'None'
        }`,
        unitPrice: customPrice,
        image: brandProfile.buildBowlImage,
      },
      1
    );
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
          {/* Hero Copy */}
          <div className="lg:col-span-6 flex flex-col items-start gap-gutter-lg">
            <span
              role="status"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container"
            >
              <span
                aria-hidden="true"
                className="inline-block w-2.5 h-2.5 rounded-full bg-success"
              />
              <span className="text-label-md">Freshly Prepared Daily · 100% Vegetarian</span>
            </span>

            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance">
              Healthy Starts. Powerful Days.
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Freshly prepared oats, delicious toppings and feel-good nutrition.
            </p>

            {/* Hero CTAs */}
            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              {isOrderingActive ? (
                <>
                  <a
                    href="#build"
                    className="inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-7 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="text-label-lg">Order Now</span>
                  </a>

                  <Link
                    to="/menu"
                    className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-7 py-3.5 rounded-full font-body transition-colors duration-state-change ease-state-change hover:bg-primary-container active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="text-label-lg">Explore Menu</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/menu"
                    className="inline-flex items-center justify-center gap-2 bg-accent text-on-accent px-7 py-3.5 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="text-label-lg">Explore Menu</span>
                  </Link>

                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 bg-surface-container text-primary border border-primary px-7 py-3.5 rounded-full font-body transition-colors duration-state-change ease-state-change hover:bg-primary-container active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className="text-label-lg">Visit Our Stall</span>
                  </Link>
                </>
              )}
            </div>

            {/* Editorial Proof Strip */}
            <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-sm border-t border-outline-variant w-full">
              <a
                href="#reviews"
                className="flex items-center gap-1.5 hover:text-primary transition-colors"
              >
                <Star className="w-5 h-5 text-accent fill-accent" aria-hidden="true" />
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {overallStats.average || '5.0'} ({overallStats.count}{' '}
                  {overallStats.count === 1 ? 'Review' : 'Reviews'})
                </span>
              </a>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-5 h-5 text-primary" aria-hidden="true" />
                <span className="font-label text-label-md text-on-surface">
                  100% Organic Rolled Oats
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-5 h-5 text-primary" aria-hidden="true" />
                <span className="font-label text-label-md text-on-surface">
                  2 km Local Delivery
                </span>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="lg:col-span-6 relative">
            <div className="rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-[4/3]">
              <img
                src={brandProfile.heroImage}
                alt={`${brandProfile.brandName} creamy overnight oats bowl`}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Floating Macro Pill */}
            <div className="mt-gutter-md sm:mt-0 sm:absolute sm:bottom-6 sm:left-6 bg-surface-container border border-outline-variant rounded-lg p-gutter-md shadow-sm flex items-center gap-gutter-md">
              <span
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <Zap className="w-5 h-5" />
              </span>
              <div className="flex flex-col">
                <span className="font-title text-title-md text-primary">
                  {featuredHeroProduct.name}
                </span>
                <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                  {featuredHeroProduct.displayPrice > featuredHeroProduct.price && (
                    <del className="text-outline line-through mr-2">
                      {formatPrice(featuredHeroProduct.displayPrice)}
                    </del>
                  )}
                  <span className="text-primary font-bold">
                    {formatPrice(featuredHeroProduct.price)}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-xl">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Best Sellers
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
              Crafted fresh every morning with slow-soaked organic oats, clean protein, and seasonal fruit.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:text-accent transition-colors duration-state-change"
          >
            <span>View Full Menu</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
          {bestSellers.map((product) => (
            <ProductCard key={product.id} product={product} compactAction />
          ))}
        </div>
      </section>

      {/* Why OAT STACK Section */}
      <section className="bg-surface-container-low border-y border-outline-variant py-section-sm lg:py-section-lg">
        <div className="max-w-7xl mx-auto px-page-margin">
          <div className="flex flex-col gap-gutter-xs mb-gutter-xl">
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
              Why OAT STACK
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
              Built for people who want real, sustained energy without compromising on taste or morning speed.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-md h-full">
              <span
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <Leaf className="w-6 h-6" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Fresh Ingredients</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Organic whole rolled oats, market-fresh berries, and cold-pressed nut butters prepped every morning.
              </p>
            </div>

            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-md h-full">
              <span
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <SlidersHorizontal className="w-6 h-6" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Customizable Bowls</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Pick your warm or chilled oat base, whey or plant protein, and stack your favorite crunchy toppings.
              </p>
            </div>

            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-md h-full">
              <span
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary-container text-on-primary-container"
                aria-hidden="true"
              >
                <Zap className="w-6 h-6" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Convenient Ordering</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Order from your phone on the way to the gym or office and grab your bowl fresh from the counter.
              </p>
            </div>

            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant flex flex-col gap-gutter-md h-full">
              <span
                className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent-container text-on-accent-container"
                aria-hidden="true"
              >
                <Heart className="w-6 h-6" />
              </span>
              <h3 className="font-title text-title-lg text-primary">Delicious Nutrition</h3>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                Clean protein, slow-release fiber, and zero refined sugars for steady all-day focus.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Build Your Bowl Section */}
      <section id="build" className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-start gap-gutter-xl">
          {/* Left: Visual + Live Summary */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <div className="rounded-xl overflow-hidden bg-surface-container border border-outline-variant shadow-sm aspect-[4/3]">
              <img
                src={brandProfile.buildBowlImage}
                alt={`Flat-lay of customizable ${brandProfile.brandName} ingredients`}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="bg-surface-container rounded-lg p-6 border border-outline-variant shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-title text-title-lg text-primary">Your Custom Stack</h3>
                <span className="font-mono text-mono-md text-primary tabular-nums">
                  {formatPrice(customPrice)}
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-variant text-pretty">
                {customSummaryText}
              </p>
              <div className="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-outline-variant">
                <span className="font-label text-label-md text-on-primary-container bg-primary-container px-3 py-1 rounded-full">
                  Custom Stack
                </span>
                {isOrderingActive ? (
                  <button
                    type="button"
                    onClick={handleAddCustomBowl}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-body transition-transform duration-state-change ease-state-change bg-accent text-on-accent hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="text-label-lg">Add Bowl to Order</span>
                  </button>
                ) : (
                  <Link
                    to="/contact"
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full font-body bg-primary text-on-primary hover:opacity-95"
                  >
                    <span className="text-label-lg">Visit Stall · {summaryHours}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>

          {/* Right: 3-Step Interactive Builder */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-xl">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
                Build Your Bowl
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
                Three quick steps to stack your morning fuel exactly the way you like it.
              </p>
            </div>

            {/* Step 1: Base */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-primary">
                  1. Choose Your Oat Base
                </h3>
                <span className="font-label text-label-sm text-on-primary-container bg-primary-container px-2.5 py-0.5 rounded-full">
                  Required · 1 Selected
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                {builderOptions.bases.map((base) => {
                  const active = selectedBase?.id === base.id;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => setSelectedBase(base)}
                      aria-pressed={active}
                      className={`text-left rounded-lg p-4 flex flex-col gap-1 transition-colors duration-state-change ${
                        active
                          ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                          : 'border border-outline-variant bg-surface-container hover:border-primary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-md text-primary">{base.name}</span>
                        <span className="font-mono text-label-md text-primary tabular-nums">
                          {formatPrice(builderOptions.basePrice + base.priceDelta)}
                        </span>
                      </div>
                      <span
                        className={`font-body text-body-sm ${
                          active ? 'text-on-primary-container/90' : 'text-on-surface-variant'
                        }`}
                      >
                        {base.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Spread or Sweetener (Optional — tap to select/unselect) */}
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-title text-title-md text-primary">
                  2. Pick Your Spread or Sweetener
                </h3>
                {selectedProtein ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                    <span>Selected · Tap again to skip</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm animate-pulse">
                    <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
                    <span>Optional ↓ Tap to add (or skip for unsweetened)</span>
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                {builderOptions.proteins.map((protein) => {
                  const active = selectedProtein?.id === protein.id;
                  return (
                    <button
                      key={protein.id}
                      type="button"
                      onClick={() => toggleProtein(protein)}
                      aria-pressed={active}
                      className={`text-left rounded-lg p-4 flex flex-col gap-1 transition-colors duration-state-change ${
                        active
                          ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                          : 'border border-outline-variant bg-surface-container hover:border-primary'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-title text-title-md text-primary">{protein.name}</span>
                        {!active && (
                          <span className="font-label text-label-sm text-accent" aria-hidden="true">
                            →
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-body text-body-sm tabular-nums ${
                          active ? 'text-on-primary-container/90' : 'text-on-surface-variant'
                        }`}
                      >
                        {protein.subtitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Toppings */}
            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-title text-title-md text-primary">3. Stack Your Toppings</h3>
              <div className="flex flex-wrap gap-gutter-sm">
                {builderOptions.toppings.map((topping) => {
                  const active = selectedToppings.some((t) => t.id === topping.id);
                  const extraLabel =
                    topping.priceDelta > 0
                      ? ` (+${formatPrice(topping.priceDelta)})`
                      : '';
                  return (
                    <button
                      key={topping.id}
                      type="button"
                      onClick={() => toggleTopping(topping)}
                      aria-pressed={active}
                      className={`px-4 py-2.5 rounded-full font-label text-label-md transition-colors duration-state-change ${
                        active
                          ? 'border-2 border-primary bg-primary-container text-on-primary-container'
                          : 'border border-outline-variant bg-surface-container text-on-surface hover:border-primary'
                      }`}
                    >
                      {topping.name}
                      {extraLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Menu Card Callout Banner Below Build Your Bowl */}
        <div className="mt-gutter-xl bg-surface-container rounded-2xl border-2 border-primary/15 p-6 sm:p-7 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div className="flex items-start gap-4">
            <span
              className="hidden sm:inline-flex items-center justify-center w-12 h-12 rounded-full bg-accent-container text-on-accent-container shrink-0"
              aria-hidden="true"
            >
              <UtensilsCrossed className="w-6 h-6 text-accent" />
            </span>
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center self-start px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                Prefer Ready-to-Order?
              </span>
              <h3 className="font-headline font-bold text-headline-sm text-primary text-balance">
                You Can Also Order Directly From Our Menu Card
              </h3>
              <p className="font-body text-body-sm text-on-surface-variant max-w-prose text-pretty">
                Explore our signature oat bowls, tropical chia bowl, nutty power sandwich, and crunchy rice cakes — freshly prepped and ready in minutes.
              </p>
            </div>
          </div>

          <Link
            to="/menu"
            className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3.5 rounded-full font-body text-label-lg hover:opacity-95 active:scale-95 transition-transform shrink-0 self-start md:self-center shadow-sm"
          >
            <span>Explore Full Menu Card</span>
            <ArrowRight className="w-4 h-4 text-accent" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Customer Testimonials & Reviews Section */}
      <section
        id="reviews"
        className="bg-surface-container-low border-y border-outline-variant py-section-sm lg:py-section-lg"
      >
        <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center gap-2">
                <StarRating value={overallStats.average || 5} size="sm" />
                <span className="font-mono text-label-md text-primary tabular-nums">
                  {overallStats.average || '5.0'} / 5 · {overallStats.count}{' '}
                  {overallStats.count === 1 ? 'Review' : 'Reviews'}
                </span>
              </div>
              <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-primary text-balance">
                Loved by Morning Regulars
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-prose text-pretty">
                Real reviews from runners, founders, and neighborhood locals who start their day at our stall.
              </p>
            </div>

            <a
              href="#home-write-review"
              className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-label text-label-lg hover:opacity-95 active:scale-95 transition-transform self-start md:self-auto"
            >
              <span>Write a Review</span>
              <ArrowDown className="w-4 h-4 text-accent" aria-hidden="true" />
            </a>
          </div>

          {/* Existing Customer Reviews First */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
            {reviews.slice(0, 6).map((review) => {
              const reviewHighlights = getReviewHighlights(review);
              const itemIds = getReviewProductIds(review);
              return (
                <article
                  key={review.id}
                  className="bg-surface-container rounded-lg p-6 border border-outline-variant shadow-sm flex flex-col justify-between gap-4 h-full"
                >
                  <div className="flex flex-col gap-gutter-sm">
                    <div className="flex items-center justify-between gap-2">
                      <StarRating value={review.rating} />
                      <span className="font-mono text-label-sm text-primary tabular-nums">
                        {review.rating}/5
                      </span>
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
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>

                  <header className="flex flex-col gap-1.5 pt-gutter-sm border-t border-outline-variant">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-title text-title-md text-primary">{review.author}</h3>
                      <span className="font-body text-label-sm text-on-surface-variant">
                        {review.role}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {itemIds.map((id) => {
                        if (id === 'general') {
                          return (
                            <span
                              key={id}
                              className="font-label text-label-sm text-on-surface-variant bg-surface-container-low border border-outline-variant px-2 py-0.5 rounded-full"
                            >
                              General Stall Experience
                            </span>
                          );
                        }
                        const prod = products.find((p) => p.id === id);
                        if (!prod) return null;
                        return (
                          <Link
                            key={id}
                            to={`/product/${prod.id}`}
                            className="font-label text-label-sm text-primary bg-surface-container-low border border-outline-variant hover:border-primary px-2 py-0.5 rounded-full transition-colors"
                          >
                            {prod.name}
                          </Link>
                        );
                      })}
                    </div>
                  </header>
                </article>
              );
            })}
          </div>

          {/* Always-Visible Compact Write a Review Block Below Existing Reviews */}
          <div id="home-write-review" className="pt-gutter-sm flex flex-col gap-3">
            <ReviewForm
              title="Write a Review"
              subtitle="Select the menu items you ordered — every selected item automatically receives your rating."
            />
            <p className="font-body text-body-sm text-on-surface-variant">
              Want to share private suggestions directly with the stall owner?{' '}
              <Link
                to="/contact#private-feedback"
                className="font-label text-primary hover:text-accent underline underline-offset-4"
              >
                Send Private Feedback →
              </Link>
            </p>
          </div>
        </div>
      </section>

      {/* Location Section */}
      <section className="max-w-7xl mx-auto px-page-margin py-section-sm lg:py-section-lg">
        <div className="bg-surface-container rounded-xl border border-outline-variant shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Stall Location Preview Image */}
          <div className="lg:col-span-7 relative min-h-64 bg-surface-container-high">
            <img
              src={brandProfile.stallImage}
              alt={`${brandProfile.brandName} outdoor food stall`}
              className="w-full h-full object-cover"
            />
            <div className="absolute top-4 left-4">
              <span
                role="status"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface-container text-primary shadow-sm"
              >
                <span
                  className={`inline-block w-2.5 h-2.5 rounded-full ${
                    isStallOpen ? 'bg-success' : 'bg-error'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-label-md">{hoursBadge}</span>
              </span>
            </div>
          </div>

          {/* Location Details & Maps CTA */}
          <div className="lg:col-span-5 p-gutter-xl flex flex-col justify-center gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-md lg:text-headline-lg text-primary text-balance">
                Find Our Stall
              </h2>
              <p className="font-body text-body-md text-on-surface-variant text-pretty">
                Swing by for warm bowls, chilled overnight jars, and specialty cold brew.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <MapPin className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-on-surface">
                    {stallLocation.stallName}
                  </span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {stallLocation.streetAddress}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-gutter-md">
                <Clock className="w-5 h-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <div className="flex flex-col">
                  <span className="font-title text-title-md text-on-surface">Daily Hours</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {summaryHours}
                    {!isStallOpen && closedMessage ? ` · ${closedMessage}` : ''}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
              <a
                href={getGoogleMapsDirectionsUrl(stallLocation)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full font-body transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span className="text-label-lg">Google Maps Directions</span>
              </a>

              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-1.5 font-label text-label-lg text-primary hover:text-accent transition-colors"
              >
                <span>Contact &amp; Map</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
