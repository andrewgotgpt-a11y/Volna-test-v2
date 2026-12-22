import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Eye,
  Lock,
  Minus,
  NotebookPen,
  Plus,
  Trash2,
  X,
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
  const [waiterModeOpen, setWaiterModeOpen] = useState(false);

  useEffect(() => {
    if (!waiterModeOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        setWaiterModeOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [waiterModeOpen]);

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
    setWaiterModeOpen(false);
  };

  if (cart.items.length === 0) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold)]">
            <NotebookPen className="h-5 w-5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-[var(--accent-gold-strong)]">
            Блокнот пока пуст
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-muted)]">
            {activeMode === 'hall'
              ? 'Добавляйте блюда, напитки и паровые коктейли кнопкой «+», чтобы собрать заказ и показать официанту.'
              : 'Здесь будет формироваться расчёт банкетного меню с итоговой суммой и отправкой менеджеру.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="lounge-gold-cta flex min-h-[48px] w-full items-center justify-center rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          Перейти к меню
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        {cart.items.map((item) => (
          <div
            key={item.key}
            className="flex items-center justify-between gap-3 px-3.5 py-3"
          >
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug text-[var(--ink-primary)]">
                {item.name}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--ink-muted)]">
                {item.variantLabel ? (
                  <span className="text-[var(--accent-gold-strong)]">
                    {item.variantLabel}
                  </span>
                ) : null}
                {item.note ? <span>{item.note}</span> : null}
                <span className="tabular-nums">
                  {item.price.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-sm font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                {(item.price * item.quantity).toLocaleString('ru-RU')} ₽
              </span>

              <div className="flex items-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)]">
                <button
                  type="button"
                  onClick={() => cart.decrementKey(item.key)}
                  aria-label={`Уменьшить количество: ${item.name}`}
                  className="flex h-10 w-10 items-center justify-center text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)] active:scale-95"
                >
                  <Minus className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[24px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                  {item.quantity}
                </span>
                {item.sectionId === 'kitchen' && !isKitchenOpen ? (
                  <button
                    type="button"
                    onClick={onLockedOrderAttempt}
                    aria-label={`Кухня принимает заказы с 18:00: ${item.name}`}
                    className="flex h-10 w-10 items-center justify-center text-[var(--ink-subtle)] transition-colors hover:text-[var(--accent-gold)] active:scale-95"
                  >
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => cart.incrementKey(item.key)}
                    aria-label={`Увеличить количество: ${item.name}`}
                    className="flex h-10 w-10 items-center justify-center text-[var(--accent-gold-strong)] transition-colors hover:text-[var(--ink-primary)] active:scale-95"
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
      <div className="flex items-baseline justify-between border-t border-[var(--border-subtle)] pt-3.5">
        <div>
          <p className="text-xs text-[var(--ink-muted)]">
            Позиций: {cart.totalCount}
          </p>
          <p className="text-sm font-medium text-[var(--ink-secondary)]">
            Итого по блокноту
          </p>
        </div>
        <span className="font-display text-3xl font-bold text-[var(--accent-gold-strong)] tabular-nums">
          {cart.totalPrice.toLocaleString('ru-RU')} ₽
        </span>
      </div>

      {/* Primary Action: Large high-contrast Waiter Mode */}
      <button
        type="button"
        onClick={() => setWaiterModeOpen(true)}
        className="lounge-gold-cta flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
      >
        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Показать официанту крупно</span>
      </button>

      {/* Secondary Actions */}
      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={handleCopy}
          className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] active:scale-[0.99]"
        >
          {copied ? (
            <>
              <Check
                className="h-4 w-4 shrink-0 text-[var(--status-open)]"
                aria-hidden="true"
              />
              <span>Список скопирован</span>
            </>
          ) : (
            <>
              <Copy
                className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Скопировать список</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleClear}
          className={`flex min-h-[46px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors active:scale-[0.99] ${
            confirmClear
              ? 'border-[var(--status-closed)] bg-[var(--status-closed-bg)] text-[var(--status-closed)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--status-closed)] hover:text-[var(--status-closed)]'
          }`}
        >
          <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{confirmClear ? 'Подтвердить очистку' : 'Очистить'}</span>
        </button>
      </div>

      <p className="text-center text-xs text-[var(--ink-subtle)]">
        Блокнот сохранён на вашем устройстве — покажите его официанту при
        заказе.
      </p>

      {/* Fullscreen High-Contrast "Show to Waiter" Overlay */}
      {waiterModeOpen
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Заказ для официанта крупным шрифтом"
              data-theme-lock="dark"
              className="fixed inset-0 z-[var(--z-waiter)] flex flex-col bg-[#0b0d12] text-white"
            >
              {/* Top header */}
              <div className="flex items-center justify-between gap-3 border-b border-white/12 px-5 py-4 sm:px-8">
                <div>
                  <p className="text-xs font-semibold tracking-[0.08em] text-[#e7cb90] uppercase">
                    Волна Лаундж · Для официанта
                  </p>
                  <h2 className="font-display mt-0.5 text-3xl font-bold text-[#fff6e5]">
                    Ваш заказ ({cart.totalCount} шт.)
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setWaiterModeOpen(false)}
                  aria-label="Закрыть режим для официанта"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-[#171b22] text-white transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
                >
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>

              {/* Scrollable large-print order list */}
              <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
                <ol className="mx-auto max-w-2xl divide-y divide-white/12 rounded-2xl border border-white/12 bg-[#141820]">
                  {cart.items.map((item, idx) => (
                    <li
                      key={item.key}
                      className="flex items-start justify-between gap-4 px-5 py-4 sm:px-6 sm:py-5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xl font-bold leading-snug text-white sm:text-2xl">
                          <span className="mr-2 text-[#c5a059] tabular-nums">
                            {idx + 1}.
                          </span>
                          {item.name}
                        </p>
                        {item.variantLabel || item.note ? (
                          <p className="mt-1 text-base font-medium text-[#f3e1b9] sm:text-lg">
                            {[item.variantLabel, item.note]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="rounded-xl border border-[#c5a059]/60 bg-[#c5a059]/18 px-3.5 py-1 text-2xl font-extrabold text-[#fff6e5] tabular-nums sm:text-3xl">
                          × {item.quantity}
                        </span>
                        <span className="text-sm font-medium text-white/65 tabular-nums">
                          {(item.price * item.quantity).toLocaleString('ru-RU')}{' '}
                          ₽
                        </span>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Sticky bottom total + return CTA */}
              <div className="border-t border-white/12 bg-[#111317] px-5 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-8">
                <div className="mx-auto flex max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-baseline justify-between gap-4 sm:block">
                    <span className="text-sm font-medium text-white/70">
                      Итого ориентировочно:
                    </span>
                    <p className="font-display text-4xl font-bold text-[#f3e1b9] tabular-nums">
                      {cart.totalPrice.toLocaleString('ru-RU')} ₽
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setWaiterModeOpen(false)}
                    className="flex min-h-[52px] items-center justify-center rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-6 text-base font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
                  >
                    Вернуться к блокноту
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
