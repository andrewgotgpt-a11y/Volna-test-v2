import { NotebookPen } from 'lucide-react';

interface DesktopOrderFabProps {
  orderCount: number;
  isActive: boolean;
  label?: string;
  onClick: () => void;
}

export function DesktopOrderFab({
  orderCount,
  isActive,
  label = 'Мой выбор',
  onClick,
}: DesktopOrderFabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}, выбрано позиций: ${orderCount}`}
      className={`fixed right-6 bottom-6 z-[var(--z-dock)] hidden min-h-[48px] items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-[var(--shadow-float)] transition-all duration-150 active:scale-[0.98] md:flex ${
        isActive
          ? 'lounge-gold-cta border-[var(--border-accent)]'
          : 'border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)] hover:bg-[var(--bg-surface)]'
      }`}
    >
      <NotebookPen className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={`flex min-w-[24px] items-center justify-center rounded-lg px-1.5 py-0.5 text-xs font-bold tabular-nums ${
          isActive
            ? 'bg-black/15 text-[var(--ink-on-gold)]'
            : orderCount > 0
              ? 'lounge-gold-cta'
              : 'bg-[var(--bg-subtle)] text-[var(--ink-secondary)]'
        }`}
      >
        {orderCount}
      </span>
    </button>
  );
}
