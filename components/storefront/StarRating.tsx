'use client';

interface StarRatingProps {
  value: number;            // current rating (can be fractional for display)
  size?: number;            // px
  color?: string;           // filled star color
  emptyColor?: string;      // empty star color
  interactive?: boolean;    // enable click to set
  onChange?: (value: number) => void;
}

// Single star path; we render filled vs empty via fill color.
function Star({
  fillPercent,
  size,
  color,
  emptyColor,
}: {
  fillPercent: number; // 0..1
  size: number;
  color: string;
  emptyColor: string;
}) {
  // Use a gradient clip for partial fill (display averages like 4.5).
  const id = `star-${Math.round(fillPercent * 100)}-${size}`;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id={id}>
          <stop offset={`${fillPercent * 100}%`} stopColor={color} />
          <stop offset={`${fillPercent * 100}%`} stopColor={emptyColor} />
        </linearGradient>
      </defs>
      <path
        d="M12 2l2.9 6.26L21.6 9.27l-4.8 4.68L17.95 21 12 17.27 6.05 21l1.15-7.05L2.4 9.27l6.7-1.01L12 2z"
        fill={`url(#${id})`}
      />
    </svg>
  );
}

export default function StarRating({
  value,
  size = 16,
  color = '#F7941D',
  emptyColor = 'rgba(0,0,0,0.15)',
  interactive = false,
  onChange,
}: StarRatingProps) {
  return (
    <div
      className="inline-flex items-center"
      style={{ gap: size * 0.15, direction: 'ltr' }}
      role={interactive ? 'radiogroup' : 'img'}
      aria-label={`${value} / 5`}
    >
      {[1, 2, 3, 4, 5].map((i) => {
        const fill = Math.max(0, Math.min(1, value - (i - 1)));
        const star = (
          <Star
            fillPercent={interactive ? (value >= i ? 1 : 0) : fill}
            size={size}
            color={color}
            emptyColor={emptyColor}
          />
        );
        if (interactive) {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onChange?.(i)}
              className="cursor-pointer transition-transform hover:scale-110"
              style={{ lineHeight: 0 }}
              aria-label={`${i}`}
            >
              {star}
            </button>
          );
        }
        return <span key={i} style={{ lineHeight: 0 }}>{star}</span>;
      })}
    </div>
  );
}
