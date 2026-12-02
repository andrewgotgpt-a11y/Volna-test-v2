import { Cookie } from 'lucide-react';
import type { CookieConsentChoice, LegalModalType } from '../types/app';

interface CookieBannerProps {
  visible: boolean;
  onSelectChoice: (choice: CookieConsentChoice) => void;
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
}

export function CookieBanner({
  visible,
  onSelectChoice,
  onOpenLegalModal,
}: CookieBannerProps) {
  if (!visible) {
    return null;
  }

  return (
    <aside
      aria-label="Уведомление об использовании cookie"
      className="fixed inset-x-3 bottom-[calc(68px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-2xl md:inset-x-6 md:bottom-4"
    >
      <div className="rounded-2xl border border-white/[0.12] bg-[#171b22]/95 px-3.5 py-3 shadow-2xl shadow-black/70 backdrop-blur-md sm:px-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-white/75">
            <Cookie
              className="mt-0.5 h-4 w-4 shrink-0 text-[#c5a059]"
              aria-hidden="true"
            />
            <p>
              Используем cookie и localStorage для работы блокнота и сметы (
              <button
                type="button"
                onClick={() => onOpenLegalModal('privacy')}
                className="text-[#f3e1b9] underline decoration-[#c5a059]/45 underline-offset-2 hover:text-white"
              >
                152-ФЗ
              </button>
              ).
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectChoice('essential')}
              className="min-h-[40px] flex-1 rounded-xl border border-white/[0.12] bg-[#1c212b] px-3 text-xs font-medium text-white/85 transition-colors hover:border-white/25 hover:text-white sm:flex-none"
            >
              Только нужные
            </button>
            <button
              type="button"
              onClick={() => onSelectChoice('all')}
              className="min-h-[40px] flex-1 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-3.5 text-xs font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99] sm:flex-none"
            >
              Принять все
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
