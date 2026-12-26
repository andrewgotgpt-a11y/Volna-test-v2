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
  compact?: boolean;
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
  compact = false,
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

  const loadDates = useCallback(async (force = false) => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const result = await fetchBusyDates(force);
      setBusyDates(result.dates);
      setSyncedAt(result.syncedAt);
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDates(false);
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
    <div
      className={
        compact
          ? 'rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3'
          : 'rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5'
      }
    >
      {!compact ? (
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[var(--accent-gold-strong)] sm:text-lg">
              Свободные даты
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
              {selectedDate
                ? `Выбрана дата: ${formatRuDate(selectedDate)}`
                : 'Нажмите на свободную дату или оставьте выбор на потом'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadDates(true)}
            disabled={isLoading}
            aria-label="Обновить календарь дат"
            className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-[var(--accent-gold)] ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Обновить</span>
          </button>
        </div>
      ) : null}

      {/* Sync status / error */}
      {loadError ? (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-3 py-2 text-xs text-[var(--status-closed)]">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Не удалось обновить занятые даты — уточним свободный слот в чате.
          </span>
        </div>
      ) : syncedAt && !compact ? (
        <p className="mt-2 text-[11px] text-[var(--ink-subtle)] tabular-nums">
          Актуально на {syncedAt} · Красным отмечены занятые даты
        </p>
      ) : null}

      {/* Month header */}
      <div
        className={`${compact ? '' : 'mt-3'} flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-1`}
      >
        <button
          type="button"
          onClick={handlePrevMonth}
          disabled={!canGoPrevMonth}
          aria-label="Предыдущий месяц"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--accent-gold-strong)] disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)] sm:text-sm">
          <Calendar
            className="h-3.5 w-3.5 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>
            {MONTH_NAMES_RU[viewMonth]} {viewYear}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNextMonth}
          aria-label="Следующий месяц"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--accent-gold-strong)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="mt-2.5 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[var(--ink-subtle)]">
        {WEEKDAY_LABELS.map((day) => (
          <div key={day} className="py-0.5">
            {day}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="mt-1 grid grid-cols-7 gap-1">
        {calendarCells.map((cell, index) => {
          if (!cell) {
            return (
              <div
                key={`empty-${index}`}
                className={compact ? 'h-9' : 'h-10'}
              />
            );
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
              className={`flex ${compact ? 'h-9' : 'h-10'} items-center justify-center rounded-xl border text-xs font-medium tabular-nums transition-colors ${
                isBusy
                  ? 'cursor-not-allowed border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] text-[var(--status-closed)] line-through'
                  : isPast
                    ? 'cursor-not-allowed border-transparent bg-transparent text-[var(--ink-subtle)] opacity-35'
                    : isSelected
                      ? 'lounge-gold-cta border-transparent font-bold'
                      : isToday
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]'
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--ink-muted)]">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)]" />
            Свободно
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-gold-strong)]">
            <span className="h-2.5 w-2.5 rounded bg-[var(--accent-gold)]" />
            Выбрано
          </span>
          <span className="inline-flex items-center gap-1.5 text-[var(--status-closed)]">
            <span className="h-2.5 w-2.5 rounded border border-[color-mix(in_srgb,var(--status-closed)_45%,transparent)] bg-[var(--status-closed-bg)]" />
            Занято
          </span>
        </div>

        {compact && syncedAt ? (
          <span className="text-[10px] text-[var(--ink-subtle)] tabular-nums">
            {syncedAt}
          </span>
        ) : null}
      </div>
    </div>
  );
}
