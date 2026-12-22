import { useMemo } from 'react';
import {
  Info,
  Minus,
  Plus,
  Search,
  SearchX,
  Table2,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { BANQUET_CATEGORIES, BANQUET_ITEMS } from '../../data/banquetMenu';
import type { BanquetCategoryId, BanquetItem } from '../../types/banquet';
import type { BanquetApi } from './useBanquetState';

interface BanquetMenuTabProps {
  banquet: BanquetApi;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeCategory: BanquetCategoryId;
  onCategoryChange: (categoryId: BanquetCategoryId) => void;
  onOpenNutritionTable?: () => void;
}

export function BanquetMenuTab({
  banquet,
  searchQuery,
  onSearchChange,
  activeCategory,
  onCategoryChange,
  onOpenNutritionTable,
}: BanquetMenuTabProps) {
  const { state, totals } = banquet;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const countsByCategory = useMemo(() => {
    const counts: Record<BanquetCategoryId, number> = {
      salads: 0,
      platters: 0,
      snacks: 0,
      hot: 0,
      canapes: 0,
      sandwiches: 0,
    };
    for (const item of BANQUET_ITEMS) {
      const qty = state.customQuantities[item.id] ?? 0;
      if (qty > 0) {
        counts[item.categoryId] += qty;
      }
    }
    return counts;
  }, [state.customQuantities]);

  const visibleItems = useMemo(() => {
    if (normalizedQuery) {
      return BANQUET_ITEMS.filter((item) =>
        `${item.name} ${item.description ?? ''} ${item.subGroup ?? ''} ${item.tag ?? ''}`
          .toLowerCase()
          .includes(normalizedQuery),
      );
    }
    return BANQUET_ITEMS.filter((item) => item.categoryId === activeCategory);
  }, [normalizedQuery, activeCategory]);

  const groupedItems = useMemo(() => {
    const groups: { title: string | null; items: BanquetItem[] }[] = [];
    const groupMap = new Map<string, BanquetItem[]>();

    for (const item of visibleItems) {
      const key = item.subGroup ?? '__default__';
      const existing = groupMap.get(key);
      if (existing) {
        existing.push(item);
      } else {
        const list = [item];
        groupMap.set(key, list);
        groups.push({
          title: key === '__default__' ? null : key,
          items: list,
        });
      }
    }
    return groups;
  }, [visibleItems]);

  const activeCategoryMeta =
    BANQUET_CATEGORIES.find((c) => c.id === activeCategory) ??
    BANQUET_CATEGORIES[0];

  return (
    <div className="space-y-4">
      {/* Controlled search bar (no focus loss, >= 16px on mobile touch) */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Поиск по банкетному меню..."
            aria-label="Поиск по банкетному меню"
            enterKeyHint="search"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] py-2 pr-10 pl-10 text-base leading-tight text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none sm:text-sm"
          />
          {searchQuery.length > 0 ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Очистить поиск по банкетному меню"
              className="absolute top-1/2 right-1 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* 6 Category Tabs */}
        {!normalizedQuery ? (
          <div
            role="tablist"
            aria-label="Категории банкетного меню"
            className="no-scrollbar -mx-3.5 mt-3 flex gap-1.5 overflow-x-auto px-3.5 pb-0.5"
          >
            {BANQUET_CATEGORIES.map((category) => {
              const isSelected = activeCategory === category.id;
              const chosenCount = countsByCategory[category.id];
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onCategoryChange(category.id)}
                  className={`flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    isSelected
                      ? 'lounge-gold-cta border-transparent font-semibold'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]'
                  }`}
                >
                  <span>{category.shortTitle}</span>
                  {chosenCount > 0 ? (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                        isSelected
                          ? 'bg-black/20 text-[var(--ink-on-gold)]'
                          : 'bg-[var(--accent-gold)] text-[var(--ink-on-gold)]'
                      }`}
                    >
                      {chosenCount}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Active banquet selection summary strip */}
        {totals.customItemsCount > 0 ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
            <span className="text-[var(--ink-secondary)] tabular-nums">
              Собрано блюд:{' '}
              <strong className="text-[var(--accent-gold-strong)]">
                {totals.customItemsCount} порц.
              </strong>{' '}
              на{' '}
              <strong className="text-[var(--accent-gold-strong)]">
                {totals.selectedLines
                  .reduce((sum, l) => sum + l.lineTotal, 0)
                  .toLocaleString('ru-RU')}{' '}
                ₽
              </strong>
            </span>
            <button
              type="button"
              onClick={banquet.clearCustomItems}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg px-2 text-xs text-[var(--ink-muted)] transition-colors hover:text-[var(--status-closed)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Очистить блюда</span>
            </button>
          </div>
        ) : null}
      </div>

      {/* Active category heading + Banquet Nutrition Table trigger */}
      <div className="flex flex-wrap items-start justify-between gap-3 px-0.5">
        {!normalizedQuery ? (
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)] sm:text-3xl">
              {activeCategoryMeta.title}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {activeCategoryMeta.subtitle} · Быстрая кнопка «×{state.guests}»
              добавит порции на всех гостей
            </p>
          </div>
        ) : (
          <p className="self-center text-xs text-[var(--ink-muted)]">
            Найдено в банкетном меню: {visibleItems.length}
          </p>
        )}

        {onOpenNutritionTable ? (
          <button
            type="button"
            onClick={onOpenNutritionTable}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold whitespace-nowrap text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] active:scale-[0.98]"
          >
            <Table2
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span>Таблица КБЖУ</span>
          </button>
        ) : null}
      </div>

      {/* Allergen reminder for banquet guests */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
        <Info
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
          aria-hidden="true"
        />
        <p>
          <span className="font-medium text-[var(--accent-gold-strong)]">
            Аллергены и пожелания гостей:
          </span>{' '}
          сообщите администратору или официанту о непереносимости продуктов —
          шеф-повар заранее учтёт это и скорректирует состав блюд.
        </p>
      </div>

      {/* Items list */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-8 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold)]">
            <SearchX className="h-5 w-5" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[var(--accent-gold-strong)]">
            Блюда не найдены
          </p>
          <p className="mt-1 text-xs text-[var(--ink-muted)]">
            Попробуйте другой запрос или выберите категорию.
          </p>
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="lounge-gold-cta mt-3.5 inline-flex min-h-[40px] items-center rounded-xl px-4 text-xs font-semibold"
          >
            Сбросить поиск
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {groupedItems.map((group) => (
            <div key={group.title ?? 'all'} className="space-y-2.5">
              {group.title ? (
                <div className="flex items-center gap-3">
                  <h4 className="text-xs font-semibold tracking-[0.06em] text-[var(--accent-gold)] uppercase">
                    {group.title}
                  </h4>
                  <div
                    className="h-px flex-1 bg-[var(--border-subtle)]"
                    aria-hidden="true"
                  />
                </div>
              ) : null}

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {group.items.map((item) => {
                  const qty = state.customQuantities[item.id] ?? 0;

                  return (
                    <article
                      key={item.id}
                      className={`flex flex-col justify-between gap-2.5 rounded-2xl border bg-[var(--bg-surface)] p-3.5 transition-colors ${
                        qty > 0
                          ? 'border-[var(--border-accent)]'
                          : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div>
                        {item.tag || item.weight ? (
                          <div className="mb-1 flex flex-wrap items-center gap-x-1.5 text-[11px]">
                            {item.tag ? (
                              <span className="font-semibold text-[var(--accent-gold)]">
                                {item.tag}
                              </span>
                            ) : null}
                            {item.tag && item.weight ? (
                              <span
                                className="text-[var(--ink-subtle)]"
                                aria-hidden="true"
                              >
                                ·
                              </span>
                            ) : null}
                            {item.weight ? (
                              <span className="text-[var(--ink-muted)] tabular-nums">
                                {item.weight}
                              </span>
                            ) : null}
                          </div>
                        ) : null}

                        <h5 className="text-[15px] font-semibold leading-snug text-[var(--ink-primary)]">
                          {item.name}
                        </h5>

                        {item.description ? (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                            {item.description}
                          </p>
                        ) : null}

                        {item.nutrition ? (
                          <p className="mt-1.5 text-[11px] text-[var(--ink-subtle)] tabular-nums">
                            {item.nutrition.kcal} ккал · Б{' '}
                            {item.nutrition.protein} · Ж {item.nutrition.fat} ·
                            У {item.nutrition.carbs}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div>
                          <span className="text-[15px] font-bold text-[var(--accent-gold-strong)] tabular-nums">
                            {item.price.toLocaleString('ru-RU')} ₽
                          </span>
                          {qty > 1 ? (
                            <span className="ml-2 text-xs text-[var(--ink-subtle)] tabular-nums">
                              = {(item.price * qty).toLocaleString('ru-RU')} ₽
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center gap-1.5">
                          {qty !== state.guests ? (
                            <button
                              type="button"
                              onClick={() =>
                                banquet.setItemForAllGuests(item.id)
                              }
                              title={`Установить ${state.guests} порц. (по числу гостей)`}
                              className="flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] active:scale-95"
                            >
                              <Users
                                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                                aria-hidden="true"
                              />
                              <span className="tabular-nums">
                                ×{state.guests}
                              </span>
                            </button>
                          ) : null}

                          {qty > 0 ? (
                            <div className="flex items-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]">
                              <button
                                type="button"
                                onClick={() => banquet.decrementItem(item.id)}
                                aria-label={`Уменьшить ${item.name}`}
                                className="flex h-10 w-10 items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)] active:scale-95"
                              >
                                <Minus className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <span className="min-w-[24px] text-center text-sm font-semibold text-[var(--ink-primary)] tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                onClick={() => banquet.incrementItem(item.id)}
                                aria-label={`Добавить ещё ${item.name}`}
                                className="flex h-10 w-10 items-center justify-center text-[var(--accent-gold-strong)] hover:text-[var(--ink-primary)] active:scale-95"
                              >
                                <Plus className="h-4 w-4" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => banquet.incrementItem(item.id)}
                              aria-label={`Добавить ${item.name}`}
                              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--accent-gold)] hover:text-[var(--ink-on-gold)] active:scale-95"
                            >
                              <Plus className="h-4.5 w-4.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
