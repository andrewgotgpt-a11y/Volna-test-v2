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
      className="fixed inset-x-3 bottom-[calc(68px+env(safe-area-inset-bottom))] z-[var(--z-banner)] mx-auto max-w-2xl md:inset-x-6 md:bottom-4"
    >
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-sheet)]/96 px-4 py-3 shadow-[var(--shadow-float)] backdrop-blur-md">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <Cookie
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <p>
              Используем cookie и localStorage для работы блокнота, сметы и
              игровых бонусов (
              <button
                type="button"
                onClick={() => onOpenLegalModal('privacy')}
                className="font-medium text-[var(--accent-gold-strong)] underline decoration-[var(--border-accent)] underline-offset-2 hover:opacity-85"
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
              className="min-h-[40px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium whitespace-nowrap text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] sm:flex-none"
            >
              Только нужные
            </button>
            <button
              type="button"
              onClick={() => onSelectChoice('all')}
              className="lounge-gold-cta min-h-[40px] flex-1 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap transition-opacity active:scale-[0.99] sm:flex-none"
            >
              Принять все
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
