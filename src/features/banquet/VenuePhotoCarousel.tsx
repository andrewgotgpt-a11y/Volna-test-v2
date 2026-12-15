import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import type { VenuePhoto } from '../../data/venueImages';

interface VenuePhotoCarouselProps {
  title: string;
  photos: readonly VenuePhoto[];
  activeIndex: number;
  onIndexChange: (nextIndex: number) => void;
  onOpenLightbox: (index: number) => void;
}

const SWIPE_ACTIVATION_PX = 8;
const SWIPE_TRIGGER_DISTANCE_PX = 42;
const SWIPE_FLICK_DISTANCE_PX = 18;
const SWIPE_FLICK_VELOCITY = 0.3;

const photoSlideVariants = {
  enter: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? '100%' : '-100%',
    opacity: custom.reduced ? 0 : 0.72,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? '-100%' : '100%',
    opacity: custom.reduced ? 0 : 0.72,
  }),
};

export function VenuePhotoCarousel({
  title,
  photos,
  activeIndex,
  onIndexChange,
  onOpenLightbox,
}: VenuePhotoCarouselProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [direction, setDirection] = useState<1 | -1>(1);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const suppressClickUntilRef = useRef(0);
  const dragX = useMotionValue(0);

  const safeIndex = Math.max(0, Math.min(photos.length - 1, activeIndex));
  const activePhoto = photos[safeIndex] ?? photos[0];
  const canSwipe = photos.length > 1;

  const stepPhoto = useCallback(
    (delta: -1 | 1) => {
      if (photos.length <= 1) {
        return;
      }
      dragX.set(0);
      setDirection(delta);
      const nextIndex = (safeIndex + delta + photos.length) % photos.length;
      onIndexChange(nextIndex);
    },
    [dragX, onIndexChange, photos.length, safeIndex],
  );

  useEffect(() => {
    dragX.set(0);
  }, [safeIndex, dragX]);

  // Axis-locked horizontal touch swipe so page vertical scroll stays 100% native
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !canSwipe) {
      return;
    }

    let tracking = false;
    let axis: 'undecided' | 'x' | 'y' = 'undecided';
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;
    let currentDeltaX = 0;

    const handleTouchStart = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button') || event.touches.length !== 1) {
        tracking = false;
        return;
      }
      const touch = event.touches[0];
      if (!touch) {
        return;
      }
      tracking = true;
      axis = 'undecided';
      startX = touch.clientX;
      startY = touch.clientY;
      lastX = touch.clientX;
      lastTime = performance.now();
      velocityX = 0;
      currentDeltaX = 0;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!tracking || event.touches.length !== 1) {
        return;
      }
      const touch = event.touches[0];
      if (!touch) {
        return;
      }

      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;

      if (axis === 'undecided') {
        if (Math.hypot(dx, dy) < SWIPE_ACTIVATION_PX) {
          return;
        }
        if (Math.abs(dx) > Math.abs(dy) * 1.15) {
          axis = 'x';
        } else {
          axis = 'y';
          tracking = false;
          return;
        }
      }

      if (axis !== 'x') {
        return;
      }

      if (event.cancelable) {
        event.preventDefault();
      }

      const now = performance.now();
      const dt = Math.max(1, now - lastTime);
      velocityX = (touch.clientX - lastX) / dt;
      lastX = touch.clientX;
      lastTime = now;
      currentDeltaX = dx;

      const clamped = Math.max(-180, Math.min(180, dx));
      dragX.set(prefersReducedMotion ? 0 : clamped);
    };

    const finishSwipe = () => {
      if (!tracking) {
        return;
      }
      tracking = false;

      if (axis !== 'x') {
        return;
      }
      axis = 'undecided';
      suppressClickUntilRef.current = performance.now() + 260;

      const triggerNext =
        currentDeltaX <= -SWIPE_TRIGGER_DISTANCE_PX ||
        (currentDeltaX <= -SWIPE_FLICK_DISTANCE_PX &&
          velocityX <= -SWIPE_FLICK_VELOCITY);
      const triggerPrev =
        currentDeltaX >= SWIPE_TRIGGER_DISTANCE_PX ||
        (currentDeltaX >= SWIPE_FLICK_DISTANCE_PX &&
          velocityX >= SWIPE_FLICK_VELOCITY);

      if (triggerNext) {
        stepPhoto(1);
      } else if (triggerPrev) {
        stepPhoto(-1);
      } else {
        animate(dragX, 0, {
          type: 'spring',
          stiffness: 460,
          damping: 36,
        });
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', finishSwipe, { passive: true });
    el.addEventListener('touchcancel', finishSwipe, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', finishSwipe);
      el.removeEventListener('touchcancel', finishSwipe);
    };
  }, [canSwipe, dragX, prefersReducedMotion, stepPhoto]);

  if (!activePhoto) {
    return null;
  }

  return (
    <div
      ref={stageRef}
      data-theme-lock="dark"
      className="relative aspect-[16/10] w-full overflow-hidden bg-[#111317] select-none"
    >
      {/* Top slim progress bars for multi-photo galleries */}
      {photos.length > 1 ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2.5 top-2 z-20 flex gap-1"
        >
          {photos.map((photo, idx) => (
            <span
              key={photo.id}
              className={`h-0.5 flex-1 rounded-full transition-colors duration-200 ${
                idx === safeIndex ? 'bg-[#f3e1b9]' : 'bg-white/30'
              }`}
            />
          ))}
        </div>
      ) : null}

      {/* Swipeable animated photo layer */}
      <motion.div
        style={{ x: dragX }}
        className="relative h-full w-full will-change-transform"
      >
        <AnimatePresence
          initial={false}
          custom={{ direction, reduced: prefersReducedMotion }}
        >
          <motion.img
            key={activePhoto.id}
            src={activePhoto.src}
            alt={activePhoto.alt}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            draggable={false}
            custom={{ direction, reduced: prefersReducedMotion }}
            variants={photoSlideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={
              prefersReducedMotion
                ? { duration: 0.12 }
                : { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
            }
            onClick={() => {
              if (performance.now() < suppressClickUntilRef.current) {
                return;
              }
              onOpenLightbox(safeIndex);
            }}
            className="absolute inset-0 h-full w-full cursor-pointer object-cover"
          />
        </AnimatePresence>
      </motion.div>

      {/* Bottom dark scrim + caption */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-20 bg-gradient-to-t from-[#0d1015]/92 via-[#0d1015]/50 to-transparent"
      />

      {/* Top right fullscreen button */}
      <button
        type="button"
        onClick={() => onOpenLightbox(safeIndex)}
        aria-label={`Открыть фото крупно: ${title}`}
        className="absolute top-3.5 right-2.5 z-20 flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#111317]/75 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
      >
        <Maximize2 className="h-4 w-4" aria-hidden="true" />
      </button>

      {/* Bottom caption + gallery prev/next controls */}
      <div className="absolute inset-x-2.5 bottom-2 z-20 flex items-end justify-between gap-2">
        <p className="line-clamp-1 text-[11px] font-medium text-[#f5efe4] drop-shadow">
          {activePhoto.caption}
        </p>

        {photos.length > 1 ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={() => stepPhoto(-1)}
              aria-label={`Предыдущее фото: ${title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[34px] text-center text-[11px] font-semibold text-[#f3e1b9] tabular-nums drop-shadow">
              {safeIndex + 1}/{photos.length}
            </span>
            <button
              type="button"
              onClick={() => stepPhoto(1)}
              aria-label={`Следующее фото: ${title}`}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
