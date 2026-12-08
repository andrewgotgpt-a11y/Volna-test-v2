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

  if (vkModule === 'vk-banquet') {
    const isVenueActive = isBanquetActive && banquetTab === 'venue';
    const isBanquetMenuActive = isBanquetActive && banquetTab === 'menu';

    return (
      <nav
        aria-label="Навигация банкетного калькулятора"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#111317]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <div className="grid h-[58px] grid-cols-4 items-stretch">
          <button
            type="button"
            onClick={() => onSelectBanquetTab('venue')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
              isVenueActive
                ? 'text-[#f3e1b9]'
                : 'text-white/60 active:text-white/90'
            }`}
          >
            <span className="text-[18px] leading-none" aria-hidden="true">
              📅
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              Площадка
            </span>
            <span
              className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
                isVenueActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectBanquetTab('menu')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
              isBanquetMenuActive
                ? 'text-[#f3e1b9]'
                : 'text-white/60 active:text-white/90'
            }`}
          >
            <span className="text-[18px] leading-none" aria-hidden="true">
              🍽
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              Меню
            </span>
            <span
              className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
                isBanquetMenuActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={onShareClick}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-white/60 transition-colors duration-150 active:text-[#f3e1b9]"
          >
            <span className="text-[18px] leading-none" aria-hidden="true">
              {shareCopied ? '✅' : '↗️'}
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              {shareCopied ? 'Готово' : 'Поделиться'}
            </span>
            <span
              className="mt-0.5 h-0.5 w-4 rounded-full opacity-0"
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            onClick={() => onOpenSheet('order')}
            aria-label={`Смета банкета, блюд: ${orderCount}`}
            className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
              isOrderActive
                ? 'text-[#f3e1b9]'
                : 'text-white/60 active:text-white/90'
            }`}
          >
            <span className="relative text-[18px] leading-none" aria-hidden="true">
              📝
              <span
                className={`absolute -top-1.5 -right-3 flex min-w-[18px] items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                  orderCount > 0
                    ? 'bg-[#c5a059] text-[#111317]'
                    : 'border border-white/15 bg-[#1c212b] text-white/75'
                }`}
              >
                {orderCount}
              </span>
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              Смета
            </span>
            <span
              className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
                isOrderActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Мобильная навигация"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-[#111317]/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid h-[58px] grid-cols-4 items-stretch">
        <button
          type="button"
          onClick={() => onSelectMode('hall')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
            isHallActive ? 'text-[#f3e1b9]' : 'text-white/60 active:text-white/90'
          }`}
        >
          <span className="text-[18px] leading-none" aria-hidden="true">
            🍽
          </span>
          <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
            Меню
          </span>
          <span
            className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
              isHallActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={() => onOpenSheet('sections')}
          className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
            isSectionsActive ? 'text-[#f3e1b9]' : 'text-white/60 active:text-white/90'
          }`}
        >
          <span className="text-[18px] leading-none" aria-hidden="true">
            🗂
          </span>
          <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
            Разделы
          </span>
          <span
            className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
              isSectionsActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          />
        </button>

        {vkModule === 'vk-menu' ? (
          <button
            type="button"
            onClick={onShareClick}
            className="flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 text-white/60 transition-colors duration-150 active:text-[#f3e1b9]"
          >
            <span className="text-[18px] leading-none" aria-hidden="true">
              {shareCopied ? '✅' : '↗️'}
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              {shareCopied ? 'Готово' : 'Поделиться'}
            </span>
            <span
              className="mt-0.5 h-0.5 w-4 rounded-full opacity-0"
              aria-hidden="true"
            />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onSelectMode('banquet')}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
              isBanquetActive
                ? 'text-[#f3e1b9]'
                : 'text-white/60 active:text-white/90'
            }`}
          >
            <span className="text-[18px] leading-none" aria-hidden="true">
              🎉
            </span>
            <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
              Банкеты
            </span>
            <span
              className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
                isBanquetActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
              }`}
              aria-hidden="true"
            />
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenSheet('order')}
          aria-label={`Выбор, позиций: ${orderCount}`}
          className={`relative flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-1 transition-colors duration-150 ${
            isOrderActive ? 'text-[#f3e1b9]' : 'text-white/60 active:text-white/90'
          }`}
        >
          <span className="relative text-[18px] leading-none" aria-hidden="true">
            📝
            <span
              className={`absolute -top-1.5 -right-3 flex min-w-[18px] items-center justify-center rounded-full px-1 py-0.5 text-[10px] font-bold leading-none tabular-nums ${
                orderCount > 0
                  ? 'bg-[#c5a059] text-[#111317]'
                  : 'border border-white/15 bg-[#1c212b] text-white/75'
              }`}
            >
              {orderCount}
            </span>
          </span>
          <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
            Выбор
          </span>
          <span
            className={`mt-0.5 h-0.5 w-4 rounded-full transition-opacity ${
              isOrderActive ? 'bg-[#c5a059] opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          />
        </button>
      </div>
    </nav>
  );
}
