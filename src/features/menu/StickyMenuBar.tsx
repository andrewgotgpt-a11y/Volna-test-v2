import { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { MENU_SECTIONS } from '../../data/menuCatalog';
import type { MenuFilterId, MenuSectionId } from '../../types/menu';

interface StickyMenuBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: MenuFilterId;
  onFilterChange: (filter: MenuFilterId) => void;
  activeSectionId: MenuSectionId;
  onSelectSection: (sectionId: MenuSectionId) => void;
}

const FILTER_OPTIONS: readonly { id: MenuFilterId; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'hits', label: '🔥 Хиты' },
  { id: 'new', label: '✨ Новинки' },
  { id: 'under400', label: 'До 400 ₽' },
] as const;

export function StickyMenuBar({
  searchQuery,
  onSearchChange,
  activeFilter,
  onFilterChange,
  activeSectionId,
  onSelectSection,
}: StickyMenuBarProps) {
  const [filtersExpanded, setFiltersExpanded] = useState(false);
  const navRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<
    Partial<Record<MenuSectionId, HTMLButtonElement | null>>
  >({});

  // Scroll ONLY the horizontal strip so we never cancel vertical window scrolling
  useEffect(() => {
    const container = navRef.current;
    const activeTab = tabRefs.current[activeSectionId];
    if (!container || !activeTab) {
      return;
    }
    const targetLeft =
      activeTab.offsetLeft -
      container.clientWidth / 2 +
      activeTab.clientWidth / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, [activeSectionId]);

  const hasActiveFilter = activeFilter !== 'all';

  return (
    <div
      data-sticky-menu-bar="true"
      className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#111317]/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-5xl px-4 py-2.5 sm:px-6">
        {/* Global search + Filter toggle */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/45"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Поиск по всему меню..."
              aria-label="Поиск по всему меню"
              enterKeyHint="search"
              className="min-h-[42px] w-full rounded-xl border border-white/[0.1] bg-[#171b22] py-2 pr-10 pl-10 text-[16px] leading-tight text-white placeholder:text-white/40 focus:border-[#c5a059]/60 focus:outline-none"
            />
            {searchQuery.length > 0 ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/55 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => setFiltersExpanded((prev) => !prev)}
            aria-expanded={filtersExpanded}
            className={`flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:px-3.5 sm:text-sm ${
              filtersExpanded || hasActiveFilter
                ? 'border-[#c5a059]/55 bg-[#1c212b] text-[#f3e1b9]'
                : 'border-white/[0.1] bg-[#171b22] text-white/85 hover:border-[#c5a059]/35 hover:text-[#f3e1b9]'
            }`}
          >
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-[#c5a059]"
              aria-hidden="true"
            />
            <span>Фильтр</span>
            {hasActiveFilter ? (
              <span className="rounded bg-[#c5a059] px-1 text-[10px] font-bold text-[#111317]">
                1
              </span>
            ) : null}
          </button>
        </div>

        {/* Expandable filter chips */}
        {filtersExpanded ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {FILTER_OPTIONS.map((option) => {
              const isSelected = activeFilter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => onFilterChange(option.id)}
                  className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'border-[#c5a059] bg-gradient-to-b from-[#c5a059] to-[#9a7432] font-semibold text-[#111317]'
                      : 'border-white/[0.08] bg-[#171b22] text-white/75 hover:border-[#c5a059]/40 hover:text-[#f3e1b9]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Horizontal 8-section ScrollSpy tabs */}
        <div
          ref={navRef}
          role="navigation"
          aria-label="Разделы меню зала"
          className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-0.5 sm:-mx-6 sm:px-6"
        >
          {MENU_SECTIONS.map((section) => {
            const isActive = activeSectionId === section.id;
            return (
              <button
                key={section.id}
                ref={(el) => {
                  tabRefs.current[section.id] = el;
                }}
                type="button"
                onClick={() => onSelectSection(section.id)}
                className={`flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-[#c5a059]/60 bg-[#1c212b] font-semibold text-[#f3e1b9]'
                    : 'border-white/[0.06] bg-[#171b22]/80 text-white/65 hover:border-white/[0.15] hover:text-white/95'
                }`}
              >
                <span aria-hidden="true">{section.icon}</span>
                <span>{section.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
