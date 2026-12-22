import { useEffect, useMemo, useState } from 'react';
import { Info, Search, X } from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import { BANQUET_CATEGORIES, BANQUET_ITEMS } from '../../data/banquetMenu';
import { BAR_ITEMS, BEER_ITEMS } from '../../data/bar';
import {
  DESSERT_ITEMS,
  FRYER_ITEMS,
  SAUCE_ITEMS,
} from '../../data/fryerAndDesserts';
import { KITCHEN_ITEMS } from '../../data/kitchen';
import { SNACK_ITEMS } from '../../data/snacksAndPromos';
import { TEA_AND_COFFEE_ITEMS } from '../../data/teaAndCoffee';
import type { BanquetCategoryId, BanquetItem } from '../../types/banquet';
import type { MenuItem } from '../../types/menu';

export type NutritionScope = 'hall' | 'banquet';

type HallNutritionFilter =
  | 'all'
  | 'kitchen'
  | 'fryer'
  | 'desserts'
  | 'drinks'
  | 'bar'
  | 'beer'
  | 'snacks';

type BanquetNutritionFilter = 'all' | BanquetCategoryId;

interface NutritionRow {
  id: string;
  name: string;
  weight: string;
  category: string;
  categoryLabel: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

const HALL_FILTER_TABS: readonly { id: HallNutritionFilter; label: string }[] =
  [
    { id: 'all', label: 'Все' },
    { id: 'kitchen', label: 'Кухня' },
    { id: 'fryer', label: 'Фритюр и соусы' },
    { id: 'desserts', label: 'Десерты' },
    { id: 'drinks', label: 'Кофе и напитки' },
    { id: 'bar', label: 'Бар' },
    { id: 'beer', label: 'Пиво' },
    { id: 'snacks', label: 'Снеки' },
  ] as const;

const BANQUET_FILTER_TABS: readonly {
  id: BanquetNutritionFilter;
  label: string;
}[] = [
  { id: 'all', label: 'Все' },
  ...BANQUET_CATEGORIES.map((category) => ({
    id: category.id as BanquetNutritionFilter,
    label: category.shortTitle,
  })),
];

const BANQUET_CATEGORY_LABEL_MAP: Record<BanquetCategoryId, string> =
  BANQUET_CATEGORIES.reduce(
    (acc, category) => {
      acc[category.id] = category.shortTitle;
      return acc;
    },
    {} as Record<BanquetCategoryId, string>,
  );

function mapHallItemsWithNutrition(
  items: readonly MenuItem[],
  category: Exclude<HallNutritionFilter, 'all'>,
  categoryLabel: string,
): NutritionRow[] {
  const rows: NutritionRow[] = [];
  for (const item of items) {
    if (!item.nutrition) {
      continue;
    }
    const servingLabel =
      item.variants && item.variants.length > 0
        ? item.variants[0].label
        : (item.weight ?? '—');

    rows.push({
      id: item.id,
      name: item.name,
      weight: servingLabel,
      category,
      categoryLabel,
      kcal: item.nutrition.kcal,
      protein: item.nutrition.protein,
      fat: item.nutrition.fat,
      carbs: item.nutrition.carbs,
    });
  }
  return rows;
}

function mapBanquetItemsWithNutrition(
  items: readonly BanquetItem[],
): NutritionRow[] {
  const rows: NutritionRow[] = [];
  for (const item of items) {
    if (!item.nutrition) {
      continue;
    }
    rows.push({
      id: item.id,
      name: item.name,
      weight: item.weight ?? '—',
      category: item.categoryId,
      categoryLabel: BANQUET_CATEGORY_LABEL_MAP[item.categoryId] ?? 'Банкет',
      kcal: item.nutrition.kcal,
      protein: item.nutrition.protein,
      fat: item.nutrition.fat,
      carbs: item.nutrition.carbs,
    });
  }
  return rows;
}

const ALL_HALL_ROWS: readonly NutritionRow[] = [
  ...mapHallItemsWithNutrition(KITCHEN_ITEMS, 'kitchen', 'Кухня'),
  ...mapHallItemsWithNutrition(FRYER_ITEMS, 'fryer', 'Фритюр'),
  ...mapHallItemsWithNutrition(SAUCE_ITEMS, 'fryer', 'Соус'),
  ...mapHallItemsWithNutrition(DESSERT_ITEMS, 'desserts', 'Десерты'),
  ...mapHallItemsWithNutrition(TEA_AND_COFFEE_ITEMS, 'drinks', 'Кофе и напитки'),
  ...mapHallItemsWithNutrition(BAR_ITEMS, 'bar', 'Бар'),
  ...mapHallItemsWithNutrition(BEER_ITEMS, 'beer', 'Пиво'),
  ...mapHallItemsWithNutrition(SNACK_ITEMS, 'snacks', 'Снеки'),
];

const ALL_BANQUET_ROWS: readonly NutritionRow[] =
  mapBanquetItemsWithNutrition(BANQUET_ITEMS);

interface NutritionTableModalProps {
  isOpen: boolean;
  initialScope?: NutritionScope;
  onClose: () => void;
}

export function NutritionTableModal({
  isOpen,
  initialScope = 'hall',
  onClose,
}: NutritionTableModalProps) {
  const [scope, setScope] = useState<NutritionScope>(initialScope);
  const [hallFilter, setHallFilter] = useState<HallNutritionFilter>('all');
  const [banquetFilter, setBanquetFilter] =
    useState<BanquetNutritionFilter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (isOpen) {
      setScope(initialScope);
      setHallFilter('all');
      setBanquetFilter('all');
      setQuery('');
    }
  }, [isOpen, initialScope]);

  const activeRows = scope === 'hall' ? ALL_HALL_ROWS : ALL_BANQUET_ROWS;
  const activeFilter = scope === 'hall' ? hallFilter : banquetFilter;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeRows.filter((row) => {
      if (activeFilter !== 'all' && row.category !== activeFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        row.name.toLowerCase().includes(q) ||
        row.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [activeRows, activeFilter, query]);

  const handleScopeChange = (nextScope: NutritionScope) => {
    setScope(nextScope);
    setQuery('');
    if (nextScope === 'hall') {
      setHallFilter('all');
    } else {
      setBanquetFilter('all');
    }
  };

  return (
    <SheetModal
      isOpen={isOpen}
      title="Таблица КБЖУ"
      subtitle={
        scope === 'hall'
          ? 'Кухня, фритюр и соусы, кофе, крафтовый чай, лимонады, бар, пиво и снеки'
          : 'Банкетное меню: все 75 позиций (на 1 порцию)'
      }
      maxWidthClass="md:max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Scope Switcher: Hall Menu vs Banquet Menu */}
        <div
          role="tablist"
          aria-label="Раздел таблицы КБЖУ"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'hall'}
            onClick={() => handleScopeChange('hall')}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
              scope === 'hall'
                ? 'lounge-gold-cta'
                : 'text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            Меню зала
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={scope === 'banquet'}
            onClick={() => handleScopeChange('banquet')}
            className={`min-h-[40px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
              scope === 'banquet'
                ? 'lounge-gold-cta'
                : 'text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            Банкетное меню
          </button>
        </div>

        {/* Allergen notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <p>
            <span className="font-semibold text-[var(--accent-gold-strong)]">
              Аллергены и индивидуальный состав:
            </span>{' '}
            если у вас есть пищевая аллергия или непереносимость, предупредите
            официанта — кухня по возможности скорректирует блюдо или подберёт
            безопасную замену.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-subtle)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              scope === 'hall'
                ? 'Поиск блюда, напитка или снека...'
                : 'Поиск в банкетном меню...'
            }
            aria-label="Поиск в таблице КБЖУ"
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] pr-10 pl-10 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Category filter tabs */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {scope === 'hall'
            ? HALL_FILTER_TABS.map((tab) => {
                const active = hallFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setHallFilter(tab.id)}
                    className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })
            : BANQUET_FILTER_TABS.map((tab) => {
                const active = banquetFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setBanquetFilter(tab.id)}
                    className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[330px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[11px] font-semibold text-[var(--ink-muted)]">
                <th className="px-3 py-2.5">Позиция</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Ккал</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Б</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Ж</th>
                <th className="px-3 py-2.5 text-right tabular-nums">У</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-xs text-[var(--ink-muted)]"
                  >
                    По вашему запросу позиций не найдено.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <td className="px-3 py-2.5">
                      <p className="font-medium leading-snug text-[var(--ink-primary)]">
                        {row.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                        {row.categoryLabel} · {row.weight}
                      </p>
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                      {row.kcal}
                    </td>
                    <td className="px-2 py-2.5 text-right text-[var(--ink-secondary)] tabular-nums">
                      {row.protein} г
                    </td>
                    <td className="px-2 py-2.5 text-right text-[var(--ink-secondary)] tabular-nums">
                      {row.fat} г
                    </td>
                    <td className="px-3 py-2.5 text-right text-[var(--ink-secondary)] tabular-nums">
                      {row.carbs} г
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] leading-relaxed text-[var(--ink-muted)]">
          Показано позиций: {filteredRows.length} из {activeRows.length}. Для
          блюд, кофе, крафтового чая, соусов (40 г) и авторских напитков указаны
          расчётные значения на 1 порцию (для лимонадов и морса — на базовый
          бокал); для пива и бутилированных напитков — официальные данные
          производителей.
        </p>
      </div>
    </SheetModal>
  );
}
