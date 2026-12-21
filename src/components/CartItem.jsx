import { Link } from 'react-router-dom';
import { Minus, Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { formatPrice } from '../data/products';

export default function CartItem({ item, onUpdateQuantity, onRemove, isSoldOut = false }) {
  const lineTotal = item.unitPrice * item.quantity;
  const isCustomStack = Boolean(item.isCustomStack || item.productId?.startsWith('custom-'));

  return (
    <article
      className={`rounded-xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center gap-gutter-md ${
        isCustomStack
          ? 'bg-surface-container border-2 border-accent'
          : 'bg-surface-container border border-outline-variant'
      }`}
    >
      <div className="w-24 h-24 rounded-md bg-surface-container-high overflow-hidden shrink-0">
        <img
          src={item.image}
          alt={item.name}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="flex-1 flex flex-col gap-1.5 min-w-0 w-full">
        {isCustomStack && (
          <span className="inline-flex items-center gap-1.5 self-start px-2.5 py-0.5 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm">
            <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
            <span>Custom Stack · Built in Build Your Stack</span>
          </span>
        )}

        <div className="flex items-start justify-between gap-2">
          {isCustomStack ? (
            <h2 className="font-title text-title-lg text-primary">{item.name}</h2>
          ) : (
            <Link
              to={`/product/${item.productId}`}
              className="font-title text-title-lg text-primary hover:text-accent transition-colors"
            >
              {item.name}
            </Link>
          )}
          <span className="font-mono text-mono-md text-primary tabular-nums shrink-0">
            {formatPrice(lineTotal)}
          </span>
        </div>

        {isCustomStack && item.customBuild ? (
          <div className="bg-accent-container/25 border border-accent/30 rounded-md px-3 py-2 text-body-sm text-on-surface flex flex-col gap-0.5">
            <span>
              <strong className="text-primary">Base:</strong> {item.customBuild.base}
            </span>
            <span>
              <strong className="text-primary">Spread / Sweetener:</strong>{' '}
              {item.customBuild.spread}
            </span>
            <span>
              <strong className="text-primary">Toppings:</strong>{' '}
              {item.customBuild.toppings?.length
                ? item.customBuild.toppings.join(', ')
                : 'None'}
            </span>
          </div>
        ) : (
          item.subtitle && (
            <p className="font-body text-body-sm text-on-surface-variant text-pretty">
              {item.subtitle}
            </p>
          )
        )}

        <p className="font-mono text-label-sm text-on-surface-variant tabular-nums">
          {formatPrice(item.unitPrice)} each
        </p>

        {isSoldOut && (
          <p role="alert" className="font-label text-label-sm text-error pt-1">
            Completed / Sold Out today — please remove this item to proceed.
          </p>
        )}

        <div className="pt-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="inline-flex items-center gap-3 bg-surface-container-low border border-outline-variant rounded-full px-2.5 py-1">
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.cartItemId, -1)}
              disabled={item.quantity <= 1}
              aria-label={`Decrease quantity of ${item.name}`}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-primary hover:bg-primary-container disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <Minus className="w-4 h-4" aria-hidden="true" />
            </button>
            <span className="font-mono text-label-lg text-primary tabular-nums min-w-4 text-center">
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQuantity(item.cartItemId, 1)}
              aria-label={`Increase quantity of ${item.name}`}
              className="w-7 h-7 rounded-full inline-flex items-center justify-center text-primary hover:bg-primary-container transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onRemove(item.cartItemId)}
            className="inline-flex items-center gap-1.5 text-error hover:opacity-80 font-label text-label-md transition-opacity"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Remove</span>
          </button>
        </div>
      </div>
    </article>
  );
}
