import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardList,
  Clock,
  Minus,
  Plus,
  Printer,
  Share2,
  SlidersHorizontal,
  Users,
  UtensilsCrossed,
  Wine,
  Zap,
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
import type {
  BanquetCategoryId,
  BanquetFormatId,
  BanquetTab,
} from '../../types/banquet';
import { GUEST_RANGE_CHIPS } from '../../types/brief';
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
  onOpenQuickEstimate: () => void;
  onProceedToBooking: () => void;
  onOpenNutritionTable?: () => void;
  isVkBanquet?: boolean;
  shareCopied?: boolean;
  onShareClick?: () => void;
  onOpenHallMenu?: () => void;
}

const SCENARIO_SHORTCUTS = [
  'День рождения',
  'Корпоратив',
  'Свадебное торжество',
  'Мальчишник / девичник',
  'Встреча друзей / выпускников',
] as const;

export function BanquetView({
  banquet,
  activeTab,
  onTabChange,
  menuSearchQuery,
  onMenuSearchChange,
  activeMenuCategory,
  onMenuCategoryChange,
  onOpenQuickEstimate,
  onProceedToBooking,
  onOpenNutritionTable,
  isVkBanquet = false,
  shareCopied = false,
  onShareClick,
  onOpenHallMenu,
}: BanquetViewProps) {
  const { state, totals } = banquet;
  const [printHintVisible, setPrintHintVisible] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<
    'included' | 'alcohol' | null
  >(null);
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

  const activeFormatMeta =
    BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
  const activePhotos = BANQUET_VENUE_GALLERIES[state.format];
  const activePhotoIndex = galleryIndexes[state.format] ?? 0;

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

  const handleSelectGuestPreset = (value: number) => {
    banquet.setGuests(value);
    if (value > 35 && state.format === 'floor2') {
      banquet.setFormat('full');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-3 pb-8 sm:px-6">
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
          <span>Площадка и расчёт</span>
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

      {/* Subtab 1: Streamlined Venue + Smart Entry + Calculator */}
      {activeTab === 'venue' ? (
        <div className="mt-4 space-y-5">
          {/* 1. Compact Editorial Hero + Interactive Floor Switcher */}
          <section className="overflow-hidden rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)]">
            <div className="p-4 sm:p-5">
              <p className="text-[11px] font-semibold tracking-wide text-[var(--accent-gold)] uppercase">
                Тихое место в центре · Своя парковка · Строго 18+
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold leading-tight text-[var(--accent-gold-strong)] sm:text-3xl">
                Закрытый банкет или корпоратив
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                Отдельно стоящее 2-этажное здание без соседей, мощная
                вентиляция, качественный звук и кухня без минимального чека.
                Выберите формат, чтобы увидеть фото и условия.
              </p>

              {/* Interactive Floor Switcher Tabs */}
              <div
                role="tablist"
                aria-label="Выбор этажа площадки"
                className="mt-3.5 grid grid-cols-2 gap-2"
              >
                {BANQUET_FORMATS.map((option) => {
                  const isSelected = state.format === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => banquet.setFormat(option.id)}
                      className={`flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        isSelected
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-elevated)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-accent)]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          className={`text-xs font-semibold sm:text-sm ${
                            isSelected
                              ? 'text-[var(--accent-gold-strong)]'
                              : 'text-[var(--ink-primary)]'
                          }`}
                        >
                          {option.id === 'floor2'
                            ? '2-й этаж'
                            : 'Весь лаундж'}
                        </span>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-[var(--ink-on-gold)]'
                              : 'border-[var(--border-strong)] text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        {option.capacityShort}
                      </span>
                      <span className="mt-1 text-sm font-bold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
                        {option.pricePer6Hours.toLocaleString('ru-RU')} ₽{' '}
                        <span className="text-[11px] font-normal text-[var(--ink-muted)]">
                          / 6 ч
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live Venue Photo Carousel + Concise Details */}
            <div className="grid grid-cols-1 border-t border-[var(--border-subtle)] lg:grid-cols-12">
              <div className="lg:col-span-6">
                <VenuePhotoCarousel
                  title={activeFormatMeta.title}
                  photos={activePhotos}
                  activeIndex={activePhotoIndex}
                  onIndexChange={(nextIndex) =>
                    setGalleryIndexes((prev) => ({
                      ...prev,
                      [state.format]: nextIndex,
                    }))
                  }
                  onOpenLightbox={(index) =>
                    setLightboxState({
                      format: state.format,
                      title: activeFormatMeta.title,
                      index,
                    })
                  }
                />
              </div>

              <div className="flex flex-col justify-between p-4 sm:p-5 lg:col-span-6">
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-[var(--accent-gold-strong)] sm:text-lg">
                      {activeFormatMeta.title}
                    </h3>
                    <span className="text-xs font-medium text-[var(--ink-muted)]">
                      Продление{' '}
                      <span className="whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
                        {BANQUET_EXTENSION_PRICE_PER_HOUR.toLocaleString('ru-RU')}{' '}
                        ₽/ч
                      </span>
                    </span>
                  </div>

                  <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {activeFormatMeta.bullets.slice(0, 3).map((bullet) => (
                      <li key={bullet} className="flex items-start gap-2">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                          aria-hidden="true"
                        />
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Quick occasion chips synced with calculator */}
                <div className="mt-3.5 border-t border-[var(--border-subtle)] pt-3">
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Выберите повод для расчёта:
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {SCENARIO_SHORTCUTS.map((scenario) => {
                      const isActive = state.occasion === scenario;
                      return (
                        <button
                          key={scenario}
                          type="button"
                          onClick={() => banquet.setOccasion(scenario)}
                          className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                            isActive
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          {scenario}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. SMART ENTRY — Immediately below Floor Switcher (Screens 1–2 on mobile) */}
          <section
            aria-label="Выбор формата заявки"
            className="space-y-2.5"
          >
            <div>
              <h3 className="text-base font-semibold text-[var(--ink-primary)] sm:text-lg">
                Планируете праздник или корпоратив?
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Выберите удобный формат — можно просто прицениться за полминуты
                или сразу собрать вечер до мелочей.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {/* Branch A — 30-sec Quick Estimate */}
              <button
                type="button"
                onClick={onOpenQuickEstimate}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4 text-left transition-colors hover:border-[var(--accent-gold)] sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold)]">
                      <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>За 30 секунд</span>
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      4 коротких вопроса
                    </span>
                  </div>

                  <p className="mt-2 text-base font-bold leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent-gold-strong)]">
                    Узнать цену и свободную дату
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    4 коротких вопроса на 30 секунд. Проверим календарь и
                    прикинем бюджет без навязчивых звонков.
                  </p>
                </div>

                <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)]">
                  <span>Быстрый расчёт</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>

              {/* Branch B — Full 5-Step Interactive Brief */}
              <button
                type="button"
                onClick={onProceedToBooking}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent-gold)] hover:bg-[var(--bg-elevated)] sm:p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)]">
                      <ClipboardList
                        className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>5 лёгких шагов</span>
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Точная смета + PDF
                    </span>
                  </div>

                  <p className="mt-2 text-base font-bold leading-snug text-[var(--ink-primary)] group-hover:text-[var(--accent-gold-strong)]">
                    Собрать вечер под ключ
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    5 лёгких шагов по залу, бару и программе. Можно пропускать
                    то, с чем ещё не определились.
                  </p>
                </div>

                <span className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)]">
                  <span>Начать сборку</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </button>
            </div>
          </section>

          {/* 3. Compact 2-Row Accordion for Terms & Own Alcohol (replaces 2 tall open cards) */}
          <section
            aria-label="Условия аренды и алкоголя"
            className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
          >
            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'included'}
                onClick={() =>
                  setOpenAccordion((prev) =>
                    prev === 'included' ? null : 'included',
                  )
                }
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] sm:text-sm">
                  <Check
                    className="h-4 w-4 shrink-0 text-[var(--status-open)]"
                    aria-hidden="true"
                  />
                  <span>Что уже включено в стоимость аренды</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                    openAccordion === 'included' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openAccordion === 'included' ? (
                <ul className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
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
              ) : null}
            </div>

            <div>
              <button
                type="button"
                aria-expanded={openAccordion === 'alcohol'}
                onClick={() =>
                  setOpenAccordion((prev) =>
                    prev === 'alcohol' ? null : 'alcohol',
                  )
                }
                className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-elevated)]"
              >
                <span className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-primary)] sm:text-sm">
                  <Wine
                    className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Свой алкоголь (400 / 500 ₽), напитки и доп. опции</span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform ${
                    openAccordion === 'alcohol' ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>
              {openAccordion === 'alcohol' ? (
                <ul className="space-y-2 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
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
              ) : null}
            </div>
          </section>

          {/* 4. Interactive Calendar + Compact Calculator Parameters */}
          <div className="space-y-4">
            <div className="flex items-center gap-2 pt-1">
              <SlidersHorizontal
                className="h-4 w-4 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-[var(--ink-secondary)]">
                Или прикиньте точную смету и дату самостоятельно
              </h3>
            </div>

            <BanquetCalendar
              selectedDate={state.selectedDate}
              onSelectDate={banquet.setSelectedDate}
            />

            {/* Parameters Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
              <h3 className="text-base font-semibold text-[var(--accent-gold-strong)] sm:text-lg">
                Параметры вечера
              </h3>

              {/* Quick Guest Chips */}
              <div className="mt-3 grid grid-cols-4 gap-1.5">
                {GUEST_RANGE_CHIPS.map((chip) => {
                  const isActive =
                    (chip.value === 15 && state.guests <= 20) ||
                    (chip.value === 28 &&
                      state.guests > 20 &&
                      state.guests <= 35) ||
                    (chip.value === 45 &&
                      state.guests > 35 &&
                      state.guests <= 50) ||
                    (chip.value === 55 && state.guests > 50);

                  return (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => handleSelectGuestPreset(chip.value)}
                      className={`min-h-[38px] rounded-xl border px-2 text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {/* Guests 5-60 */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                      <Users
                        className="h-4 w-4 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      Гостей
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => banquet.setGuests(state.guests - 1)}
                        disabled={state.guests <= BANQUET_MIN_GUESTS}
                        aria-label="Уменьшить количество гостей"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[40px] text-center text-base font-bold text-[var(--accent-gold-strong)] tabular-nums">
                        {state.guests}
                      </span>
                      <button
                        type="button"
                        onClick={() => banquet.setGuests(state.guests + 1)}
                        disabled={state.guests >= BANQUET_MAX_GUESTS}
                        aria-label="Увеличить количество гостей"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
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
                    className="mt-2.5 w-full accent-[var(--accent-gold)]"
                  />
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
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="min-w-[40px] text-center text-base font-bold text-[var(--accent-gold-strong)] tabular-nums">
                        {state.hours} ч
                      </span>
                      <button
                        type="button"
                        onClick={() => banquet.setHours(state.hours + 1)}
                        disabled={state.hours >= BANQUET_MAX_HOURS}
                        aria-label="Увеличить длительность"
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] disabled:opacity-35"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs text-[var(--ink-muted)] tabular-nums">
                    {totals.extraHours > 0
                      ? `Продление: +${totals.extraHours} ч (+${totals.extraRent.toLocaleString('ru-RU')} ₽)`
                      : 'Базовый пакет 6 ч · продление 5 000 ₽/ч'}
                  </p>
                </div>

                {/* Start time */}
                <div>
                  <label
                    htmlFor="banquet-start-time"
                    className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
                  >
                    Время начала
                  </label>
                  <select
                    id="banquet-start-time"
                    value={state.startTime}
                    onChange={(event) =>
                      banquet.setStartTime(event.target.value)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[16px] text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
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
                    className="mb-1 block text-xs font-medium text-[var(--ink-muted)]"
                  >
                    Повод мероприятия
                  </label>
                  <select
                    id="banquet-occasion"
                    value={state.occasion}
                    onChange={(event) =>
                      banquet.setOccasion(event.target.value)
                    }
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[16px] text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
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
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--accent-gold-strong)] sm:text-lg">
                  Расчёт кухни
                </h3>
                <span className="text-[11px] text-[var(--ink-muted)]">
                  Шеф Антон Чистяков · без мин. чека
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => banquet.setKitchenMode('preset')}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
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
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                    state.kitchenMode === 'custom'
                      ? 'lounge-gold-cta border-transparent'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
                  }`}
                >
                  Собрать блюда
                </button>
              </div>

              {state.kitchenMode === 'preset' ? (
                <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-3">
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
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                              {preset.title}
                            </p>
                            <span className="text-[11px] font-medium text-[var(--accent-gold)]">
                              {preset.outputPerGuest}
                            </span>
                          </div>
                          <p className="mt-1 text-base font-bold text-[var(--ink-primary)] tabular-nums">
                            ~ {preset.pricePerGuest.toLocaleString('ru-RU')} ₽{' '}
                            <span className="text-xs font-normal text-[var(--ink-muted)]">
                              / гость
                            </span>
                          </p>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                            {preset.description}
                          </p>
                        </div>

                        <p className="mt-2.5 border-t border-[var(--border-subtle)] pt-2 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] tabular-nums">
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
                <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                        {totals.customItemsCount > 0
                          ? `Выбрано ${totals.customItemsCount} порц. на ${totals.kitchenCost.toLocaleString('ru-RU')} ₽`
                          : 'Можно собрать меню сейчас или обсудить позже'}
                      </p>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        Добавьте только те блюда, которые нужны вашим гостям.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTabChange('menu')}
                      className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-xs font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--accent-gold)] hover:text-[var(--ink-on-gold)] sm:text-sm"
                    >
                      <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                      <span>Открыть банкетное меню</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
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

      {/* Bottom Summary Calculation Card (visible on BOTH tabs, mobile bugs fixed) */}
      <section
        aria-label="Итоговый расчёт банкета"
        className="mt-6 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4 shadow-[var(--shadow-card)] sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h3 className="text-base font-bold text-[var(--accent-gold-strong)] sm:text-lg">
              Предварительный расчёт
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-muted)] tabular-nums">
              {state.selectedDate
                ? `Дата: ${formatRuDate(state.selectedDate)}`
                : 'Дата пока не выбрана'}{' '}
              · {state.guests} гост. · {state.hours} ч
            </p>
          </div>

          <span className="shrink-0 text-xs whitespace-nowrap text-[var(--ink-muted)] tabular-nums">
            ~ {totals.perGuestCost.toLocaleString('ru-RU')} ₽ / гость
          </span>
        </div>

        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[var(--ink-secondary)]">
              Аренда ({activeFormatMeta.id === 'floor2' ? '2-й этаж' : 'Весь зал'}, {state.hours} ч)
            </span>
            <span className="shrink-0 font-semibold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
              {totals.totalRent.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[var(--ink-secondary)]">
              {state.kitchenMode === 'preset' ? (
                'Кухня (по ориентиру)'
              ) : totals.customItemsCount > 0 ? (
                `Кухня (${totals.customItemsCount} порц.)`
              ) : (
                <button
                  type="button"
                  onClick={() => onTabChange('menu')}
                  className="text-left underline decoration-dotted underline-offset-4 hover:text-[var(--accent-gold-strong)]"
                >
                  Кухня (без предзаказа — выбрать блюда)
                </button>
              )}
            </span>
            <span className="shrink-0 font-semibold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
              {totals.kitchenCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-3 border-t border-[var(--border-subtle)] pt-2.5">
            <span className="font-semibold text-[var(--ink-primary)]">
              Итого по смете
            </span>
            <span className="font-display shrink-0 text-2xl font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums sm:text-3xl">
              {totals.totalCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs sm:text-sm">
            <span className="min-w-0 leading-snug text-[var(--ink-secondary)]">
              Предоплата для фиксации даты (50% аренды)
            </span>
            <span className="shrink-0 font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
              {totals.prepay.toLocaleString('ru-RU')} ₽
            </span>
          </div>
        </div>

        {/* Clean non-overflowing CTA controls */}
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onProceedToBooking}
            className="lounge-gold-cta flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-semibold leading-snug transition-opacity hover:opacity-95 active:scale-[0.99]"
          >
            <span>Собрать банкет (5 шагов)</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenQuickEstimate}
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 py-2.5 text-center text-xs font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] sm:text-sm"
          >
            <Zap
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span>Быстро за 30 сек</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            aria-label="Печать или сохранить PDF"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
          >
            <Printer
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <span>PDF</span>
          </button>
        </div>

        {printHintVisible ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--accent-gold-strong)]">
            Если печать недоступна в этом браузере, пройдите 5-шаговый бриф —
            PDF-смета сформируется и отправится управляющему автоматически.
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
