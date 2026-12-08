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
      className="sheet-panel-enter fixed inset-x-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-[60] mx-auto max-w-md md:bottom-6"
    >
      <div className="flex items-center gap-3 rounded-2xl border border-[#c5a059]/45 bg-[#1c212b]/95 px-3.5 py-3 shadow-2xl shadow-black/60 backdrop-blur-md">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#c5a059]/30 bg-[#171b22] text-[#c5a059]">
          <Lock className="h-4 w-4" aria-hidden="true" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold leading-snug text-[#f3e1b9]">
            Кухня принимает заказы с {kitchenOpensAtLabel} по МСК
          </p>
          <p className="mt-0.5 text-[11px] leading-snug text-white/65">
            Фритюр и десерты доступны уже сейчас
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToFryer}
          className="flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl border border-[#c5a059]/45 bg-[#171b22] px-2.5 text-xs font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:border-[#c5a059] hover:bg-[#232936] active:scale-95"
        >
          <span>Фритюр</span>
          <ArrowRight className="h-3.5 w-3.5 text-[#c5a059]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Скрыть уведомление"
          className="-mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/50 transition-colors hover:bg-white/[0.06] hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
