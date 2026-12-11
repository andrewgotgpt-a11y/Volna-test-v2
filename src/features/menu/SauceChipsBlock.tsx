import { Minus, Plus } from 'lucide-react';
import type { MenuItem } from '../../types/menu';
import { buildCartKey, type HallCartApi } from '../cart/useHallCart';

interface SauceChipsBlockProps {
  sauces: readonly MenuItem[];
  cart: HallCartApi;
}

export function SauceChipsBlock({ sauces, cart }: SauceChipsBlockProps) {
  if (sauces.length === 0) {
    return null;
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#c5a059]/25 bg-[#171b22] p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-[#f3e1b9]">
            Фирменные соусы на выбор
          </h4>
          <p className="mt-0.5 text-xs text-white/55">
            Порция 40 г · нажмите на соус, чтобы добавить (КБЖУ в таблице)
          </p>
        </div>
        <span className="text-sm font-bold text-[#c5a059] tabular-nums">
          60 ₽
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {sauces.map((sauce) => {
          const qty = cart.getItemQuantity(sauce.id);
          const key = buildCartKey(sauce.id);
          const shortName = sauce.name.replace(/^Соус\s+/i, '');
          const displayLabel =
            shortName.charAt(0).toUpperCase() + shortName.slice(1);

          if (qty > 0) {
            return (
              <div
                key={sauce.id}
                className="inline-flex min-h-[40px] items-center rounded-xl border border-[#c5a059]/50 bg-[#1c212b] pl-3 pr-1 text-xs font-medium text-[#f3e1b9]"
              >
                <span className="mr-1.5 whitespace-nowrap">{displayLabel}</span>
                <button
                  type="button"
                  onClick={() => cart.decrementKey(key)}
                  aria-label={`Убрать ${sauce.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/[0.06] hover:text-white"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-[18px] text-center font-semibold text-white tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => cart.addMenuItem(sauce)}
                  aria-label={`Добавить ещё ${sauce.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#f3e1b9] hover:bg-white/[0.06]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            );
          }

          return (
            <button
              type="button"
              key={sauce.id}
              onClick={() => cart.addMenuItem(sauce)}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#1c212b] px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9] active:scale-[0.98]"
            >
              <span className="whitespace-nowrap">{displayLabel}</span>
              <Plus
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
