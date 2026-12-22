import { useEffect, useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface MenuImageProps {
  src?: string;
  alt: string;
  className?: string;
  compact?: boolean;
}

export function MenuImage({
  src,
  alt,
  className = 'h-24 w-24',
  compact = true,
}: MenuImageProps) {
  const [retryCount, setRetryCount] = useState(0);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setRetryCount(0);
    setHasError(false);
  }, [src]);

  const resolvedSrc = (() => {
    if (!src) {
      return '';
    }
    if (retryCount === 0 || src.startsWith('data:')) {
      return src;
    }
    const sep = src.includes('?') ? '&' : '?';
    return `${src}${sep}retry=${retryCount}`;
  })();

  const isExternalUrl =
    resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');

  if (!resolvedSrc || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[var(--bg-elevated)] ${className}`}
      >
        <svg
          viewBox="0 0 120 80"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 h-full w-full opacity-25"
          aria-hidden="true"
        >
          <path
            d="M-10 50C12 34 34 34 56 50C78 66 100 66 130 46"
            stroke="currentColor"
            className="text-[var(--accent-gold)]"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M-10 62C12 46 34 46 56 62C78 78 100 78 130 58"
            stroke="currentColor"
            className="text-[var(--accent-gold-strong)]"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center gap-1 text-[var(--accent-gold)]">
          <UtensilsCrossed
            className={compact ? 'h-5 w-5' : 'h-8 w-8'}
            aria-hidden="true"
          />
          {!compact ? (
            <span className="font-display text-xs tracking-[0.16em] text-[var(--accent-gold-strong)] uppercase">
              Волна Лаундж
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[var(--bg-elevated)] ${className}`}
    >
      <img
        src={resolvedSrc}
        alt={alt}
        loading="eager"
        decoding="async"
        draggable={false}
        referrerPolicy={isExternalUrl ? 'no-referrer' : undefined}
        onError={() => {
          if (retryCount < 1 && !src?.startsWith('data:')) {
            setRetryCount(1);
          } else {
            setHasError(true);
          }
        }}
        className="h-full w-full select-none object-cover object-center"
      />
    </div>
  );
}
