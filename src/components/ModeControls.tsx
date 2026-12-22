import {
  ArrowUpRight,
  HeartHandshake,
  LayoutGrid,
  PartyPopper,
  Phone,
  Star,
  UtensilsCrossed,
} from 'lucide-react';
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
      className="mx-auto w-full max-w-5xl px-4 pt-2.5 pb-1.5 sm:px-6 sm:pt-3"
    >
      {/* Familiar mode switcher visible on mobile & desktop */}
      {showModeSwitcher ? (
        <div
          role="tablist"
          aria-label="Режим меню"
          className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shadow-[var(--shadow-card)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'hall'}
            onClick={() => onModeChange('hall')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-all duration-150 ${
              activeMode === 'hall'
                ? 'lounge-gold-cta shadow-sm'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            <UtensilsCrossed className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Меню зала</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeMode === 'banquet'}
            onClick={() => onModeChange('banquet')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold whitespace-nowrap transition-all duration-150 ${
              activeMode === 'banquet'
                ? 'lounge-gold-cta shadow-sm'
                : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            <PartyPopper className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Банкеты и меню</span>
          </button>
        </div>
      ) : null}

      {/* Clean 4 quick action buttons with unified Lucide vector icons */}
      <div
        className={`${
          showModeSwitcher ? 'mt-2.5' : ''
        } grid grid-cols-2 gap-2 sm:grid-cols-4`}
      >
        <button
          type="button"
          onClick={() => onOpenSheet('booking')}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium whitespace-nowrap text-[var(--ink-primary)] shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--border-accent)] hover:bg-[var(--bg-elevated)] active:scale-[0.98] sm:text-[13px]"
        >
          <Phone
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>Бронь</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSheet('review')}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium whitespace-nowrap text-[var(--ink-primary)] shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--border-accent)] hover:bg-[var(--bg-elevated)] active:scale-[0.98] sm:text-[13px]"
        >
          <Star
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>Отзыв −10%</span>
        </button>

        <a
          href={CLOUDTIPS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium whitespace-nowrap text-[var(--ink-primary)] shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--border-accent)] hover:bg-[var(--bg-elevated)] active:scale-[0.98] sm:text-[13px]"
        >
          <HeartHandshake
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>Чаевые</span>
          <ArrowUpRight
            className="h-3 w-3 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
        </a>

        <button
          type="button"
          onClick={() => onOpenSheet('services')}
          className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-xs font-medium whitespace-nowrap text-[var(--ink-primary)] shadow-[var(--shadow-card)] transition-colors duration-150 hover:border-[var(--border-accent)] hover:bg-[var(--bg-elevated)] active:scale-[0.98] sm:text-[13px]"
        >
          <LayoutGrid
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>Сервисы</span>
        </button>
      </div>
    </section>
  );
}
