import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import type { VenuePhoto } from '../../data/venueImages';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/bodyScrollLock';

interface VenueGalleryLightboxProps {
  title: string;
  photos: readonly VenuePhoto[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const SWIPE_ACTIVATION_PX = 8;
const SWIPE_TRIGGER_DISTANCE_PX = 44;
const SWIPE_FLICK_DISTANCE_PX = 18;
const SWIPE_FLICK_VELOCITY = 0.3;

const lightboxSlideVariants = {
  enter: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? 84 : -84,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? -84 : 84,
    opacity: 0,
  }),
};

export function VenueGalleryLightbox({
  title,
  photos,
  activeIndex,
  onIndexChange,
  onClose,
}: VenueGalleryLightboxProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [direction, setDirection] = useState<1 | -1>(1);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);

  const safeIndex = Math.max(0, Math.min(photos.length - 1, activeIndex));
  const current = photos[safeIndex];
  const canSwipe = photos.length > 1;

  const stepPhoto = useCallback(
    (delta: -1 | 1) => {
      if (photos.length <= 1) {
        return;
      }
      dragX.set(0);
      setDirection(delta);
      onIndexChange((safeIndex + delta + photos.length) % photos.length);
    },
    [dragX, onIndexChange, photos.length, safeIndex],
  );

  useEffect(() => {
    lockBodyScroll();
    return () => unlockBodyScroll();
  }, []);

  useEffect(() => {
    dragX.set(0);
  }, [safeIndex, dragX]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && photos.length > 1) {
        stepPhoto(1);
      } else if (event.key === 'ArrowLeft' && photos.length > 1) {
        stepPhoto(-1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, photos.length, stepPhoto]);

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

      const clamped = Math.max(-200, Math.min(200, dx));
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

  if (!current) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Фотографии площадки: ${title}`}
      data-theme-lock="dark"
      className="fixed inset-0 z-[var(--z-lightbox)] flex flex-col justify-between bg-[#0a0c10]/95 p-4 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      {/* Top header */}
      <div
        className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#f3e1b9]">
            {title}
          </p>
          <p className="text-xs text-[#d1ccc4] tabular-nums">
            Фото {safeIndex + 1} из {photos.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр фото"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#171b22] text-white transition-colors hover:border-[#c5a059]/60 hover:text-[#f3e1b9]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main swipeable image stage */}
      <div
        ref={stageRef}
        className="relative mx-auto my-4 flex w-full max-w-4xl flex-1 items-center justify-center overflow-hidden select-none"
        onClick={(event) => event.stopPropagation()}
      >
        <motion.div
          style={{ x: dragX }}
          className="flex h-full w-full items-center justify-center will-change-transform"
        >
          <AnimatePresence
            mode="popLayout"
            initial={false}
            custom={{ direction, reduced: prefersReducedMotion }}
          >
            <motion.img
              key={current.id}
              src={current.src}
              alt={current.alt}
              draggable={false}
              custom={{ direction, reduced: prefersReducedMotion }}
              variants={lightboxSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={
                prefersReducedMotion
                  ? { duration: 0.12 }
                  : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
              }
              className="max-h-[72dvh] w-auto max-w-full rounded-2xl border border-white/12 object-contain shadow-2xl"
            />
          </AnimatePresence>
        </motion.div>

        {photos.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => stepPhoto(-1)}
              aria-label="Предыдущее фото"
              className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9] sm:left-3"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => stepPhoto(1)}
              aria-label="Следующее фото"
              className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9] sm:right-3"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {/* Caption & thumbnail switcher */}
      <div
        className="mx-auto w-full max-w-4xl space-y-3 text-center"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-sm font-medium text-[#f5efe4]">{current.caption}</p>

        {photos.length > 1 ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  setDirection(idx >= safeIndex ? 1 : -1);
                  onIndexChange(idx);
                }}
                aria-label={`Показать фото ${idx + 1}: ${photo.caption}`}
                className={`overflow-hidden rounded-lg border transition-all ${
                  idx === safeIndex
                    ? 'border-[#c5a059] ring-2 ring-[#c5a059]/45'
                    : 'border-white/15 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-11 w-16 object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
