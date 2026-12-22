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
          <div className="rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-3.5 py-2.5 text-xs text-[var(--status-closed)]">
            Позиция временно в стоп-листе — уточните наличие у официанта.
          </div>
        ) : null}

        {item.description ? (
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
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
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-[var(--ink-primary)]">
                    {variant.label}
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                    {variant.price.toLocaleString('ru-RU')} ₽
                  </p>
                </div>

                {isOutOfStock ? (
                  <span className="text-xs font-medium text-[var(--status-closed)]">
                    Нет в наличии
                  </span>
                ) : qty > 0 ? (
                  <div className="flex items-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]">
                    <button
                      type="button"
                      onClick={() => cart.decrementKey(key)}
                      aria-label={`Уменьшить ${variant.label}`}
                      className="flex h-11 w-11 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[24px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => cart.addMenuItem(item, variant)}
                      aria-label={`Добавить ${variant.label}`}
                      className="flex h-11 w-11 items-center justify-center text-[var(--accent-gold-strong)] hover:text-[var(--ink-primary)]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => cart.addMenuItem(item, variant)}
                    className="lounge-gold-cta flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.98]"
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
          className="mt-1 flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
        >
          Готово
        </button>
      </div>
    </SheetModal>
  );
}
