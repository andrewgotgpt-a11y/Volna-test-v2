import { useState } from 'react';
import {
  Check,
  Copy,
  Lock,
  Minus,
  NotebookPen,
  Plus,
  Trash2,
} from 'lucide-react';
import type { AppMode } from '../../types/app';
import { copyTextToClipboard } from '../../utils/clipboard';
import type { HallCartApi } from './useHallCart';

interface OrderNotepadContentProps {
  activeMode: AppMode;
  cart: HallCartApi;
  isKitchenOpen: boolean;
  onLockedOrderAttempt: () => void;
  onClose: () => void;
}

export function OrderNotepadContent({
  activeMode,
  cart,
  isKitchenOpen,
  onLockedOrderAttempt,
  onClose,
}: OrderNotepadContentProps) {
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleCopy = async () => {
    const text = cart.formatOrderText();
    if (!text) {
      return;
    }
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleClear = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      window.setTimeout(() => setConfirmClear(false), 3500);
      return;
    }
    cart.clearCart();
    setConfirmClear(false);
  };

  if (cart.items.length === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-white/[0.08] bg-[#171b22] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c5a059]/30 bg-[#1c212b] text-[#c5a059]">
            <NotebookPen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-[#f3e1b9]">
            Блокнот пока пуст
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-white/65">
            {activeMode === 'hall'
              ? 'Добавляйте блюда, напитки и паровые коктейли кнопкой «+», чтобы собрать заказ и показать официанту.'
              : 'Здесь будет формироваться расчёт банкетного меню с итоговой суммой и отправкой менеджеру.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          Перейти к меню
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#171b22]">
        {cart.items.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-3 px-3.5 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug text-white/95">
                {item.name}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/55">
                {item.variantLabel ? (
                  <span className="text-[#f3e1b9]/85">{item.variantLabel}</span>
                ) : null}
                {item.note ? <span>{item.note}</span> : null}
                <span className="tabular-nums">
                  {item.price.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-sm font-semibold text-[#f3e1b9] tabular-nums">
                {(item.price * item.quantity).toLocaleString('ru-RU')} ₽
              </span>

              <div className="flex items-center rounded-xl border border-white/[0.1] bg-[#1c212b]">
                <button
                  type="button"
                  onClick={() => cart.decrementKey(item.key)}
                  aria-label={`Уменьшить количество: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-white/80 transition-colors hover:text-[#f3e1b9] active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[24px] text-center text-sm font-semibold text-white tabular-nums">
                  {item.quantity}
                </span>
                {item.sectionId === 'kitchen' && !isKitchenOpen ? (
                  <button
                    type="button"
                    onClick={onLockedOrderAttempt}
                    aria-label={`Кухня принимает заказы с 18:00: ${item.name}`}
                    className="flex h-10 w-10 items-center justify-center text-white/45 transition-colors hover:text-[#c5a059] active:scale-95"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => cart.incrementKey(item.key)}
                    aria-label={`Увеличить количество: ${item.name}`}
                    className="flex h-10 w-10 items-center justify-center text-[#f3e1b9] transition-colors hover:text-white active:scale-95"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Total bar */}
      <div className="flex items-baseline justify-between border-t border-white/[0.08] pt-3.5">
        <div>
          <p className="text-xs text-white/55">Позиций: {cart.totalCount}</p>
          <p className="text-sm font-medium text-white/85">Итого по блокноту</p>
        </div>
        <span className="font-display text-3xl font-bold text-[#f3e1b9] tabular-nums">
          {cart.totalPrice.toLocaleString('ru-RU')} ₽
        </span>
      </div>

      {/* Actions */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleCopy}
          className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Список скопирован</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Скопировать список</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleClear}
          className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors active:scale-[0.99] ${
            confirmClear
              ? 'border-[#f87171]/60 bg-[#f87171]/15 text-[#f87171]'
              : 'border-white/[0.1] bg-[#171b22] text-white/75 hover:border-[#f87171]/40 hover:text-[#f87171]'
          }`}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{confirmClear ? 'Подтвердить очистку' : 'Очистить'}</span>
        </button>
      </div>

      <p className="text-center text-xs text-white/45">
        Блокнот сохранён на вашем устройстве — покажите его официанту при заказе.
      </p>
    </div>
  );
}
