import { Lock, Minus, Plus } from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import type { MenuItem } from '../../types/menu';
import { buildCartKey, type HallCartApi } from '../cart/useHallCart';
import { MenuImage } from './MenuImage';

interface DishDetailModalProps {
  item: MenuItem | null;
  cart: HallCartApi;
  isOrderLocked?: boolean;
  isOutOfStock?: boolean;
  kitchenOpensAtLabel?: string;
  onLockedOrderAttempt?: () => void;
  onClose: () => void;
  onOpenVariants: (item: MenuItem) => void;
}

export function DishDetailModal({
  item,
  cart,
  isOrderLocked = false,
  isOutOfStock = false,
  kitchenOpensAtLabel = '18:00',
  onLockedOrderAttempt,
  onClose,
  onOpenVariants,
}: DishDetailModalProps) {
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
        <p className="text-xs text-[#fca5a5]">Временно в стоп-листе</p>
        <p className="text-sm font-semibold text-white/60">Нет в наличии</p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="flex min-h-[46px] min-w-[120px] items-center justify-center rounded-xl border border-white/[0.12] bg-[#171b22] px-5 text-sm font-semibold text-white/85 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
      >
        Закрыть
      </button>
    </div>
  ) : hasVariants ? (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-xs text-white/50">
          {qty > 0 ? 'В вашем выборе' : 'Выберите вариант выше'}
        </p>
        <p className="text-sm font-semibold text-[#f3e1b9] tabular-nums">
          {qty > 0
            ? `${qty} порц.`
            : `от ${Math.min(...(item.variants?.map((v) => v.price) ?? [item.price])).toLocaleString('ru-RU')} ₽`}
        </p>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="flex min-h-[46px] min-w-[120px] items-center justify-center rounded-xl border border-[#c5a059]/45 bg-[#171b22] px-5 text-sm font-semibold text-[#f3e1b9] transition-colors hover:border-[#c5a059] hover:bg-[#232936] active:scale-[0.99]"
      >
        Готово
      </button>
    </div>
  ) : (
    <div className="flex items-center justify-between gap-3">
      <div className="shrink-0">
        <p className="text-xs text-white/50">
          {qty > 1 ? `Итого (${qty} шт.)` : 'Цена'}
        </p>
        <p className="font-display text-3xl font-bold leading-none text-[#f3e1b9] tabular-nums">
          {lineTotal.toLocaleString('ru-RU')} ₽
        </p>
      </div>

      {isOrderLocked ? (
        qty > 0 ? (
          <div className="flex items-center rounded-xl border border-white/[0.12] bg-[#171b22]">
            <button
              type="button"
              onClick={() => cart.decrementKey(singleKey)}
              aria-label={`Убрать одну порцию: ${item.name}`}
              className="flex h-12 w-12 items-center justify-center text-white/85 hover:text-[#f3e1b9]"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span className="min-w-[28px] text-center text-base font-semibold text-white tabular-nums">
              {qty}
            </span>
            <button
              type="button"
              onClick={() => onLockedOrderAttempt?.()}
              aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel}`}
              className="flex h-12 w-12 items-center justify-center text-white/45 transition-colors hover:text-[#c5a059]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onLockedOrderAttempt?.()}
            aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel} по МСК`}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-white/[0.12] bg-[#171b22] px-4 text-sm font-semibold text-white/65 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9] active:scale-[0.99]"
          >
            <Lock className="h-4 w-4 shrink-0 text-[#c5a059]" aria-hidden="true" />
            <span className="whitespace-nowrap">
              Кухня с {kitchenOpensAtLabel}
            </span>
          </button>
        )
      ) : qty > 0 ? (
        <div className="flex items-center rounded-xl border border-[#c5a059]/45 bg-[#171b22]">
          <button
            type="button"
            onClick={() => cart.decrementKey(singleKey)}
            aria-label={`Убрать одну порцию: ${item.name}`}
            className="flex h-12 w-12 items-center justify-center text-white/85 transition-colors hover:text-[#f3e1b9] active:scale-95"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="min-w-[28px] text-center text-base font-semibold text-white tabular-nums">
            {qty}
          </span>
          <button
            type="button"
            onClick={() => cart.addMenuItem(item)}
            aria-label={`Добавить ещё: ${item.name}`}
            className="flex h-12 w-12 items-center justify-center text-[#f3e1b9] transition-colors hover:text-white active:scale-95"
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
          className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-5 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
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
      footer={footerContent}
      onClose={onClose}
    >
      <div className="space-y-4">
        {isOutOfStock ? (
          <div className="rounded-xl border border-[#f87171]/35 bg-[#f87171]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#fca5a5]">
            Эта позиция временно находится в стоп-листе. Пожалуйста, уточните
            актуальное наличие или похожую замену у официанта.
          </div>
        ) : null}

        {item.image ? (
          <div
            className="pointer-events-none select-none overflow-hidden rounded-xl border border-white/[0.08]"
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
          <p className="text-sm leading-relaxed text-white/80">
            {item.description}
          </p>
        ) : null}

        {/* КБЖУ block shown only in detail modal */}
        {item.nutrition ? (
          <div className="rounded-xl border border-white/[0.08] bg-[#171b22] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#f3e1b9]">
                Пищевая ценность (на порцию)
              </p>
              <span className="text-[11px] text-white/45">расчётное КБЖУ</span>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-2 text-center">
              <div className="rounded-lg bg-[#1c212b] px-2 py-2">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {item.nutrition.kcal}
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">ккал</p>
              </div>
              <div className="rounded-lg bg-[#1c212b] px-2 py-2">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {item.nutrition.protein} г
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">белки</p>
              </div>
              <div className="rounded-lg bg-[#1c212b] px-2 py-2">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {item.nutrition.fat} г
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">жиры</p>
              </div>
              <div className="rounded-lg bg-[#1c212b] px-2 py-2">
                <p className="text-sm font-semibold text-white tabular-nums">
                  {item.nutrition.carbs} г
                </p>
                <p className="mt-0.5 text-[11px] text-white/50">углеводы</p>
              </div>
            </div>
          </div>
        ) : null}

        {/* Price variants list if applicable */}
        {hasVariants && item.variants ? (
          <div className="space-y-2">
            <p className="text-xs font-medium text-white/55">
              Выберите объём или тариф
            </p>
            {item.variants.map((variant) => {
              const vQty = cart.getVariantQuantity(item.id, variant.label);
              const vKey = buildCartKey(item.id, variant.label);
              return (
                <div
                  key={variant.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#171b22] px-3.5 py-2.5"
                >
                  <div>
                    <p className="text-sm font-medium text-white/90">
                      {variant.label}
                    </p>
                    <p className="text-xs font-semibold text-[#f3e1b9] tabular-nums">
                      {variant.price.toLocaleString('ru-RU')} ₽
                    </p>
                  </div>

                  {isOutOfStock ? (
                    <span className="text-xs font-medium text-[#fca5a5]">
                      Нет в наличии
                    </span>
                  ) : isOrderLocked ? (
                    <button
                      type="button"
                      onClick={() => onLockedOrderAttempt?.()}
                      aria-label={`Кухня принимает заказы с ${kitchenOpensAtLabel}`}
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#1c212b] text-white/50 transition-colors hover:border-[#c5a059]/45 hover:text-[#c5a059]"
                    >
                      <Lock className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : vQty > 0 ? (
                    <div className="flex items-center rounded-xl border border-[#c5a059]/35 bg-[#1c212b]">
                      <button
                        type="button"
                        onClick={() => cart.decrementKey(vKey)}
                        aria-label={`Уменьшить ${item.name} ${variant.label}`}
                        className="flex h-10 w-10 items-center justify-center text-white/80 hover:text-[#f3e1b9]"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[24px] text-center text-sm font-semibold text-white tabular-nums">
                        {vQty}
                      </span>
                      <button
                        type="button"
                        onClick={() => cart.addMenuItem(item, variant)}
                        aria-label={`Добавить ${item.name} ${variant.label}`}
                        className="flex h-10 w-10 items-center justify-center text-[#f3e1b9] hover:text-white"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => cart.addMenuItem(item, variant)}
                      className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-3.5 text-xs font-semibold text-[#111317] transition-opacity hover:opacity-95"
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
      </div>
    </SheetModal>
  );
}
