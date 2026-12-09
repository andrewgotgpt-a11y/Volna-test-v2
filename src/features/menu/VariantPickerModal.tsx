import { Minus, Plus } from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import type { MenuItem } from '../../types/menu';
import { buildCartKey, type HallCartApi } from '../cart/useHallCart';

interface VariantPickerModalProps {
  item: MenuItem | null;
  cart: HallCartApi;
  isOutOfStock?: boolean;
  onClose: () => void;
}

export function VariantPickerModal({
  item,
  cart,
  isOutOfStock = false,
  onClose,
}: VariantPickerModalProps) {
  if (!item || !item.variants || item.variants.length === 0) {
    return null;
  }

  return (
    <SheetModal
      isOpen={true}
      title={item.name}
      subtitle="Выберите объём или тариф для точного расчёта"
      onClose={onClose}
    >
      <div className="space-y-3">
        {isOutOfStock ? (
          <div className="rounded-xl border border-[#f87171]/35 bg-[#f87171]/10 px-3.5 py-2.5 text-xs text-[#fca5a5]">
            Позиция временно в стоп-листе — уточните наличие у официанта.
          </div>
        ) : null}

        {item.description ? (
          <p className="text-xs leading-relaxed text-white/60">
            {item.description}
          </p>
        ) : null}

        <div className="space-y-2">
          {item.variants.map((variant) => {
            const qty = cart.getVariantQuantity(item.id, variant.label);
            const key = buildCartKey(item.id, variant.label);

            return (
              <div
                key={variant.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#171b22] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-white/95">
                    {variant.label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#f3e1b9] tabular-nums">
                    {variant.price.toLocaleString('ru-RU')} ₽
                  </p>
                </div>

                {isOutOfStock ? (
                  <span className="text-xs font-medium text-[#fca5a5]">
                    Нет в наличии
                  </span>
                ) : qty > 0 ? (
                  <div className="flex items-center rounded-xl border border-[#c5a059]/40 bg-[#1c212b]">
                    <button
                      type="button"
                      onClick={() => cart.decrementKey(key)}
                      aria-label={`Уменьшить ${variant.label}`}
                      className="flex h-11 w-11 items-center justify-center text-white/80 hover:text-[#f3e1b9]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[24px] text-center text-sm font-semibold text-white tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => cart.addMenuItem(item, variant)}
                      aria-label={`Добавить ${variant.label}`}
                      className="flex h-11 w-11 items-center justify-center text-[#f3e1b9] hover:text-white"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => cart.addMenuItem(item, variant)}
                    className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.98]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Выбрать</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] text-sm font-medium text-white/85 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
        >
          Готово
        </button>
      </div>
    </SheetModal>
  );
}
