import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Info, Lock, Minus, Plus } from 'lucide-react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
} from 'motion/react';
import { SheetModal } from '../../components/SheetModal';
import type { MenuItem } from '../../types/menu';
import { buildCartKey, type HallCartApi } from '../cart/useHallCart';
import { MenuImage } from './MenuImage';

interface DishDetailModalProps {
  item: MenuItem | null;
  items?: readonly MenuItem[];
  cart: HallCartApi;
  isOrderLocked?: boolean;
  isOutOfStock?: boolean;
  kitchenOpensAtLabel?: string;
  onLockedOrderAttempt?: () => void;
  onSelectItem?: (item: MenuItem) => void;
  onClose: () => void;
  onOpenVariants: (item: MenuItem) => void;
}

const SWIPE_ACTIVATION_PX = 8;
const SWIPE_TRIGGER_DISTANCE_PX = 48;
const SWIPE_FLICK_DISTANCE_PX = 20;
const SWIPE_FLICK_VELOCITY = 0.32;

const slideVariants = {
  enter: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? 72 : -72,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (custom: { direction: number; reduced: boolean }) => ({
    x: custom.reduced ? 0 : custom.direction > 0 ? -72 : 72,
    opacity: 0,
  }),
};

export function DishDetailModal({
  item,
  items = [],
  cart,
  isOrderLocked = false,
  isOutOfStock = false,
  kitchenOpensAtLabel = '18:00',
  onLockedOrderAttempt,
  onSelectItem,
  onClose,
  onOpenVariants,
}: DishDetailModalProps) {
  const prefersReducedMotion = useReducedMotion() ?? false;
  const [direction, setDirection] = useState<1 | -1>(1);
  const swipeZoneRef = useRef<HTMLDivElement | null>(null);
  const dragX = useMotionValue(0);

  const currentIndex = item
    ? items.findIndex((candidate) => candidate.id === item.id)
    : -1;
  const totalCount = items.length;
  const canNavigate = Boolean(onSelectItem) && currentIndex >= 0 && totalCount > 1;
  const hasPrev = canNavigate && currentIndex > 0;
  const hasNext = canNavigate && currentIndex < totalCount - 1;

  const goToRelative = useCallback(
    (delta: -1 | 1) => {
      if (!onSelectItem || currentIndex < 0) {
        return;
      }
      const nextIndex = currentIndex + delta;
      if (nextIndex < 0 || nextIndex >= items.length) {
        return;
      }
      dragX.set(0);
      setDirection(delta);
      onSelectItem(items[nextIndex]);
    },
    [currentIndex, dragX, items, onSelectItem],
  );

  // Reset drag offset whenever active item changes or modal closes
  useEffect(() => {
    dragX.set(0);
  }, [item?.id, dragX]);

  // Desktop keyboard navigation (ArrowLeft / ArrowRight)
  useEffect(() => {
    if (!item || !canNavigate) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'ArrowLeft' && hasPrev) {
        event.preventDefault();
        goToRelative(-1);
      } else if (event.key === 'ArrowRight' && hasNext) {
        event.preventDefault();
        goToRelative(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, canNavigate, hasPrev, hasNext, goToRelative]);

  // Axis-locked horizontal touch swipe inside modal body (coexists with vertical scroll & pull-down dismiss)
  useEffect(() => {
    const el = swipeZoneRef.current;
    if (!item || !canNavigate || !el) {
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
      if (event.touches.length !== 1) {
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

      const atBoundary = (dx > 0 && !hasPrev) || (dx < 0 && !hasNext);
      const visualOffset = atBoundary
        ? Math.max(-44, Math.min(44, dx * 0.24))
        : Math.max(-180, Math.min(180, dx));

      dragX.set(prefersReducedMotion ? 0 : visualOffset);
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
        hasNext &&
        (currentDeltaX <= -SWIPE_TRIGGER_DISTANCE_PX ||
          (currentDeltaX <= -SWIPE_FLICK_DISTANCE_PX &&
            velocityX <= -SWIPE_FLICK_VELOCITY));

      const triggerPrev =
        hasPrev &&
        (currentDeltaX >= SWIPE_TRIGGER_DISTANCE_PX ||
          (currentDeltaX >= SWIPE_FLICK_DISTANCE_PX &&
            velocityX >= SWIPE_FLICK_VELOCITY));

      if (triggerNext) {
        goToRelative(1);
      } else if (triggerPrev) {
        goToRelative(-1);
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
  }, [
    item,
    canNavigate,
    hasPrev,
    hasNext,
    dragX,
    goToRelative,
    prefersReducedMotion,
  ]);

  if (!item) {
    return null;
  }

  const hasVariants = Boolean(item.variants && item.variants.length > 0);
  const qty = cart.getItemQuantity(item.id);
  const singleKey = buildCartKey(item.id);
  const lineTotal = item.price * Math.max(1, qty);

  const footerContent = isOutOfStock ? (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-[var(--status-closed)]">
          Временно в стоп-листе
        </p>
        <p className="text-sm font-semibold text-[var(--ink-muted)]">
          Нет в наличии
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="flex min-h-[46px] min-w-[120px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
      >
        Закрыть
      </button>
    </div>
  ) : hasVariants ? (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-[var(--ink-muted)]">
          {qty > 0 ? 'В вашем выборе' : 'Выберите вариант выше'}
        </p>
        <p className="text-sm font-semibold text-[var(--accent-gold-strong)] tabular-nums">
          {qty > 0
            ? `${qty} порц.`
            : `от ${Math.min(...(item.variants?.map((v) => v.price) ?? [item.price])).toLocaleString('ru-RU')} ₽`}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="flex min-h-[46px] min-w-[120px] items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-5 text-sm font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] active:scale-[0.99]"
      >
        Готово
      </button>
    </div>
  ) : (
    <div className="flex items-center justify-between gap-3">
      <div className="shrink-0">
        <p className="text-xs text-[var(--ink-muted)]">
          {qty > 1 ? `Итого (${qty} шт.)` : 'Цена'}
        </p>
        <p className="font-display text-3xl font-bold leading-none text-[var(--accent-gold-strong)] tabular-nums">
          {lineTotal.toLocaleString('ru-RU')} ₽
        </p>
      </div>

      {isOrderLocked ? (
        qty > 0 ? (
          <div className="flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => cart.decrementKey(singleKey)}
              aria-label={`Убрать одну порцию: ${item.name}`}
              className="flex h-12 w-12 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[28px] text-center text-base font-semibold text-[var(--ink-primary)] tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onLockedOrderAttempt?.()}
              aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel}`}
              className="flex h-12 w-12 items-center justify-center text-[var(--ink-subtle)] transition-colors hover:text-[var(--accent-gold)]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onLockedOrderAttempt?.()}
            aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel} по МСК`}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-semibold text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] active:scale-[0.99]"
          >
            <Lock
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              Кухня с {kitchenOpensAtLabel}
            </span>
          </button>
        )
      ) : qty > 0 ? (
        <div className="flex items-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)]">
          <button
            type="button"
            onClick={() => cart.decrementKey(singleKey)}
            aria-label={`Убрать одну порцию: ${item.name}`}
            className="flex h-12 w-12 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)] active:scale-95"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[28px] text-center text-base font-semibold text-[var(--ink-primary)] tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => cart.addMenuItem(item)}
            aria-label={`Добавить ещё: ${item.name}`}
            className="flex h-12 w-12 items-center justify-center text-[var(--accent-gold-strong)] transition-colors hover:text-[var(--ink-primary)] active:scale-95"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => {
            if (hasVariants) {
              onOpenVariants(item);
            } else {
              cart.addMenuItem(item);
            }
          }}
          className="lounge-gold-cta flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Добавить в выбор</span>
        </button>
      )}
    </div>
  );

  return (
    <SheetModal
      isOpen={true}
      title={item.name}
      subtitle={
        [item.weight, item.tag].filter(Boolean).join(' · ') || undefined
      }
      scrollResetKey={item.id}
      footer={footerContent}
      onClose={onClose}
    >
      <div ref={swipeZoneRef} className="relative overflow-x-clip">
        {/* Compact prev / next & counter bar for swipe + desktop arrows */}
        {canNavigate ? (
          <div className="mb-3.5 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => goToRelative(-1)}
              aria-label="Предыдущая позиция"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="min-w-0 text-center">
              <p className="text-xs font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                {currentIndex + 1} / {totalCount}
              </p>
              <p className="truncate text-[11px] text-[var(--ink-subtle)]">
                Свайпайте влево или вправо
              </p>
            </div>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => goToRelative(1)}
              aria-label="Следующая позиция"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        <motion.div style={{ x: dragX }} className="will-change-transform">
          <AnimatePresence
            mode="popLayout"
            initial={false}
            custom={{ direction, reduced: prefersReducedMotion }}
          >
            <motion.div
              key={item.id}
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
              className="space-y-4"
            >
              {isOutOfStock ? (
                <div className="rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--status-closed)]">
                  Эта позиция временно находится в стоп-листе. Пожалуйста,
                  уточните актуальное наличие или похожую замену у официанта.
                </div>
              ) : null}

              {item.image ? (
                <div
                  className="pointer-events-none select-none overflow-hidden rounded-xl border border-[var(--border-subtle)]"
                  aria-hidden="false"
                >
                  <MenuImage
                    src={item.image}
                    alt={item.name}
                    compact={false}
                    className={`aspect-[5/4] w-full ${isOutOfStock ? 'grayscale-[45%]' : ''}`}
                  />
                </div>
              ) : null}

              {item.description ? (
                <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {item.description}
                </p>
              ) : null}

              {/* КБЖУ block shown in detail modal */}
              {item.nutrition ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-[var(--accent-gold-strong)]">
                      Пищевая ценность (
                      {item.variants && item.variants.length > 0
                        ? `на ${item.variants[0].label}`
                        : 'на порцию'}
                      )
                    </p>
                    <span className="text-[11px] text-[var(--ink-subtle)]">
                      {item.sectionId === 'bar' ||
                      item.sectionId === 'beer' ||
                      item.sectionId === 'tea-coffee'
                        ? 'КБЖУ'
                        : 'расчётное КБЖУ'}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
                    <div className="rounded-lg bg-[var(--bg-elevated)] px-2 py-2">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {item.nutrition.kcal}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        ккал
                      </p>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] px-2 py-2">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {item.nutrition.protein} г
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        белки
                      </p>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] px-2 py-2">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {item.nutrition.fat} г
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        жиры
                      </p>
                    </div>
                    <div className="rounded-lg bg-[var(--bg-elevated)] px-2 py-2">
                      <p className="text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                        {item.nutrition.carbs} г
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        углеводы
                      </p>
                    </div>
                  </div>
                </div>
              ) : null}

              {item.sectionId !== 'hookah' &&
              item.subCategoryId !== 'snacks-corkage' ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <Info
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <p>
                    <span className="font-medium text-[var(--accent-gold-strong)]">
                      Аллергены и состав:
                    </span>{' '}
                    если у вас есть аллергия или непереносимость отдельных
                    продуктов, сообщите официанту — по возможности изменим
                    состав блюда или уберём нежелательный ингредиент.
                  </p>
                </div>
              ) : null}

              {/* Price variants list if applicable */}
              {hasVariants && item.variants ? (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    Выберите объём или тариф
                  </p>
                  {item.variants.map((variant) => {
                    const vQty = cart.getVariantQuantity(
                      item.id,
                      variant.label,
                    );
                    const vKey = buildCartKey(item.id, variant.label);
                    return (
                      <div
                        key={variant.label}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-[var(--ink-primary)]">
                            {variant.label}
                          </p>
                          <p className="text-xs font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                            {variant.price.toLocaleString('ru-RU')} ₽
                          </p>
                        </div>

                        {isOutOfStock ? (
                          <span className="text-xs font-medium text-[var(--status-closed)]">
                            Нет в наличии
                          </span>
                        ) : isOrderLocked ? (
                          <button
                            type="button"
                            onClick={() => onLockedOrderAttempt?.()}
                            aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel}`}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold)]"
                          >
                            <Lock className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : vQty > 0 ? (
                          <div className="flex items-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]">
                            <button
                              type="button"
                              onClick={() => cart.decrementKey(vKey)}
                              aria-label={`Уменьшить ${item.name} ${variant.label}`}
                              className="flex h-10 w-10 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]"
                            >
                              <Minus className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <span className="min-w-[24px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                              {vQty}
                            </span>
                            <button
                              type="button"
                              onClick={() => cart.addMenuItem(item, variant)}
                              aria-label={`Добавить ${item.name} ${variant.label}`}
                              className="flex h-10 w-10 items-center justify-center text-[var(--accent-gold-strong)] hover:text-[var(--ink-primary)]"
                            >
                              <Plus className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => cart.addMenuItem(item, variant)}
                            className="lounge-gold-cta flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-opacity hover:opacity-95"
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Добавить</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>
    </SheetModal>
  );
}
