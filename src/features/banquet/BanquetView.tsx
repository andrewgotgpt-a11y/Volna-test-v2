import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Minus,
  Plus,
  Printer,
  Share2,
  Users,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import {
  BANQUET_ALCOHOL_AND_OPTIONS,
  BANQUET_BOOKING_TERMS,
  BANQUET_EXTENSION_PRICE_PER_HOUR,
  BANQUET_FORMATS,
  BANQUET_INCLUDED_IN_RENT,
  BANQUET_MAX_GUESTS,
  BANQUET_MAX_HOURS,
  BANQUET_MIN_GUESTS,
  BANQUET_MIN_HOURS,
  BANQUET_OCCASIONS,
  BANQUET_PRESETS,
  BANQUET_START_TIMES,
} from '../../data/banquetMenu';
import { BANQUET_VENUE_GALLERIES } from '../../data/venueImages';
import type { BanquetCategoryId, BanquetFormatId, BanquetTab } from '../../types/banquet';
import { BanquetCalendar } from './BanquetCalendar';
import { BanquetMenuTab } from './BanquetMenuTab';
import { VenueGalleryLightbox } from './VenueGalleryLightbox';
import { VenuePhotoCarousel } from './VenuePhotoCarousel';
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface BanquetViewProps {
  banquet: BanquetApi;
  activeTab: BanquetTab;
  onTabChange: (tab: BanquetTab) => void;
  menuSearchQuery: string;
  onMenuSearchChange: (value: string) => void;
  activeMenuCategory: BanquetCategoryId;
  onMenuCategoryChange: (categoryId: BanquetCategoryId) => void;
  onProceedToBooking: () => void;
  onOpenNutritionTable?: () => void;
  isVkBanquet?: boolean;
  shareCopied?: boolean;
  onShareClick?: () => void;
  onOpenHallMenu?: () => void;
}

export function BanquetView({
  banquet,
  activeTab,
  onTabChange,
  menuSearchQuery,
  onMenuSearchChange,
  activeMenuCategory,
  onMenuCategoryChange,
  onProceedToBooking,
  onOpenNutritionTable,
  isVkBanquet = false,
  shareCopied = false,
  onShareClick,
  onOpenHallMenu,
}: BanquetViewProps) {
  const { state, totals } = banquet;
  const [printHintVisible, setPrintHintVisible] = useState(false);
  const [galleryIndexes, setGalleryIndexes] = useState<
    Record<BanquetFormatId, number>
  >({
    floor2: 0,
    full: 0,
  });
  const [lightboxState, setLightboxState] = useState<{
    format: BanquetFormatId;
    title: string;
    index: number;
  } | null>(null);

  useEffect(() => {
    const allPhotos = [
      ...BANQUET_VENUE_GALLERIES.floor2,
      ...BANQUET_VENUE_GALLERIES.full,
    ];
    allPhotos.forEach((photo) => {
      const preloader = new window.Image();
      preloader.decoding = 'async';
      preloader.src = photo.src;
    });
  }, []);

  const handlePrintPdf = () => {
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      setPrintHintVisible(true);
      return;
    }

    const previousTitle = document.title;
    const dateSlug = state.selectedDate
      ? formatRuDate(state.selectedDate)
      : 'без-даты';
    document.title = `Смета_Волна_Лаундж_${dateSlug}`;

    let restored = false;
    const restoreTitle = () => {
      if (restored) {
        return;
      }
      restored = true;
      document.title = previousTitle;
    };

    window.addEventListener('afterprint', restoreTitle, { once: true });

    try {
      window.print();
    } catch {
      setPrintHintVisible(true);
    }

    window.setTimeout(restoreTitle, 1500);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-3 pb-6 sm:px-6">
      {/* 2 Banquet subtabs */}
      <div
        role="tablist"
        aria-label="Разделы банкетного калькулятора"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'venue'}
          onClick={() => onTabChange('venue')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:text-sm ${
            activeTab === 'venue'
              ? 'border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <CalendarDays
            className={`h-4 w-4 shrink-0 ${activeTab === 'venue' ? 'text-[var(--accent-gold)]' : 'text-[var(--ink-muted)]'}`}
            aria-hidden="true"
          />
          <span>Площадка и даты</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'menu'}
          onClick={() => onTabChange('menu')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:text-sm ${
            activeTab === 'menu'
              ? 'border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold-strong)]'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <UtensilsCrossed
            className={`h-4 w-4 shrink-0 ${activeTab === 'menu' ? 'text-[var(--accent-gold)]' : 'text-[var(--ink-muted)]'}`}
            aria-hidden="true"
          />
          <span>Банкетное меню</span>
          {totals.customItemsCount > 0 ? (
            <span className="rounded-md bg-[var(--accent-gold)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink-on-gold)] tabular-nums">
              {totals.customItemsCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Subtab 1: Venue & Dates */}
      {activeTab === 'venue' ? (
        <div className="mt-4 space-y-5">
          {/* Intro header */}
          <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <p className="text-xs font-medium text-[var(--accent-gold)]">
              Отдельно стоящее 2-этажное здание · Центр города без соседей
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[var(--accent-gold-strong)] sm:text-3xl">
              Закрытие площадки под ваше мероприятие
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
              Дни рождения, корпоративы, свадебные ужины и закрытые вечеринки
              без посторонних гостей и ограничений по шуму. Базовая аренда 6
              часов, продление —{' '}
              <span className="font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                {BANQUET_EXTENSION_PRICE_PER_HOUR.toLocaleString('ru-RU')} ₽/ч
              </span>
              .
            </p>
          </div>

          {/* Format cards (Floor 2 vs Full Building) with real venue photos */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {BANQUET_FORMATS.map((option) => {
              const isSelected = state.format === option.id;
              const photos = BANQUET_VENUE_GALLERIES[option.id];
              const currentIdx = galleryIndexes[option.id] ?? 0;

              return (
                <article
                  key={option.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition-colors ${
                    isSelected
                      ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-accent)]'
                  }`}
                >
                  {/* Real hall swipeable photo gallery header */}
                  <VenuePhotoCarousel
                    title={option.title}
                    photos={photos}
                    activeIndex={currentIdx}
                    onIndexChange={(nextIndex) =>
                      setGalleryIndexes((prev) => ({
                        ...prev,
                        [option.id]: nextIndex,
                      }))
                    }
                    onOpenLightbox={(index) =>
                      setLightboxState({
                        format: option.id,
                        title: option.title,
                        index,
                      })
                    }
                  />

                  {/* Selectable card body */}
                  <button
                    type="button"
                    onClick={() => banquet.setFormat(option.id)}
                    aria-pressed={isSelected}
                    className="flex flex-1 flex-col justify-between p-4 text-left sm:p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[var(--accent-gold)]">
                          {option.badge}
                        </span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-[var(--ink-on-gold)]'
                              : 'border-[var(--border-strong)] text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
                          {option.title}
                        </h3>
                        <span className="text-xs font-medium text-[var(--ink-muted)]">
                          {option.capacityShort}
                        </span>
                      </div>

                      <p className="mt-1 text-lg font-bold text-[var(--ink-primary)] tabular-nums">
                        {option.pricePer6Hours.toLocaleString('ru-RU')} ₽{' '}
                        <span className="text-xs font-normal text-[var(--ink-muted)]">
                          / 6 часов закрытия
                        </span>
                      </p>

                      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {option.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent-gold)]"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-3 border-t border-[var(--border-subtle)] pt-2.5 text-xs italic text-[var(--ink-muted)]">
                      {option.summary}
                    </p>
                  </button>
                </article>
              );
            })}
          </div>

          {/* Included in rent + Own alcohol terms from PDF */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-gold-strong)]">
                <Check
                  className="h-4 w-4 text-[var(--status-open)]"
                  aria-hidden="true"
                />
                <span>Что уже включено в стоимость аренды</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {BANQUET_INCLUDED_IN_RENT.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-open)]"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--accent-gold-strong)]">
                <Wine
                  className="h-4 w-4 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Напитки, свой алкоголь и опции</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {BANQUET_ALCOHOL_AND_OPTIONS.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Interactive Calendar of busy/free dates */}
          <BanquetCalendar
            selectedDate={state.selectedDate}
            onSelectDate={banquet.setSelectedDate}
          />

          {/* Parameters: Guests, Duration, Start Time, Occasion */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
              Параметры мероприятия
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Guests 5-80 */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <Users
                      className="h-4 w-4 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    Количество гостей
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => banquet.setGuests(state.guests - 1)}
                      disabled={state.guests <= BANQUET_MIN_GUESTS}
                      aria-label="Уменьшить количество гостей"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[44px] text-center text-base font-bold text-[var(--accent-gold-strong)] tabular-nums">
                      {state.guests}
                    </span>
                    <button
                      type="button"
                      onClick={() => banquet.setGuests(state.guests + 1)}
                      disabled={state.guests >= BANQUET_MAX_GUESTS}
                      aria-label="Увеличить количество гостей"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={BANQUET_MIN_GUESTS}
                  max={BANQUET_MAX_GUESTS}
                  value={state.guests}
                  onChange={(event) =>
                    banquet.setGuests(Number(event.target.value))
                  }
                  aria-label="Ползунок количества гостей"
                  className="mt-3 w-full accent-[var(--accent-gold)]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-[var(--ink-subtle)] tabular-nums">
                  <span>{BANQUET_MIN_GUESTS} чел.</span>
                  <span>{BANQUET_MAX_GUESTS} чел.</span>
                </div>
              </div>

              {/* Duration 6-12 h */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <Clock
                      className="h-4 w-4 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    Длительность
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => banquet.setHours(state.hours - 1)}
                      disabled={state.hours <= BANQUET_MIN_HOURS}
                      aria-label="Уменьшить длительность"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[44px] text-center text-base font-bold text-[var(--accent-gold-strong)] tabular-nums">
                      {state.hours} ч
                    </span>
                    <button
                      type="button"
                      onClick={() => banquet.setHours(state.hours + 1)}
                      disabled={state.hours >= BANQUET_MAX_HOURS}
                      aria-label="Увеличить длительность"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs text-[var(--ink-muted)] tabular-nums">
                  {totals.extraHours > 0
                    ? `Продление: +${totals.extraHours} ч (+${totals.extraRent.toLocaleString('ru-RU')} ₽)`
                    : 'Базовый пакет 6 часов (продление — 5 000 ₽/ч)'}
                </p>
              </div>

              {/* Start time */}
              <div>
                <label
                  htmlFor="banquet-start-time"
                  className="mb-1.5 block text-xs font-medium text-[var(--ink-muted)]"
                >
                  Время начала
                </label>
                <select
                  id="banquet-start-time"
                  value={state.startTime}
                  onChange={(event) => banquet.setStartTime(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
                >
                  {BANQUET_START_TIMES.map((time) => (
                    <option key={time} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </div>

              {/* Occasion */}
              <div>
                <label
                  htmlFor="banquet-occasion"
                  className="mb-1.5 block text-xs font-medium text-[var(--ink-muted)]"
                >
                  Повод мероприятия
                </label>
                <select
                  id="banquet-occasion"
                  value={state.occasion}
                  onChange={(event) => banquet.setOccasion(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
                >
                  {BANQUET_OCCASIONS.map((occasion) => (
                    <option key={occasion} value={occasion}>
                      {occasion}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Kitchen calculation mode: Preset vs Custom menu */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
              Расчёт кухни (Антон Чистяков)
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => banquet.setKitchenMode('preset')}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  state.kitchenMode === 'preset'
                    ? 'lounge-gold-cta border-transparent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
                }`}
              >
                По ориентиру
              </button>

              <button
                type="button"
                onClick={() => banquet.setKitchenMode('custom')}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  state.kitchenMode === 'custom'
                    ? 'lounge-gold-cta border-transparent'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
                }`}
              >
                Собрать блюда
              </button>
            </div>

            {state.kitchenMode === 'preset' ? (
              <div className="mt-3.5 grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {BANQUET_PRESETS.map((preset) => {
                  const isSelected = state.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => banquet.setPresetId(preset.id)}
                      className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-accent)]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                          {preset.title}
                        </p>
                        <p className="mt-1 text-base font-bold text-[var(--ink-primary)] tabular-nums">
                          ~ {preset.pricePerGuest.toLocaleString('ru-RU')} ₽{' '}
                          <span className="text-xs font-normal text-[var(--ink-muted)]">
                            / гость
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[var(--accent-gold)]">
                          {preset.outputPerGuest}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {preset.description}
                        </p>
                      </div>

                      <p className="mt-3 border-t border-[var(--border-subtle)] pt-2 text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
                        На {state.guests} чел.:{' '}
                        {(preset.pricePerGuest * state.guests).toLocaleString(
                          'ru-RU',
                        )}{' '}
                        ₽
                      </p>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                      {totals.customItemsCount > 0
                        ? `Выбрано ${totals.customItemsCount} порц. на ${totals.kitchenCost.toLocaleString('ru-RU')} ₽`
                        : 'Блюда пока не выбраны'}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Без минимального чека по кухне — добавьте в смету только
                      нужные позиции из банкетного меню.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTabChange('menu')}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--accent-gold)] hover:text-[var(--ink-on-gold)] sm:text-sm"
                  >
                    <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                    <span>Открыть банкетное меню</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Subtab 2: Banquet Menu (75 items) */
        <div className="mt-4">
          <BanquetMenuTab
            banquet={banquet}
            searchQuery={menuSearchQuery}
            onSearchChange={onMenuSearchChange}
            activeCategory={activeMenuCategory}
            onCategoryChange={onMenuCategoryChange}
            onOpenNutritionTable={onOpenNutritionTable}
          />
        </div>
      )}

      {/* Bottom Summary Calculation Card (visible on BOTH tabs) */}
      <section
        aria-label="Итоговый расчёт банкета"
        className="mt-6 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
              Предварительный расчёт
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
              Дата: {formatRuDate(state.selectedDate)} · {state.guests} гост. ·{' '}
              {state.hours} ч
            </p>
          </div>

          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            ~ {totals.perGuestCost.toLocaleString('ru-RU')} ₽ / гость
          </span>
        </div>

        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--ink-secondary)]">
              Аренда площадки ({state.hours} ч)
            </span>
            <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
              {totals.totalRent.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--ink-secondary)]">
              Кухня (
              {state.kitchenMode === 'preset'
                ? 'по ориентиру'
                : `выбрано ${totals.customItemsCount} порц.`}
              )
            </span>
            <span className="font-semibold text-[var(--ink-primary)] tabular-nums">
              {totals.kitchenCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5">
            <span className="font-semibold text-[var(--ink-primary)]">
              Итого по смете
            </span>
            <span className="font-display text-3xl font-bold text-[var(--accent-gold-strong)] tabular-nums">
              {totals.totalCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs sm:text-sm">
            <span className="text-[var(--ink-secondary)]">
              Предоплата для фиксации даты (50% от аренды)
            </span>
            <span className="font-bold text-[var(--accent-gold-strong)] tabular-nums">
              {totals.prepay.toLocaleString('ru-RU')} ₽
            </span>
          </div>
        </div>

        {/* 3-step unified booking funnel cue */}
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-[11px] text-[var(--ink-muted)]">
          <span className="font-semibold text-[var(--accent-gold-strong)]">
            1. Калькулятор и дата
          </span>
          <span aria-hidden="true">→</span>
          <span>2. Опросник заказчика</span>
          <span aria-hidden="true">→</span>
          <span>3. Отправка брони в Telegram</span>
        </div>

        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onProceedToBooking}
            className="lounge-gold-cta flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold whitespace-nowrap transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <span>Перейти к опроснику и бронированию</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-sm font-semibold whitespace-nowrap text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] active:scale-[0.99]"
          >
            <Printer
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span className="text-[12px]">Печать / PDF</span>
          </button>
        </div>

        {!state.selectedDate ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--ink-muted)]">
            Свободную дату можно выбрать в календаре выше или сразу на первом
            шаге опросника.
          </p>
        ) : null}

        {printHintVisible ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--accent-gold-strong)]">
            Если системное окно печати недоступно в этом браузере, нажмите
            «Перейти к опроснику и бронированию» — итоговая смета скопируется и
            отправится управляющему автоматически.
          </p>
        ) : null}

        <p className="mt-3 text-[11px] leading-relaxed text-[var(--ink-subtle)]">
          {BANQUET_BOOKING_TERMS}
        </p>

        {isVkBanquet && (onShareClick || onOpenHallMenu) ? (
          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            {onShareClick ? (
              <button
                type="button"
                onClick={onShareClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
              >
                {shareCopied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[var(--status-open)]"
                      aria-hidden="true"
                    />
                    <span>Ссылка скопирована</span>
                  </>
                ) : (
                  <>
                    <Share2
                      className="h-4 w-4 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>Поделиться калькулятором</span>
                  </>
                )}
              </button>
            ) : null}

            {onOpenHallMenu ? (
              <button
                type="button"
                onClick={onOpenHallMenu}
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--accent-gold-strong)] underline-offset-4 transition-colors hover:underline"
              >
                <span>Посмотреть основное меню зала</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </section>

      {lightboxState !== null ? (
        <VenueGalleryLightbox
          title={lightboxState.title}
          photos={BANQUET_VENUE_GALLERIES[lightboxState.format]}
          activeIndex={lightboxState.index}
          onIndexChange={(nextIndex) => {
            setLightboxState((prev) =>
              prev ? { ...prev, index: nextIndex } : null,
            );
            setGalleryIndexes((prev) => ({
              ...prev,
              [lightboxState.format]: nextIndex,
            }));
          }}
          onClose={() => setLightboxState(null)}
        />
      ) : null}
    </div>
  );
}
