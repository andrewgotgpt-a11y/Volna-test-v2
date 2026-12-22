import {
  Building2,
  Check,
  LayoutGrid,
  NotebookPen,
  PartyPopper,
  Share2,
  UtensilsCrossed,
} from 'lucide-react';
import type { ActiveSheet, AppMode, VkAppModule } from '../types/app';
import type { BanquetTab } from '../types/banquet';

interface BottomDockProps {
  activeMode: AppMode;
  vkModule: VkAppModule;
  banquetTab: BanquetTab;
  activeSheet: ActiveSheet;
  orderCount: number;
  shareCopied?: boolean;
  onSelectMode: (mode: AppMode) => void;
  onSelectBanquetTab: (tab: BanquetTab) => void;
  onOpenSheet: (sheet: Exclude<ActiveSheet, null>) => void;
  onShareClick: () => void;
}

export function BottomDock({
  activeMode,
  vkModule,
  banquetTab,
  activeSheet,
  orderCount,
  shareCopied = false,
  onSelectMode,
  onSelectBanquetTab,
  onOpenSheet,
  onShareClick,
}: BottomDockProps) {
  const isHallActive = activeMode === 'hall' && activeSheet === null;
  const isBanquetActive = activeMode === 'banquet' && activeSheet === null;
  const isSectionsActive = activeSheet === 'sections';
  const isOrderActive = activeSheet === 'order';

  const tabClass = (active: boolean) =>
    `flex min-h-[44px] flex-col items-center justify-center gap-1 px-1 transition-colors duration-150 ${
      active
        ? 'text-[var(--accent-gold-strong)]'
        : 'text-[var(--ink-muted)] active:text-[var(--ink-primary)]'
    }`;

  if (vkModule === 'vk-banquet') {
    const isVenueActive = isBanquetActive && banquetTab === 'venue';
    const isBanquetMenuActive = isBanquetActive && banquetTab === 'menu';

    return (
      <nav
        aria-label="Навигация банкетного калькулятора"
        className="pb-safe fixed inset-x-0 bottom-0 z-[var(--z-dock)] border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-frosted)] backdrop-blur-md md:hidden"
      >
        <div className="grid h-[58px] grid-cols-4 items-stretch">
          <button
            type="button"
            onClick={() => onSelectBanquetTab('venue')}
            className={tabClass(isVenueActive)}
          >
            <Building2 className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              Площадка
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectBanquetTab('menu')}
            className={tabClass(isBanquetMenuActive)}
          >
            <UtensilsCrossed className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              Меню
            </span>
          </button>

          <button
            type="button"
            onClick={onShareClick}
            className={tabClass(shareCopied)}
          >
            {shareCopied ? (
              <Check
                className="h-[19px] w-[19px] text-[var(--status-open)]"
                aria-hidden="true"
              />
            ) : (
              <Share2 className="h-[19px] w-[19px]" aria-hidden="true" />
            )}
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              {shareCopied ? 'Готово' : 'Поделиться'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onOpenSheet('order')}
            aria-label={`Смета банкета, блюд: ${orderCount}`}
            className={tabClass(isOrderActive)}
          >
            <span className="relative flex items-center justify-center">
              <NotebookPen className="h-[19px] w-[19px]" aria-hidden="true" />
              <span
                className={`absolute -top-1.5 -right-3 flex min-w-[17px] items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                  orderCount > 0
                    ? 'lounge-gold-cta'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                }`}
              >
                {orderCount}
              </span>
            </span>
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              Смета
            </span>
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Мобильная навигация"
      className="pb-safe fixed inset-x-0 bottom-0 z-[var(--z-dock)] border-t border-[var(--border-subtle)] bg-[var(--bg-canvas-frosted)] backdrop-blur-md md:hidden"
    >
      <div className="grid h-[58px] grid-cols-4 items-stretch">
        <button
          type="button"
          onClick={() => onSelectMode('hall')}
          className={tabClass(isHallActive)}
        >
          <UtensilsCrossed className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
            Меню
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenSheet('sections')}
          className={tabClass(isSectionsActive)}
        >
          <LayoutGrid className="h-[19px] w-[19px]" aria-hidden="true" />
          <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
            Разделы
          </span>
        </button>

        {vkModule === 'vk-menu' ? (
          <button
            type="button"
            onClick={onShareClick}
            className={tabClass(shareCopied)}
          >
            {shareCopied ? (
              <Check
                className="h-[19px] w-[19px] text-[var(--status-open)]"
                aria-hidden="true"
              />
            ) : (
              <Share2 className="h-[19px] w-[19px]" aria-hidden="true" />
            )}
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              {shareCopied ? 'Готово' : 'Поделиться'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectMode('banquet')}
            className={tabClass(isBanquetActive)}
          >
            <PartyPopper className="h-[19px] w-[19px]" aria-hidden="true" />
            <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
              Банкеты
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenSheet('order')}
          aria-label={`Выбор, позиций: ${orderCount}`}
          className={tabClass(isOrderActive)}
        >
          <span className="relative flex items-center justify-center">
            <NotebookPen className="h-[19px] w-[19px]" aria-hidden="true" />
            <span
              className={`absolute -top-1.5 -right-3 flex min-w-[17px] items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                orderCount > 0
                  ? 'lounge-gold-cta'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
              }`}
            >
              {orderCount}
            </span>
          </span>
          <span className="text-[10.5px] font-medium leading-none whitespace-nowrap">
            Выбор
          </span>
        </button>
      </div>
    </nav>
  );
}
