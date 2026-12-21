import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { formatPrice } from '../data/products';

export default function Menu() {
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { totalItems, subtotal } = useCart();
  const {
    isStallOpen,
    hoursBadge,
    closedMessage,
    isOrderingActive,
    closedReason,
    formattedHoursRange,
    stallLocation,
    products,
    categories,
  } = useStore();

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((item) => {
      const matchesCategory = activeCategory === 'All' || item.category === activeCategory;
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, searchQuery, products]);

  const resetFilters = () => {
    setActiveCategory('All');
    setSearchQuery('');
  };

  return (
    <div>
      {/* Menu Hero / Page Header */}
      <section className="max-w-7xl mx-auto px-page-margin pt-section-sm lg:pt-section-lg pb-gutter-xl">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col items-start gap-gutter-md">
            <span
              role="status"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-container text-on-primary-container"
            >
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${
                  isStallOpen ? 'bg-success' : 'bg-error'
                }`}
                aria-hidden="true"
              />
              <span className="text-label-md">{hoursBadge} · 100% Vegetarian</span>
            </span>

            <h1 className="font-headline text-display-lg-mobile lg:text-display-lg text-primary text-balance">
              Discover Your Daily Fuel
            </h1>

            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Delicious bowls and healthy bites made fresh for your everyday energy.
            </p>
          </div>

          {/* Search Input */}
          <div className="w-full md:w-72 relative">
            <label htmlFor="menu-search" className="sr-only">
              Search menu items
            </label>
            <Search
              className="w-4 h-4 text-on-surface-variant absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="menu-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu items..."
              className="w-full rounded-full border border-outline-variant bg-surface-container pl-10 pr-9 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-primary"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Category Filters */}
        <div
          className="mt-gutter-xl flex flex-wrap items-center gap-gutter-sm"
          role="tablist"
          aria-label="Menu categories"
        >
          {categories.map((category) => {
            const isActive = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(category)}
                className={`px-5 py-2.5 rounded-full font-label text-label-lg transition-colors duration-state-change ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface border border-outline-variant hover:border-primary'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>
      </section>

      {/* Menu Page Banner */}
      <section className="max-w-7xl mx-auto px-page-margin pb-section-lg">
        {!isOrderingActive && (
          <div
            role="status"
            className="mb-gutter-lg bg-primary-container/50 border border-primary/25 text-primary rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3 font-body text-body-md"
          >
            <span>
              <strong>
                {closedReason === 'outside_hours'
                  ? 'Closed Outside Opening Hours:'
                  : closedReason === 'manual'
                    ? 'Stall Currently Closed:'
                    : 'Offline Stall Only (Showcase Mode):'}
              </strong>{' '}
              {closedReason === 'manual' ? (
                <>
                  {closedMessage} (Stall Timings: <strong>{formattedHoursRange}</strong>) — browse our menu &amp; nutrition below.
                </>
              ) : (
                <>
                  Stall Timings: <strong>{formattedHoursRange}</strong> — browse our menu &amp; nutrition below and visit{' '}
                  <strong>{stallLocation.stallName}</strong> during open hours!
                </>
              )}
            </span>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center bg-primary text-on-primary px-4 py-2 rounded-full font-label text-label-sm hover:opacity-95"
            >
              Stall Location &amp; Contact
            </Link>
          </div>
        )}
        {filteredProducts.length === 0 ? (
          <div className="bg-surface-container rounded-xl border border-outline-variant p-8 text-center flex flex-col items-center gap-gutter-md">
            <h2 className="font-headline text-headline-sm text-primary">
              No menu items match your filter
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-prose">
              Try another category or clear your search to see all freshly prepared items.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center justify-center bg-accent text-on-accent px-6 py-3 rounded-full font-body text-label-lg hover:opacity-95"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* Floating Cart Indicator */}
      {isOrderingActive && (
        <Link
          to="/cart"
          aria-label="Open shopping cart"
          className="fixed bottom-6 right-6 z-40 inline-flex items-center gap-3 bg-primary text-on-primary px-5 py-3.5 rounded-full shadow-lg border border-primary-container/30 transition-transform duration-state-change ease-state-change hover:opacity-95 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ShoppingBag className="w-5 h-5 text-accent" aria-hidden="true" />
          <span className="font-label text-label-lg whitespace-nowrap">
            Cart · {totalItems} {totalItems === 1 ? 'item' : 'items'}
          </span>
          <span className="font-mono text-mono-md text-primary-container tabular-nums">
            {formatPrice(subtotal)}
          </span>
        </Link>
      )}
    </div>
  );
}
