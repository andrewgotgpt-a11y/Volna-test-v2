import { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Search,
  SlidersHorizontal,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { MENU_SECTIONS } from '../../data/menuCatalog';
import type { MenuFilterId, MenuSectionId } from '../../types/menu';
import { MenuSectionIcon } from './MenuSectionIcon';

interface StickyMenuBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeFilter: MenuFilterId;
  onFilterChange: (filter: MenuFilterId) => void;
  activeSectionId: MenuSectionId;
  onSelectSection: (sectionId: MenuSectionId) => void;
}

const FILTER_OPTIONS: readonly {
  id: MenuFilterId;
  label: string;
  iconKind?: 'hits' | 'new' | 'price';
}[] = [
  { id: 'all', label: 'Все' },
  { id: 'hits', label: 'Хиты', iconKind: 'hits' },
  { id: 'new', label: 'Новинки', iconKind: 'new' },
  { id: 'under400', label: 'До 400 ₽', iconKind: 'price' },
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
      className="sticky top-0 z-[var(--z-sticky)] border-b border-[var(--border-subtle)] bg-[color-mix(in_srgb,var(--bg-canvas)_95%,transparent)] backdrop-blur-md"
    >
      <div className="mx-auto max-w-5xl px-4 py-2.5 sm:px-6">
        {/* Global search + Filter toggle */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Поиск по всему меню..."
              aria-label="Поиск по всему меню"
              enterKeyHint="search"
              className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] py-2 pr-10 pl-10 text-base leading-tight text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none sm:text-sm"
            />
            {searchQuery.length > 0 ? (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Очистить поиск"
                className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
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
                ? 'border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            <SlidersHorizontal
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span>Фильтр</span>
            {hasActiveFilter ? (
              <span className="rounded bg-[var(--accent-gold)] px-1.5 text-[10px] font-bold text-[var(--ink-on-gold)]">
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
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'lounge-gold-cta border-transparent font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]'
                  }`}
                >
                  {option.iconKind === 'hits' ? (
                    <Flame
                      className={`h-3.5 w-3.5 ${isSelected ? 'text-[var(--ink-on-gold)]' : 'text-[var(--accent-gold)]'}`}
                      aria-hidden="true"
                    />
                  ) : option.iconKind === 'new' ? (
                    <Sparkles
                      className={`h-3.5 w-3.5 ${isSelected ? 'text-[var(--ink-on-gold)]' : 'text-[var(--accent-gold)]'}`}
                      aria-hidden="true"
                    />
                  ) : option.iconKind === 'price' ? (
                    <Tag
                      className={`h-3.5 w-3.5 ${isSelected ? 'text-[var(--ink-on-gold)]' : 'text-[var(--accent-gold)]'}`}
                      aria-hidden="true"
                    />
                  ) : null}
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Horizontal 9-section ScrollSpy tabs with vector icons */}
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
                    ? 'border-[var(--border-accent)] bg-[var(--bg-elevated)] font-semibold text-[var(--accent-gold-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                }`}
              >
                <MenuSectionIcon
                  sectionId={section.id}
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isActive
                      ? 'text-[var(--accent-gold)]'
                      : 'text-[var(--ink-subtle)]'
                  }`}
                />
                <span>{section.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
