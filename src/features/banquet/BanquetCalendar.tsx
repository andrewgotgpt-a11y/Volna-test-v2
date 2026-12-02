import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { fetchBusyDates } from '../../services/api';
import { formatRuDate } from './useBanquetState';

interface BanquetCalendarProps {
  selectedDate: string | null;
  onSelectDate: (date: string | null) => void;
}

const WEEKDAY_LABELS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'] as const;

const MONTH_NAMES_RU = [
  'Январь',
  'Февраль',
  'Март',
  'Апрель',
  'Май',
  'Июнь',
  'Июль',
  'Август',
  'Сентябрь',
  'Октябрь',
  'Ноябрь',
  'Декабрь',
] as const;

function getMoscowTodayIso(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function BanquetCalendar({
  selectedDate,
  onSelectDate,
}: BanquetCalendarProps) {
  const todayIso = useMemo(() => getMoscowTodayIso(), []);
  const [todayYear, todayMonth] = useMemo(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return [y || 2026, (m || 1) - 1];
  }, [todayIso]);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);
  const [busyDates, setBusyDates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [syncedAt, setSyncedAt] = useState<string | null>(null);
  const [loadError, setLoadError] = useState(false);

  const busySet = useMemo(() => new Set(busyDates), [busyDates]);

  const loadDates = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const result = await fetchBusyDates();
      setBusyDates(result.dates);
      setSyncedAt(result.syncedAt);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDates();
  }, [loadDates]);

  // If a previously saved date became busy, deselect it safely
  useEffect(() => {
    if (selectedDate && busySet.has(selectedDate)) {
      onSelectDate(null);
    }
  }, [selectedDate, busySet, onSelectDate]);

  const canGoPrevMonth =
    viewYear > todayYear || (viewYear === todayYear && viewMonth > todayMonth);

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) {
      return;
    }
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert Sunday (0) .. Saturday (6) into Monday (0) .. Sunday (6)
    const leadingEmpty = (firstDayOfMonth.getDay() + 6) % 7;

    const cells: ({ day: number; iso: string } | null)[] = [];
    for (let i = 0; i < leadingEmpty; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push({ day, iso: toIsoDate(viewYear, viewMonth, day) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#171b22] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
            Календарь свободных дат
          </h3>
          <p className="mt-0.5 text-xs text-white/55">
            {selectedDate
              ? `Выбрана дата: ${formatRuDate(selectedDate)}`
              : 'Выберите свободную дату для вашего мероприятия'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDates()}
          disabled={isLoading}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#1c212b] px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 text-[#c5a059] ${isLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Обновить</span>
        </button>
      </div>

      {/* Sync status / error */}
      {loadError ? (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-[#f87171]/30 bg-[#f87171]/10 px-3 py-2 text-xs text-[#f87171]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Не удалось обновить занятые даты. Вы можете выбрать дату и уточнить
            её у менеджера.
          </span>
        </div>
      ) : syncedAt ? (
        <p className="mt-2 text-[11px] text-white/45 tabular-nums">
          Актуально на {syncedAt} · Занятые даты отмечены красным
        </p>
      ) : null}

      {/* Month header */}
      <div className="mt-3.5 flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#1c212b] px-2 py-1.5">
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrevMonth}
          aria-label="Предыдущий месяц"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/[0.06] hover:text-[#f3e1b9] disabled:opacity-30"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 text-sm font-semibold text-[#f3e1b9]">
          <Calendar className="h-4 w-4 text-[#c5a059]" aria-hidden="true" />
          <span>
            {MONTH_NAMES_RU[viewMonth]} {viewYear}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Следующий месяц"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/[0.06] hover:text-[#f3e1b9]"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-white/45">
        {WEEKDAY_LABELS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {calendarCells.map((cell, index) => {
          if (!cell) {
            return <div key={`empty-${index}`} className="h-10" />;
          }

          const isPast = cell.iso < todayIso;
          const isBusy = busySet.has(cell.iso);
          const isSelected = selectedDate === cell.iso;
          const isToday = cell.iso === todayIso;
          const isDisabled = isPast || isBusy;

          return (
            <button
              key={cell.iso}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectDate(isSelected ? null : cell.iso)}
              aria-label={
                isBusy
                  ? `${formatRuDate(cell.iso)} — занято`
                  : isPast
                    ? `${formatRuDate(cell.iso)} — прошедшая дата`
                    : `Выбрать дату ${formatRuDate(cell.iso)}`
              }
              className={`flex h-10 items-center justify-center rounded-xl border text-xs font-medium tabular-nums transition-colors ${
                isBusy
                  ? 'cursor-not-allowed border-[#f87171]/30 bg-[#f87171]/12 text-[#f87171] line-through'
                  : isPast
                    ? 'cursor-not-allowed border-transparent bg-transparent text-white/20'
                    : isSelected
                      ? 'border-[#f3e1b9] bg-gradient-to-b from-[#c5a059] to-[#9a7432] font-bold text-[#111317]'
                      : isToday
                        ? 'border-[#c5a059]/50 bg-[#1c212b] text-[#f3e1b9] hover:border-[#c5a059]'
                        : 'border-white/[0.06] bg-[#1c212b]/70 text-white/85 hover:border-[#c5a059]/45 hover:text-[#f3e1b9]'
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/[0.08] pt-3 text-[11px] text-white/55">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded border border-white/15 bg-[#1c212b]" />
          Свободно
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#f3e1b9]">
          <span className="h-3 w-3 rounded bg-[#c5a059]" />
          Выбрано
        </span>
        <span className="inline-flex items-center gap-1.5 text-[#f87171]">
          <span className="h-3 w-3 rounded border border-[#f87171]/40 bg-[#f87171]/15" />
          Занято
        </span>
      </div>
    </div>
  );
}
