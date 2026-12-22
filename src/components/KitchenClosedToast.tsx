import { ArrowRight, Lock, X } from 'lucide-react';

interface KitchenClosedToastProps {
  visible: boolean;
  kitchenOpensAtLabel: string;
  onJumpToFryer: () => void;
  onDismiss: () => void;
}

export function KitchenClosedToast({
  visible,
  kitchenOpensAtLabel,
  onJumpToFryer,
  onDismiss,
}: KitchenClosedToastProps) {
  if (!visible) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sheet-panel-enter fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-[var(--z-toast)] mx-auto max-w-md md:bottom-6"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-sheet)]/96 px-3.5 py-3 shadow-[var(--shadow-float)] backdrop-blur-md">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold)]">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-snug text-[var(--accent-gold-strong)]">
            Кухня принимает заказы с {kitchenOpensAtLabel} по МСК
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
            Фритюр, бар и десерты доступны уже сейчас
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToFryer}
          className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] px-2.5 text-xs font-semibold whitespace-nowrap text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-surface)] active:scale-95"
        >
          <span>Фритюр</span>
          <ArrowRight
            className="h-3.5 w-3.5 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть уведомление"
          className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
