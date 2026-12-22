import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BANQUET_BASE_HOURS,
  BANQUET_EXTENSION_PRICE_PER_HOUR,
  BANQUET_FORMATS,
  BANQUET_ITEMS,
  BANQUET_MAX_GUESTS,
  BANQUET_MAX_HOURS,
  BANQUET_MIN_GUESTS,
  BANQUET_MIN_HOURS,
  BANQUET_OCCASIONS,
  BANQUET_PRESETS,
  BANQUET_START_TIMES,
} from '../../data/banquetMenu';
import type {
  BanquetFormatId,
  BanquetKitchenMode,
  BanquetPresetId,
  BanquetSelectedLine,
  BanquetState,
  BanquetTotals,
} from '../../types/banquet';

const STORAGE_KEY = 'volna_lounge_banquet_v1';

const DEFAULT_BANQUET_STATE: BanquetState = {
  format: 'floor2',
  selectedDate: null,
  guests: 20,
  hours: 6,
  startTime: BANQUET_START_TIMES[4] ?? '18:00',
  occasion: BANQUET_OCCASIONS[0] ?? 'День рождения',
  kitchenMode: 'preset',
  presetId: 'medium',
  customQuantities: {},
};

const BANQUET_ITEM_BY_ID = new Map(BANQUET_ITEMS.map((item) => [item.id, item]));

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTodayMoscowIso(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Moscow',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value;
    const m = parts.find((p) => p.type === 'month')?.value;
    const d = parts.find((p) => p.type === 'day')?.value;
    if (y && m && d) {
      return `${y}-${m}-${d}`;
    }
  } catch {
    // Fallback to local ISO date
  }
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function loadBanquetState(): BanquetState {
  if (typeof window === 'undefined') {
    return DEFAULT_BANQUET_STATE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_BANQUET_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<BanquetState>;
    const format: BanquetFormatId =
      parsed.format === 'full' ? 'full' : 'floor2';
    const kitchenMode: BanquetKitchenMode =
      parsed.kitchenMode === 'custom' ? 'custom' : 'preset';
    const presetId: BanquetPresetId =
      parsed.presetId === 'basic' ||
      parsed.presetId === 'medium' ||
      parsed.presetId === 'lux'
        ? parsed.presetId
        : 'medium';

    const cleanQuantities: Record<string, number> = {};
    if (
      parsed.customQuantities &&
      typeof parsed.customQuantities === 'object'
    ) {
      for (const [id, qty] of Object.entries(parsed.customQuantities)) {
        if (
          BANQUET_ITEM_BY_ID.has(id) &&
          typeof qty === 'number' &&
          Number.isFinite(qty) &&
          qty > 0
        ) {
          cleanQuantities[id] = Math.min(200, Math.floor(qty));
        }
      }
    }

    const todayMoscowIso = getTodayMoscowIso();
    const validSelectedDate =
      typeof parsed.selectedDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.selectedDate) &&
      parsed.selectedDate >= todayMoscowIso
        ? parsed.selectedDate
        : null;

    return {
      format,
      selectedDate: validSelectedDate,
      guests:
        typeof parsed.guests === 'number' && Number.isFinite(parsed.guests)
          ? clamp(Math.round(parsed.guests), BANQUET_MIN_GUESTS, BANQUET_MAX_GUESTS)
          : DEFAULT_BANQUET_STATE.guests,
      hours:
        typeof parsed.hours === 'number' && Number.isFinite(parsed.hours)
          ? clamp(Math.round(parsed.hours), BANQUET_MIN_HOURS, BANQUET_MAX_HOURS)
          : DEFAULT_BANQUET_STATE.hours,
      startTime:
        typeof parsed.startTime === 'string' &&
        BANQUET_START_TIMES.includes(parsed.startTime)
          ? parsed.startTime
          : DEFAULT_BANQUET_STATE.startTime,
      occasion:
        typeof parsed.occasion === 'string' &&
        BANQUET_OCCASIONS.includes(parsed.occasion)
          ? parsed.occasion
          : DEFAULT_BANQUET_STATE.occasion,
      kitchenMode,
      presetId,
      customQuantities: cleanQuantities,
    };
  } catch {
    return DEFAULT_BANQUET_STATE;
  }
}

export function formatRuDate(isoDate: string | null): string {
  if (!isoDate) {
    return 'Не выбрана';
  }
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return isoDate;
  }
  return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

export interface BanquetApi {
  state: BanquetState;
  totals: BanquetTotals;
  setFormat: (format: BanquetFormatId) => void;
  setSelectedDate: (date: string | null) => void;
  setGuests: (guests: number) => void;
  setHours: (hours: number) => void;
  setStartTime: (startTime: string) => void;
  setOccasion: (occasion: string) => void;
  setKitchenMode: (mode: BanquetKitchenMode) => void;
  setPresetId: (presetId: BanquetPresetId) => void;
  incrementItem: (itemId: string) => void;
  decrementItem: (itemId: string) => void;
  setItemForAllGuests: (itemId: string) => void;
  clearCustomItems: () => void;
  formatEstimateText: (
    code: string,
    extras?: { name?: string; contact?: string; wishes?: string },
  ) => string;
}

export function useBanquetState(): BanquetApi {
  const [state, setState] = useState<BanquetState>(loadBanquetState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota or private mode restrictions
    }
  }, [state]);

  const setFormat = useCallback((format: BanquetFormatId) => {
    setState((prev) => ({ ...prev, format }));
  }, []);

  const setSelectedDate = useCallback((selectedDate: string | null) => {
    setState((prev) => ({ ...prev, selectedDate }));
  }, []);

  const setGuests = useCallback((guests: number) => {
    setState((prev) => ({
      ...prev,
      guests: clamp(Math.round(guests), BANQUET_MIN_GUESTS, BANQUET_MAX_GUESTS),
    }));
  }, []);

  const setHours = useCallback((hours: number) => {
    setState((prev) => ({
      ...prev,
      hours: clamp(Math.round(hours), BANQUET_MIN_HOURS, BANQUET_MAX_HOURS),
    }));
  }, []);

  const setStartTime = useCallback((startTime: string) => {
    setState((prev) => ({ ...prev, startTime }));
  }, []);

  const setOccasion = useCallback((occasion: string) => {
    setState((prev) => ({ ...prev, occasion }));
  }, []);

  const setKitchenMode = useCallback((kitchenMode: BanquetKitchenMode) => {
    setState((prev) => ({ ...prev, kitchenMode }));
  }, []);

  const setPresetId = useCallback((presetId: BanquetPresetId) => {
    setState((prev) => ({ ...prev, presetId, kitchenMode: 'preset' }));
  }, []);

  const incrementItem = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      kitchenMode: 'custom',
      customQuantities: {
        ...prev.customQuantities,
        [itemId]: (prev.customQuantities[itemId] ?? 0) + 1,
      },
    }));
  }, []);

  const decrementItem = useCallback((itemId: string) => {
    setState((prev) => {
      const current = prev.customQuantities[itemId] ?? 0;
      const next = { ...prev.customQuantities };
      if (current <= 1) {
        delete next[itemId];
      } else {
        next[itemId] = current - 1;
      }
      return { ...prev, customQuantities: next };
    });
  }, []);

  const setItemForAllGuests = useCallback((itemId: string) => {
    setState((prev) => ({
      ...prev,
      kitchenMode: 'custom',
      customQuantities: {
        ...prev.customQuantities,
        [itemId]: prev.guests,
      },
    }));
  }, []);

  const clearCustomItems = useCallback(() => {
    setState((prev) => ({ ...prev, customQuantities: {} }));
  }, []);

  const totals = useMemo<BanquetTotals>(() => {
    const formatMeta =
      BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
    const presetMeta =
      BANQUET_PRESETS.find((p) => p.id === state.presetId) ?? BANQUET_PRESETS[1];

    const baseRent = formatMeta.pricePer6Hours;
    const extraHours = Math.max(0, state.hours - BANQUET_BASE_HOURS);
    const extraRent = extraHours * BANQUET_EXTENSION_PRICE_PER_HOUR;
    const totalRent = baseRent + extraRent;
    const prepay = Math.round(totalRent * 0.5);

    const selectedLines: BanquetSelectedLine[] = [];
    let customKitchenCost = 0;
    let customItemsCount = 0;

    for (const item of BANQUET_ITEMS) {
      const quantity = state.customQuantities[item.id] ?? 0;
      if (quantity > 0) {
        const lineTotal = item.price * quantity;
        selectedLines.push({ item, quantity, lineTotal });
        customKitchenCost += lineTotal;
        customItemsCount += quantity;
      }
    }

    const kitchenCost =
      state.kitchenMode === 'preset'
        ? presetMeta.pricePerGuest * state.guests
        : customKitchenCost;

    const totalCost = totalRent + kitchenCost;
    const perGuestCost = Math.round(totalCost / Math.max(1, state.guests));

    return {
      baseRent,
      extraHours,
      extraRent,
      totalRent,
      kitchenCost,
      totalCost,
      prepay,
      perGuestCost,
      customItemsCount,
      selectedLines,
    };
  }, [state]);

  const formatEstimateText = useCallback(
    (
      code: string,
      extras?: { name?: string; contact?: string; wishes?: string },
    ) => {
      const formatMeta =
        BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
      const presetMeta =
        BANQUET_PRESETS.find((p) => p.id === state.presetId) ??
        BANQUET_PRESETS[1];

      const lines: string[] = [
        `Заявка на банкет «Волна Лаундж» ${code}`,
        `Формат: ${formatMeta.title} (${state.hours} ч, начало в ${state.startTime})`,
        `Дата: ${formatRuDate(state.selectedDate)}`,
        `Гостей: ${state.guests} чел. • Повод: ${state.occasion}`,
        '',
        `Аренда площадки: ${totals.totalRent.toLocaleString('ru-RU')} ₽` +
          (totals.extraHours > 0
            ? ` (база 6 ч — ${totals.baseRent.toLocaleString('ru-RU')} ₽ + продление ${totals.extraHours} ч — ${totals.extraRent.toLocaleString('ru-RU')} ₽)`
            : ' (6 часов)'),
      ];

      if (state.kitchenMode === 'preset') {
        lines.push(
          `Кухня (ориентир «${presetMeta.title}», ~${presetMeta.pricePerGuest.toLocaleString('ru-RU')} ₽/гость): ${totals.kitchenCost.toLocaleString('ru-RU')} ₽`,
        );
      } else if (totals.selectedLines.length > 0) {
        lines.push(
          `Кухня (собранное меню, ${totals.customItemsCount} порц.): ${totals.kitchenCost.toLocaleString('ru-RU')} ₽`,
        );
        lines.push('');
        lines.push('Выбранные блюда:');
        totals.selectedLines.forEach((line, index) => {
          lines.push(
            `${index + 1}. ${line.item.name} × ${line.quantity} — ${line.lineTotal.toLocaleString('ru-RU')} ₽`,
          );
        });
      } else {
        lines.push('Кухня: меню уточним вместе с менеджером (0 ₽)');
      }

      lines.push('');
      lines.push(`ИТОГО ПО СМЕТЕ: ${totals.totalCost.toLocaleString('ru-RU')} ₽`);
      lines.push(
        `Предоплата 50% от аренды для фиксации даты: ${totals.prepay.toLocaleString('ru-RU')} ₽`,
      );

      const cleanName = extras?.name?.trim();
      const cleanContact = extras?.contact?.trim();
      const cleanWishes = extras?.wishes?.trim();

      if (cleanName || cleanContact || cleanWishes) {
        lines.push('');
        if (cleanName) lines.push(`Имя: ${cleanName}`);
        if (cleanContact) lines.push(`Контакт: ${cleanContact}`);
        if (cleanWishes) lines.push(`Пожелания: ${cleanWishes}`);
      }

      return lines.join('\n');
    },
    [state, totals],
  );

  return {
    state,
    totals,
    setFormat,
    setSelectedDate,
    setGuests,
    setHours,
    setStartTime,
    setOccasion,
    setKitchenMode,
    setPresetId,
    incrementItem,
    decrementItem,
    setItemForAllGuests,
    clearCustomItems,
    formatEstimateText,
  };
}
