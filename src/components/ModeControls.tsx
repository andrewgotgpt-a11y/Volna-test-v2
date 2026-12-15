import { ArrowUpRight } from 'lucide-react';
import { CLOUDTIPS_URL } from '../config/appConfig';
import type { ActiveSheet, AppMode, VkAppModule } from '../types/app';

interface ModeControlsProps {
  activeMode: AppMode;
  vkModule: VkAppModule;
  onModeChange: (mode: AppMode) => void;
  onOpenSheet: (sheet: Exclude<ActiveSheet, null>) => void;
}

export function ModeControls({
  activeMode,
  vkModule,
  onModeChange,
  onOpenSheet,
}: ModeControlsProps) {
  // Dedicated VK Banquet Mini App uses its own contextual navigation bar
  if (vkModule === 'vk-banquet') {
    return null;
  }

  const showModeSwitcher = vkModule === 'web';

  return (
    <section
      aria-label="Переключение режима и быстрые действия"
      className="mx-auto w-full max-w-5xl px-4 pt-3 pb-2 sm:px-6 sm:pt-3.5"
    >
      {/* Primary 2-tab mode switcher (visible on full website, hidden inside dedicated VK Menu Mini App) */}
      {showModeSwitcher ? (
        <div
          role="tablist"
          aria-label="Режим меню"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/[0.08] bg-[#171b22] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'hall'}
            onClick={() => onModeChange('hall')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-all duration-150 sm:text-sm ${
              activeMode === 'hall'
                ? 'bg-gradient-to-b from-[#c5a059] to-[#9a7432] text-[#111317] shadow-sm'
                : 'text-white/75 hover:bg-white/[0.04] hover:text-[#f3e1b9]'
            }`}
          >
            <span aria-hidden="true">🍽</span>
            <span>Меню зала</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'banquet'}
            onClick={() => onModeChange('banquet')}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-all duration-150 sm:text-sm ${
              activeMode === 'banquet'
                ? 'bg-gradient-to-b from-[#c5a059] to-[#9a7432] text-[#111317] shadow-sm'
                : 'text-white/75 hover:bg-white/[0.04] hover:text-[#f3e1b9]'
            }`}
          >
            <span aria-hidden="true">🎉</span>
            <span>Банкеты и меню</span>
          </button>
        </div>
      ) : null}

      {/* 4 prominent main-screen actions including direct Tips for the team */}
      <div
        className={`${showModeSwitcher ? 'mt-2.5' : ''} grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5`}
      >
        <button
          type="button"
          onClick={() => onOpenSheet('booking')}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#171b22] px-2.5 text-[12.5px] font-medium whitespace-nowrap text-white/90 transition-colors duration-150 hover:border-[#c5a059]/35 hover:bg-[#1c212b] hover:text-[#f3e1b9] active:scale-[0.98] sm:px-3 sm:text-sm"
        >
          <span aria-hidden="true">📞</span>
          <span>Бронь</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSheet('review')}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c5a059]/35 bg-[#1c212b] px-2.5 text-[12.5px] font-medium whitespace-nowrap text-[#f3e1b9] transition-colors duration-150 hover:border-[#c5a059]/60 hover:bg-[#232936] active:scale-[0.98] sm:px-3 sm:text-sm"
        >
          <span aria-hidden="true">⭐</span>
          <span>Отзыв = −10%</span>
        </button>

        <a
          href={CLOUDTIPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c5a059]/45 bg-[#c5a059]/12 px-2.5 text-[12.5px] font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors duration-150 hover:border-[#c5a059]/75 hover:bg-[#c5a059]/20 active:scale-[0.98] sm:px-3 sm:text-sm"
        >
          <span aria-hidden="true">💛</span>
          <span>Чаевые команде</span>
          <ArrowUpRight
            className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
            aria-hidden="true"
          />
        </a>

        <button
          type="button"
          onClick={() => onOpenSheet('services')}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-[#171b22] px-2.5 text-[12.5px] font-medium whitespace-nowrap text-white/90 transition-colors duration-150 hover:border-[#c5a059]/35 hover:bg-[#1c212b] hover:text-[#f3e1b9] active:scale-[0.98] sm:px-3 sm:text-sm"
        >
          <span aria-hidden="true">☰</span>
          <span>Сервисы</span>
        </button>
      </div>
    </section>
  );
}
