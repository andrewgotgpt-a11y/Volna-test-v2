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
      className={`group flex gap-3 rounded-2xl border bg-[#171b22] p-3 transition-colors duration-150 ${
        isOutOfStock
          ? 'border-white/[0.06] opacity-75'
          : qty > 0
            ? 'border-[#c5a059]/40'
            : 'border-white/[0.08] hover:border-white/[0.15]'
      }`}
    >
      {/* Dish photo (always openable to view full details even when kitchen ordering is locked) */}
      {item.image ? (
        <button
          type="button"
          onClick={() => onOpenDetail(item)}
          aria-label={`Подробнее: ${item.name}`}
          className="shrink-0 overflow-hidden rounded-xl focus-visible:outline-2 focus-visible:outline-[#c5a059]"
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
          className="block w-full text-left focus-visible:outline-2 focus-visible:outline-[#c5a059]"
        >
          {/* Quiet metadata line: tag · weight */}
          {item.tag || item.weight ? (
            <div className="mb-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] leading-tight">
              {item.tag ? (
                <span className="font-medium text-[#c5a059]">{item.tag}</span>
              ) : null}
              {item.tag && item.weight ? (
                <span className="text-white/25" aria-hidden="true">
                  ·
                </span>
              ) : null}
              {item.weight ? (
                <span className="text-white/50 tabular-nums">{item.weight}</span>
              ) : null}
            </div>
          ) : null}

          <h4 className="text-[15px] font-semibold leading-snug text-white/95 transition-colors group-hover:text-[#f3e1b9]">
            {item.name}
          </h4>

          {item.description ? (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/60">
              {item.description}
            </p>
          ) : null}

          {item.nutrition ? (
            <p className="mt-1 text-[11px] text-white/45 tabular-nums">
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
              isOutOfStock ? 'text-white/45 line-through' : 'text-[#f3e1b9]'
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
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.1] bg-[#1c212b] text-white/75 hover:text-[#f3e1b9]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : null}
              <span className="inline-flex min-h-[36px] items-center rounded-xl border border-[#f87171]/30 bg-[#f87171]/10 px-2.5 text-[11px] font-semibold whitespace-nowrap text-[#fca5a5]">
                Нет в наличии
              </span>
            </div>
          ) : isOrderLocked ? (
            qty > 0 ? (
              <div className="flex items-center rounded-xl border border-white/[0.12] bg-[#1c212b]">
                <button
                  type="button"
                  onClick={() => onDecrementKey(singleKey)}
                  aria-label={`Уменьшить: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-white/80 transition-colors hover:text-[#f3e1b9] active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[22px] text-center text-sm font-semibold text-white tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => onLockedOrderAttempt?.()}
                  aria-label={`Кухня принимает заказы с 18:00: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-white/45 transition-colors hover:text-[#c5a059] active:scale-95"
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
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#1c212b]/85 text-white/50 transition-colors duration-150 hover:border-[#c5a059]/45 hover:text-[#c5a059] active:scale-95"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          ) : hasVariants ? (
            <button
              type="button"
              onClick={() => onOpenVariants(item)}
              aria-label={`Выбрать вариант для ${item.name}`}
              className={`flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all duration-150 active:scale-[0.97] ${
                qty > 0
                  ? 'border border-[#c5a059]/45 bg-[#1c212b] text-[#f3e1b9]'
                  : 'border border-[#c5a059]/35 bg-[#1c212b] text-[#f3e1b9] hover:border-[#c5a059]/60 hover:bg-[#232936]'
              }`}
            >
              <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap tabular-nums">
                {qty > 0 ? `В выборе: ${qty}` : 'Выбрать'}
              </span>
            </button>
          ) : qty > 0 ? (
            <div className="flex items-center rounded-xl border border-[#c5a059]/40 bg-[#1c212b]">
              <button
                type="button"
                onClick={() => onDecrementKey(singleKey)}
                aria-label={`Уменьшить: ${item.name}`}
                className="flex h-10 w-10 items-center justify-center text-white/80 transition-colors hover:text-[#f3e1b9] active:scale-95"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-[22px] text-center text-sm font-semibold text-white tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => onAddMenuItem(item)}
                aria-label={`Добавить ещё: ${item.name}`}
                className="flex h-10 w-10 items-center justify-center text-[#f3e1b9] transition-colors hover:text-white active:scale-95"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddMenuItem(item)}
              aria-label={`Добавить в выбор: ${item.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#c5a059]/35 bg-[#1c212b] text-[#f3e1b9] transition-colors duration-150 hover:border-[#c5a059]/70 hover:bg-gradient-to-b hover:from-[#c5a059] hover:to-[#9a7432] hover:text-[#111317] active:scale-95"
            >
              <Plus className="h-4.5 w-4.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
});
