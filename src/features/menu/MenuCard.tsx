import { memo } from 'react';
import { Lock, Minus, Plus } from 'lucide-react';
import type { MenuItem } from '../../types/menu';
import { buildCartKey } from '../cart/useHallCart';
import { MenuImage } from './MenuImage';

interface MenuCardProps {
  item: MenuItem;
  qty: number;
  isOrderLocked?: boolean;
  isOutOfStock?: boolean;
  onLockedOrderAttempt?: () => void;
  onAddMenuItem: (item: MenuItem) => void;
  onDecrementKey: (key: string) => void;
  onOpenDetail: (item: MenuItem) => void;
  onOpenVariants: (item: MenuItem) => void;
}

function formatPriceDisplay(item: MenuItem): string {
  if (item.variants && item.variants.length > 0) {
    return `${item.variants.map((v) => v.price).join(' / ')} ₽`;
  }
  return `${item.price.toLocaleString('ru-RU')} ₽`;
}

export const MenuCard = memo(function MenuCard({
  item,
  qty,
  isOrderLocked = false,
  isOutOfStock = false,
  onLockedOrderAttempt,
  onAddMenuItem,
  onDecrementKey,
  onOpenDetail,
  onOpenVariants,
}: MenuCardProps) {
  const hasVariants = Boolean(item.variants && item.variants.length > 0);
  const singleKey = buildCartKey(item.id);
  const priceText = formatPriceDisplay(item);

  return (
    <article
      className={`group flex gap-3 rounded-2xl border bg-[var(--bg-surface)] p-3.5 transition-colors duration-150 ${
        isOutOfStock
          ? 'border-[var(--border-subtle)] opacity-75'
          : qty > 0
            ? 'border-[var(--border-accent)]'
            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Dish photo */}
      {item.image ? (
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          aria-label={`Подробнее: ${item.name}`}
          className="shrink-0 overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
        >
          <MenuImage
            src={item.image}
            alt={item.name}
            className={`h-[88px] w-[88px] rounded-xl sm:h-24 sm:w-24 ${
              isOutOfStock ? 'grayscale-[45%]' : ''
            }`}
          />
        </button>
      ) : null}

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
        >
          {/* Quiet metadata line: tag · weight */}
          {item.tag || item.weight ? (
            <div className="mb-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] leading-tight">
              {item.tag ? (
                <span className="font-semibold text-[var(--accent-gold)]">
                  {item.tag}
                </span>
              ) : null}
              {item.tag && item.weight ? (
                <span className="text-[var(--ink-subtle)]" aria-hidden="true">
                  ·
                </span>
              ) : null}
              {item.weight ? (
                <span className="text-[var(--ink-muted)] tabular-nums">
                  {item.weight}
                </span>
              ) : null}
            </div>
          ) : null}

          <h4 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)] transition-colors group-hover:text-[var(--accent-gold-strong)]">
            {item.name}
          </h4>

          {item.description ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--ink-muted)]">
              {item.description}
            </p>
          ) : null}

          {item.nutrition ? (
            <p className="mt-1 text-[11px] text-[var(--ink-subtle)] tabular-nums">
              {item.nutrition.kcal} ккал · Б {item.nutrition.protein} · Ж{' '}
              {item.nutrition.fat} · У {item.nutrition.carbs}
              {item.variants && item.variants.length > 0
                ? ` (${item.variants[0].label})`
                : ''}
            </p>
          ) : null}
        </button>

        {/* Bottom bar: price + action */}
        <div className="flex items-center justify-between gap-2 pt-0.5">
          <span
            className={`text-[15px] font-bold tabular-nums ${
              isOutOfStock
                ? 'text-[var(--ink-subtle)] line-through'
                : 'text-[var(--accent-gold-strong)]'
            }`}
          >
            {priceText}
          </span>

          {isOutOfStock ? (
            <div className="flex items-center gap-1.5">
              {qty > 0 ? (
                <button
                  type="button"
                  onClick={() => onDecrementKey(singleKey)}
                  aria-label={`Убрать из блокнота: ${item.name}`}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <span className="inline-flex min-h-[36px] items-center rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-2.5 text-[11px] font-semibold whitespace-nowrap text-[var(--status-closed)]">
                Нет в наличии
              </span>
            </div>
          ) : isOrderLocked ? (
            qty > 0 ? (
              <div className="flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  onClick={() => onDecrementKey(singleKey)}
                  aria-label={`Уменьшить: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)] active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[22px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => onLockedOrderAttempt?.()}
                  aria-label={`Кухня принимает заказы с 18:00: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-[var(--ink-subtle)] transition-colors hover:text-[var(--accent-gold)] active:scale-95"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onLockedOrderAttempt?.()}
                aria-label={`Кухня принимает заказы с 18:00: ${item.name}`}
                title="Кухня принимает заказы с 18:00 по МСК"
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] transition-colors duration-150 hover:border-[var(--border-accent)] hover:text-[var(--accent-gold)] active:scale-95"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          ) : hasVariants ? (
            <button
              type="button"
              onClick={() => onOpenVariants(item)}
              aria-label={`Выбрать вариант для ${item.name}`}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.97] ${
                qty > 0
                  ? 'border-[var(--border-accent)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                  : 'border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)] hover:bg-[var(--bg-accent-soft)]'
              }`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap tabular-nums">
                {qty > 0 ? `В выборе: ${qty}` : 'Выбрать'}
              </span>
            </button>
          ) : qty > 0 ? (
            <div className="flex items-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]">
              <button
                type="button"
                onClick={() => onDecrementKey(singleKey)}
                aria-label={`Уменьшить: ${item.name}`}
                className="flex h-10 w-10 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)] active:scale-95"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[22px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => onAddMenuItem(item)}
                aria-label={`Добавить ещё: ${item.name}`}
                className="flex h-10 w-10 items-center justify-center text-[var(--accent-gold-strong)] transition-colors hover:text-[var(--ink-primary)] active:scale-95"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddMenuItem(item)}
              aria-label={`Добавить в выбор: ${item.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)] transition-colors duration-150 hover:bg-[var(--accent-gold)] hover:text-[var(--ink-on-gold)] active:scale-95"
            >
              <Plus className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
