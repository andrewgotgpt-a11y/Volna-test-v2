import { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import { DESSERT_ITEMS, FRYER_ITEMS } from '../../data/fryerAndDesserts';
import { KITCHEN_ITEMS } from '../../data/kitchen';
import type { MenuItem } from '../../types/menu';

type NutritionFilter = 'all' | 'kitchen' | 'fryer' | 'desserts';

interface NutritionRow {
  id: string;
  name: string;
  weight: string;
  category: Exclude<NutritionFilter, 'all'>;
  categoryLabel: string;
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

const FILTER_TABS: readonly { id: NutritionFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'kitchen', label: 'Кухня' },
  { id: 'fryer', label: 'Фритюр' },
  { id: 'desserts', label: 'Десерты' },
] as const;

function mapItemsWithNutrition(
  items: readonly MenuItem[],
  category: Exclude<NutritionFilter, 'all'>,
  categoryLabel: string,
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

const ALL_NUTRITION_ROWS: readonly NutritionRow[] = [
  ...mapItemsWithNutrition(KITCHEN_ITEMS, 'kitchen', 'Кухня'),
  ...mapItemsWithNutrition(FRYER_ITEMS, 'fryer', 'Фритюр'),
  ...mapItemsWithNutrition(DESSERT_ITEMS, 'desserts', 'Десерты'),
];

interface NutritionTableModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NutritionTableModal({
  isOpen,
  onClose,
}: NutritionTableModalProps) {
  const [filter, setFilter] = useState<NutritionFilter>('all');
  const [query, setQuery] = useState('');

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_NUTRITION_ROWS.filter((row) => {
      if (filter !== 'all' && row.category !== filter) {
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
  }, [filter, query]);

  return (
    <SheetModal
      isOpen={isOpen}
      title="Таблица КБЖУ"
      subtitle="Расчётная пищевая ценность на порцию"
      maxWidthClass="md:max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-3.5">
        {/* Search */}
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-white/40"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск блюда по названию..."
            aria-label="Поиск блюда в таблице КБЖУ"
            className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#171b22] pr-10 pl-10 text-base text-white placeholder:text-white/35 focus:border-[#c5a059] focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Очистить поиск"
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-white/50 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {/* Category filter tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`min-h-[40px] shrink-0 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#c5a059] bg-[#c5a059]/20 text-[#f3e1b9]'
                    : 'border-white/[0.08] bg-[#171b22] text-white/65 hover:border-white/20 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#171b22]">
          <table className="w-full min-w-[330px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#141820] text-[11px] font-semibold text-white/55">
                <th className="px-3 py-2.5">Блюдо</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Ккал</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Б</th>
                <th className="px-2 py-2.5 text-right tabular-nums">Ж</th>
                <th className="px-3 py-2.5 text-right tabular-nums">У</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-xs text-white/50"
                  >
                    По вашему запросу блюд не найдено.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-white/[0.025]"
                  >
                    <td className="px-3 py-2.5">
                      <p className="font-medium leading-snug text-white/90">
                        {row.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-white/45 tabular-nums">
                        {row.categoryLabel} · {row.weight}
                      </p>
                    </td>
                    <td className="px-2 py-2.5 text-right font-semibold text-[#f3e1b9] tabular-nums">
                      {row.kcal}
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/80 tabular-nums">
                      {row.protein} г
                    </td>
                    <td className="px-2 py-2.5 text-right text-white/80 tabular-nums">
                      {row.fat} г
                    </td>
                    <td className="px-3 py-2.5 text-right text-white/80 tabular-nums">
                      {row.carbs} г
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] leading-relaxed text-white/45">
          Показано позиций: {filteredRows.length} из {ALL_NUTRITION_ROWS.length}.
          Значения КБЖУ являются расчётными на одну стандартную порцию.
        </p>
      </div>
    </SheetModal>
  );
}
