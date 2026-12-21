import { useState } from 'react';
import { Star } from 'lucide-react';

export default function StarRating({
  value = 5,
  onChange,
  size = 'md',
  label = 'Rating',
}) {
  const [hovered, setHovered] = useState(0);
  const interactive = typeof onChange === 'function';
  const activeValue = interactive && hovered > 0 ? hovered : value;

  const sizeClass =
    size === 'lg' ? 'w-6 h-6' : size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4';

  if (!interactive) {
    return (
      <div
        className="inline-flex items-center gap-0.5"
        aria-label={`${value} out of 5 stars`}
      >
        {Array.from({ length: 5 }).map((_, idx) => {
          const filled = idx + 1 <= Math.round(value);
          return (
            <Star
              key={idx}
              className={`${sizeClass} ${
                filled ? 'text-accent fill-accent' : 'text-outline-variant'
              }`}
              aria-hidden="true"
            />
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex items-center gap-1"
      onMouseLeave={() => setHovered(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= activeValue;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`Rate ${star} out of 5 stars`}
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            className="p-1 rounded-full transition-transform hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
          >
            <Star
              className={`${sizeClass} ${
                filled ? 'text-accent fill-accent' : 'text-outline-variant'
              }`}
              aria-hidden="true"
            />
          </button>
        );
      })}
    </div>
  );
}
