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
      className={`fixed right-6 bottom-6 z-40 hidden min-h-[48px] items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-xl shadow-black/40 transition-all duration-150 active:scale-[0.98] md:flex ${
        isActive
          ? 'border-[#f3e1b9]/60 bg-gradient-to-b from-[#c5a059] to-[#9a7432] text-[#111317]'
          : 'border-[#c5a059]/35 bg-[#1c212b] text-[#f3e1b9] hover:border-[#c5a059]/60 hover:bg-[#232936]'
      }`}
    >
      <NotebookPen className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
      <span className="whitespace-nowrap">{label}</span>
      <span
        className={`flex min-w-[24px] items-center justify-center rounded-lg px-1.5 py-0.5 text-xs font-bold tabular-nums ${
          isActive
            ? 'bg-[#111317]/20 text-[#111317]'
            : orderCount > 0
              ? 'bg-[#c5a059] text-[#111317]'
              : 'bg-white/[0.08] text-white/80'
        }`}
      >
        {orderCount}
      </span>
    </button>
  );
}
