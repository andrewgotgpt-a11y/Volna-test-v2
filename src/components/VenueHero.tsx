import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import {
  ADDRESS,
  CITY_NAME,
  VK_HANDLE,
  VK_URL,
  YANDEX_MAPS_URL,
} from '../config/appConfig';
import { BANQUET_VENUE_GALLERIES, HERO_VENUE_PHOTO } from '../data/venueImages';
import type {
  EventsModalTab,
  VenueEvent,
  WeeklyScheduleDay,
} from '../types/events';

interface VenueHeroProps {
  isDaytimeHookahTariff: boolean;
  events: readonly VenueEvent[];
  todaySchedule: WeeklyScheduleDay;
  onOpenEvents: (tab: EventsModalTab) => void;
}

type HeroSlide =
  | { id: 'brand'; kind: 'brand' }
  | { id: string; kind: 'event'; event: VenueEvent }
  | { id: 'events-placeholder'; kind: 'events-placeholder' }
  | { id: 'schedule'; kind: 'schedule' };

const SWIPE_ACTIVATION_PX = 8;
const SWIPE_TRIGGER_DISTANCE_PX = 42;
const SWIPE_FLICK_DISTANCE_PX = 18;
const SWIPE_FLICK_VELOCITY = 0.3;

const slideVariants = {
  enter: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? 56 : -56,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? -56 : 56,
    opacity: 0,
  }),
};

export function VenueHero({
  isDaytimeHookahTariff,
  events,
  todaySchedule,
  onOpenEvents,
}: VenueHeroProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>(
    {},
  );
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);

  const slides = useMemo<HeroSlide[]>(() => {
    const list: HeroSlide[] = [{ id: 'brand', kind: 'brand' }];
    const featuredEvents = events.slice(0, 3);
    if (featuredEvents.length > 0) {
      for (const ev of featuredEvents) {
        list.push({ id: `event-${ev.id}`, kind: 'event', event: ev });
      }
    } else {
      list.push({ id: 'events-placeholder', kind: 'events-placeholder' });
    }
    list.push({ id: 'schedule', kind: 'schedule' });
    return list;
  }, [events]);

  const safeIndex = Math.max(0, Math.min(slides.length - 1, activeIndex));
  const currentSlide = slides[safeIndex] ?? slides[0];
  const totalSlides = slides.length;

  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, slides.length]);

  const goToIndex = useCallback(
    (nextIndex: number, dir?: 1 | -1) => {
      const wrapped = (nextIndex + totalSlides) % totalSlides;
      dragX.set(0);
      setDirection(dir ?? (wrapped >= safeIndex ? 1 : -1));
      setActiveIndex(wrapped);
    },
    [dragX, safeIndex, totalSlides],
  );

  const stepSlide = useCallback(
    (delta: -1 | 1) => {
      goToIndex(safeIndex + delta, delta);
    },
    [goToIndex, safeIndex],
  );

  useEffect(() => {
    dragX.set(0);
  }, [safeIndex, dragX]);

  // Axis-locked horizontal touch swipe (coexists seamlessly with page vertical scroll)
  useEffect(() => {
    const el = stageRef.current;
    if (!el || totalSlides <= 1) {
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
      if (target?.closest('button, a') || event.touches.length !== 1) {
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

      const clamped = Math.max(-160, Math.min(160, dx));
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
        stepSlide(1);
      } else if (triggerPrev) {
        stepSlide(-1);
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
  }, [dragX, prefersReducedMotion, stepSlide, totalSlides]);

  const facts = [
    '2 этажа и летняя веранда (в сезон)',
    isDaytimeHookahTariff ? 'Кальяны 800 ₽ до 18:00' : 'Кальяны от 800 ₽',
    'Кухня с 18:00',
  ];

  const secondaryVenuePhoto =
    BANQUET_VENUE_GALLERIES.floor2[0]?.src ?? HERO_VENUE_PHOTO.src;

  const activeBackgroundSrc = (() => {
    if (
      currentSlide.kind === 'event' &&
      currentSlide.event.imageUrl &&
      !failedImageIds[currentSlide.event.id]
    ) {
      return currentSlide.event.imageUrl;
    }
    if (currentSlide.kind === 'schedule') {
      return secondaryVenuePhoto;
    }
    return HERO_VENUE_PHOTO.src;
  })();

  const activeBackgroundAlt =
    currentSlide.kind === 'event'
      ? currentSlide.event.title
      : HERO_VENUE_PHOTO.alt;

  return (
    <section
      aria-label="Визитка, афиша и расписание Волна Лаундж"
      className="mx-auto w-full max-w-5xl px-4 pt-3 pb-0.5 sm:px-6 sm:pt-4"
    >
      <div
        ref={stageRef}
        data-theme-lock="dark"
        className="relative overflow-hidden rounded-2xl border border-[#c5a059]/30 bg-[#111317] shadow-[0_14px_34px_rgba(0,0,0,0.32)] select-none"
      >
        {/* Background photography matching active slide */}
        <img
          src={activeBackgroundSrc}
          alt={activeBackgroundAlt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => {
            if (currentSlide.kind === 'event') {
              setFailedImageIds((prev) => ({
                ...prev,
                [currentSlide.event.id]: true,
              }));
            }
          }}
          className="absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-300"
        />

        {/* Atmospheric dark gradient scrim for crisp text legibility in both dark & daylight themes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e1116]/95 via-[#0e1116]/84 to-[#0e1116]/50 sm:via-[#0e1116]/76 sm:to-[#0e1116]/36"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0e1116]/92 via-[#0e1116]/25 to-[#0e1116]/45"
        />

        {/* Top slim Stories-style progress segments */}
        <div
          role="tablist"
          aria-label="Слайды визитки и афиши"
          className="relative z-20 flex gap-1.5 px-4 pt-2.5 sm:px-6"
        >
          {slides.map((slide, idx) => {
            const isActive = idx === safeIndex;
            const slideLabel =
              slide.kind === 'brand'
                ? 'О заведении'
                : slide.kind === 'schedule'
                  ? 'Расписание недели'
                  : slide.kind === 'event'
                    ? slide.event.title
                    : 'Афиша в ВК';
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Слайд ${idx + 1}: ${slideLabel}`}
                onClick={() => goToIndex(idx)}
                className="group flex h-4 flex-1 items-center focus:outline-none"
              >
                <span
                  className={`block h-0.5 w-full rounded-full transition-colors duration-200 ${
                    isActive
                      ? 'bg-[#f3e1b9]'
                      : 'bg-white/25 group-hover:bg-white/45'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Top-right compact prev/next arrows + slide counter */}
        <div className="absolute top-5 right-3 z-20 flex items-center gap-1 sm:top-6 sm:right-5">
          <button
            type="button"
            onClick={() => stepSlide(-1)}
            aria-label="Предыдущий слайд"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#111317]/65 text-white/80 backdrop-blur-xs transition-colors hover:border-[#c5a059]/60 hover:text-[#f3e1b9]"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[28px] text-center text-[11px] font-medium text-[#e7cb90]/90 tabular-nums">
            {safeIndex + 1}/{totalSlides}
          </span>
          <button
            type="button"
            onClick={() => stepSlide(1)}
            aria-label="Следующий слайд"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#111317]/65 text-white/80 backdrop-blur-xs transition-colors hover:border-[#c5a059]/60 hover:text-[#f3e1b9]"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Swipeable slide content */}
        <div className="relative z-10 min-h-[138px] overflow-x-clip px-4 pt-1.5 pb-4 sm:min-h-[144px] sm:px-6 sm:pb-5">
          <motion.div style={{ x: dragX }} className="will-change-transform">
            <AnimatePresence
              mode="popLayout"
              initial={false}
              custom={{ direction, reduced: prefersReducedMotion }}
            >
              <motion.div
                key={currentSlide.id}
                custom={{ direction, reduced: prefersReducedMotion }}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={
                  prefersReducedMotion
                    ? { duration: 0.12 }
                    : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }
                }
              >
                {currentSlide.kind === 'brand' ? (
                  <div>
                    <a
                      href={YANDEX_MAPS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 pr-24 text-[11px] font-medium tracking-[0.06em] text-[#e7cb90] transition-colors hover:text-[#fff6e5] sm:text-xs"
                    >
                      <MapPin
                        className="h-3 w-3 shrink-0 text-[#c8a25a]"
                        aria-hidden="true"
                      />
                      <span>
                        {CITY_NAME} · {ADDRESS} · 18+
                      </span>
                    </a>

                    <h2 className="font-display mt-1 max-w-2xl pr-12 text-balance text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-3xl">
                      Двухэтажный лаундж-бар с кухней от шефа и банкетами
                    </h2>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                      <p className="text-xs leading-relaxed text-[#e6e2da]/90 tabular-nums sm:text-[13px]">
                        {facts.map((fact, index) => (
                          <span key={fact}>
                            {index > 0 ? (
                              <span
                                className="mx-1.5 text-[#c5a059]/75"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            ) : null}
                            <span>{fact}</span>
                          </span>
                        ))}
                      </p>

                      <button
                        type="button"
                        onClick={() => stepSlide(1)}
                        className="inline-flex min-h-[32px] shrink-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:text-white"
                      >
                        <span>
                          {events.length > 0
                            ? `Афиша (${events.length})`
                            : 'Афиша и неделя'}
                        </span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#c5a059]"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                ) : null}

                {currentSlide.kind === 'event' ? (
                  <div>
                    <p className="pr-24 text-[11px] font-medium tracking-[0.06em] text-[#e7cb90] tabular-nums sm:text-xs">
                      Афиша из ВК · {currentSlide.event.dateLabel}
                      {currentSlide.event.tag
                        ? ` · ${currentSlide.event.tag}`
                        : ''}
                    </p>

                    <h2 className="font-display mt-1 max-w-2xl pr-12 text-balance text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-3xl">
                      {currentSlide.event.title}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-relaxed text-[#e6e2da]/90 sm:text-[13px]">
                      {currentSlide.event.summary}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenEvents('events')}
                        className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:text-white"
                      >
                        <span>Подробнее и вся афиша</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#c5a059]"
                          aria-hidden="true"
                        />
                      </button>

                      <a
                        href={currentSlide.event.vkPostUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[32px] items-center gap-1 text-xs font-medium whitespace-nowrap text-[#e6e2da]/80 transition-colors hover:text-[#f3e1b9]"
                      >
                        <span>Пост в ВК</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#c5a059]"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                ) : null}

                {currentSlide.kind === 'events-placeholder' ? (
                  <div>
                    <p className="pr-24 text-[11px] font-medium tracking-[0.06em] text-[#e7cb90] sm:text-xs">
                      Афиша и тусовки · {VK_HANDLE}
                    </p>

                    <h2 className="font-display mt-1 max-w-2xl pr-12 text-balance text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-3xl">
                      Предстоящие вечеринки и события
                    </h2>

                    <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[#e6e2da]/90 sm:text-[13px]">
                      Следите за новостями, анонсами и афишей вечеринок в нашем
                      сообществе ВКонтакте.
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenEvents('events')}
                        className="inline-flex min-h-[32px] items-center gap-1 text-xs font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:text-white"
                      >
                        <span>Открыть афишу</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#c5a059]"
                          aria-hidden="true"
                        />
                      </button>

                      <a
                        href={VK_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[32px] items-center gap-1 text-xs font-medium whitespace-nowrap text-[#e6e2da]/80 transition-colors hover:text-[#f3e1b9]"
                      >
                        <span>Сообщество ВК</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 text-[#c5a059]"
                          aria-hidden="true"
                        />
                      </a>
                    </div>
                  </div>
                ) : null}

                {currentSlide.kind === 'schedule' ? (
                  <div>
                    <p className="pr-24 text-[11px] font-medium tracking-[0.06em] text-[#e7cb90] tabular-nums sm:text-xs">
                      Сегодня · {todaySchedule.dayLabel} · {todaySchedule.hours}
                    </p>

                    <h2 className="font-display mt-1 max-w-2xl pr-12 text-balance text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-3xl">
                      {todaySchedule.title}
                    </h2>

                    <p className="mt-1.5 line-clamp-2 max-w-2xl text-xs leading-relaxed text-[#e6e2da]/90 sm:text-[13px]">
                      {todaySchedule.description}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenEvents('schedule')}
                        className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:text-white"
                      >
                        <CalendarDays
                          className="h-3.5 w-3.5 text-[#c8a25a]"
                          aria-hidden="true"
                        />
                        <span>Расписание на всю неделю</span>
                        <ArrowRight
                          className="h-3.5 w-3.5 text-[#c8a25a]"
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
