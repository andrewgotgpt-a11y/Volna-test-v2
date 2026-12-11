import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Maximize2,
  Minus,
  Plus,
  Printer,
  Send,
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
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface BanquetViewProps {
  banquet: BanquetApi;
  activeTab: BanquetTab;
  onTabChange: (tab: BanquetTab) => void;
  menuSearchQuery: string;
  onMenuSearchChange: (value: string) => void;
  activeMenuCategory: BanquetCategoryId;
  onMenuCategoryChange: (categoryId: BanquetCategoryId) => void;
  onOpenLeadModal: () => void;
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
  onOpenLeadModal,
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
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-white/[0.08] bg-[#171b22] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'venue'}
          onClick={() => onTabChange('venue')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:text-sm ${
            activeTab === 'venue'
              ? 'border border-[#c5a059]/50 bg-[#1c212b] text-[#f3e1b9]'
              : 'text-white/70 hover:text-white'
          }`}
        >
          <span aria-hidden="true">📅</span>
          <span>Площадка и даты</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'menu'}
          onClick={() => onTabChange('menu')}
          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors sm:text-sm ${
            activeTab === 'menu'
              ? 'border border-[#c5a059]/50 bg-[#1c212b] text-[#f3e1b9]'
              : 'text-white/70 hover:text-white'
          }`}
        >
          <span aria-hidden="true">🍽</span>
          <span>Банкетное меню</span>
          {totals.customItemsCount > 0 ? (
            <span className="rounded-md bg-[#c5a059] px-1.5 py-0.5 text-[10px] font-bold text-[#111317] tabular-nums">
              {totals.customItemsCount}
            </span>
          ) : null}
        </button>
      </div>

      {/* Subtab 1: Venue & Dates */}
      {activeTab === 'venue' ? (
        <div className="mt-4 space-y-5">
          {/* Intro header */}
          <div className="rounded-2xl border border-[#c5a059]/30 bg-[#171b22] p-4 sm:p-5">
            <p className="text-xs font-medium text-[#c5a059]">
              Отдельно стоящее 2-этажное здание · Центр города без соседей
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#f3e1b9] sm:text-3xl">
              Закрытие площадки под ваше мероприятие
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/70 sm:text-sm">
              Дни рождения, корпоративы, свадебные ужины и закрытые вечеринки
              без посторонних гостей и ограничений по шуму. Базовая аренда 6
              часов, продление —{' '}
              <span className="font-semibold text-[#f3e1b9] tabular-nums">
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
              const activePhoto = photos[currentIdx] ?? photos[0];

              const stepPhoto = (delta: number) => {
                setGalleryIndexes((prev) => ({
                  ...prev,
                  [option.id]:
                    ((prev[option.id] ?? 0) + delta + photos.length) %
                    photos.length,
                }));
              };

              return (
                <article
                  key={option.id}
                  className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition-colors ${
                    isSelected
                      ? 'border-[#c5a059] bg-[#1c212b]'
                      : 'border-white/[0.08] bg-[#171b22] hover:border-[#c5a059]/40'
                  }`}
                >
                  {/* Real hall photo gallery header */}
                  {activePhoto ? (
                    <div
                      data-theme-lock="dark"
                      className="relative aspect-[16/10] w-full overflow-hidden bg-[#111317]"
                    >
                      <img
                        src={activePhoto.src}
                        alt={activePhoto.alt}
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                        onClick={() =>
                          setLightboxState({
                            format: option.id,
                            title: option.title,
                            index: currentIdx,
                          })
                        }
                        className="h-full w-full cursor-pointer object-cover transition-transform duration-300 hover:scale-[1.02]"
                      />

                      {/* Bottom dark scrim + caption */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#0d1015]/92 via-[#0d1015]/50 to-transparent"
                      />

                      {/* Top right fullscreen button */}
                      <button
                        type="button"
                        onClick={() =>
                          setLightboxState({
                            format: option.id,
                            title: option.title,
                            index: currentIdx,
                          })
                        }
                        aria-label={`Открыть фото крупно: ${option.title}`}
                        className="absolute top-2.5 right-2.5 flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-[#111317]/75 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
                      >
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      </button>

                      {/* Bottom caption + gallery prev/next controls */}
                      <div className="absolute inset-x-2.5 bottom-2 flex items-end justify-between gap-2">
                        <p className="line-clamp-1 text-[11px] font-medium text-[#f5efe4] drop-shadow">
                          {activePhoto.caption}
                        </p>

                        {photos.length > 1 ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stepPhoto(-1)}
                              aria-label={`Предыдущее фото: ${option.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
                            >
                              <ChevronLeft
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </button>
                            <span className="min-w-[34px] text-center text-[11px] font-semibold text-[#f3e1b9] tabular-nums drop-shadow">
                              {currentIdx + 1}/{photos.length}
                            </span>
                            <button
                              type="button"
                              onClick={() => stepPhoto(1)}
                              aria-label={`Следующее фото: ${option.title}`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9]"
                            >
                              <ChevronRight
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {/* Selectable card body */}
                  <button
                    type="button"
                    onClick={() => banquet.setFormat(option.id)}
                    aria-pressed={isSelected}
                    className="flex flex-1 flex-col justify-between p-4 text-left sm:p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-[#c5a059]">
                          {option.badge}
                        </span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                            isSelected
                              ? 'border-[#c5a059] bg-[#c5a059] text-[#111317]'
                              : 'border-white/20 text-transparent'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
                          {option.title}
                        </h3>
                        <span className="text-xs font-medium text-white/60">
                          {option.capacityShort}
                        </span>
                      </div>

                      <p className="mt-1 text-lg font-bold text-white tabular-nums">
                        {option.pricePer6Hours.toLocaleString('ru-RU')} ₽{' '}
                        <span className="text-xs font-normal text-white/55">
                          / 6 часов закрытия
                        </span>
                      </p>

                      <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-white/75">
                        {option.bullets.map((bullet) => (
                          <li key={bullet} className="flex items-start gap-2">
                            <span
                              className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c5a059]"
                              aria-hidden="true"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <p className="mt-3 border-t border-white/[0.08] pt-2.5 text-xs italic text-white/55">
                      {option.summary}
                    </p>
                  </button>
                </article>
              );
            })}
          </div>

          {/* Included in rent + Own alcohol terms from PDF */}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#171b22] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f3e1b9]">
                <Check className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                <span>Что уже включено в стоимость аренды</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-white/75">
                {BANQUET_INCLUDED_IN_RENT.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#34d399]"
                      aria-hidden="true"
                    />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#171b22] p-4 sm:p-5">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-[#f3e1b9]">
                <Wine className="h-4 w-4 text-[#c5a059]" aria-hidden="true" />
                <span>Напитки, свой алкоголь и опции</span>
              </h3>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-white/75">
                {BANQUET_ALCOHOL_AND_OPTIONS.map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c5a059]"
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
          <div className="rounded-2xl border border-white/[0.08] bg-[#171b22] p-4 sm:p-5">
            <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
              Параметры мероприятия
            </h3>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Guests 5-80 */}
              <div className="rounded-xl border border-white/[0.08] bg-[#1c212b] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-white/75">
                    <Users
                      className="h-4 w-4 text-[#c5a059]"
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
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] text-white/80 hover:border-[#c5a059]/45 hover:text-[#f3e1b9] disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[44px] text-center text-base font-bold text-[#f3e1b9] tabular-nums">
                      {state.guests}
                    </span>
                    <button
                      type="button"
                      onClick={() => banquet.setGuests(state.guests + 1)}
                      disabled={state.guests >= BANQUET_MAX_GUESTS}
                      aria-label="Увеличить количество гостей"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] text-white/80 hover:border-[#c5a059]/45 hover:text-[#f3e1b9] disabled:opacity-35"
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
                  className="mt-3 w-full accent-[#c5a059]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-white/40 tabular-nums">
                  <span>{BANQUET_MIN_GUESTS} чел.</span>
                  <span>{BANQUET_MAX_GUESTS} чел.</span>
                </div>
              </div>

              {/* Duration 6-12 h */}
              <div className="rounded-xl border border-white/[0.08] bg-[#1c212b] p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-white/75">
                    <Clock
                      className="h-4 w-4 text-[#c5a059]"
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
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] text-white/80 hover:border-[#c5a059]/45 hover:text-[#f3e1b9] disabled:opacity-35"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="min-w-[44px] text-center text-base font-bold text-[#f3e1b9] tabular-nums">
                      {state.hours} ч
                    </span>
                    <button
                      type="button"
                      onClick={() => banquet.setHours(state.hours + 1)}
                      disabled={state.hours >= BANQUET_MAX_HOURS}
                      aria-label="Увеличить длительность"
                      className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] text-white/80 hover:border-[#c5a059]/45 hover:text-[#f3e1b9] disabled:opacity-35"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-xs text-white/60 tabular-nums">
                  {totals.extraHours > 0
                    ? `Продление: +${totals.extraHours} ч (+${totals.extraRent.toLocaleString('ru-RU')} ₽)`
                    : 'Базовый пакет 6 часов (продление — 5 000 ₽/ч)'}
                </p>
              </div>

              {/* Start time */}
              <div>
                <label
                  htmlFor="banquet-start-time"
                  className="mb-1.5 block text-xs font-medium text-white/65"
                >
                  Время начала
                </label>
                <select
                  id="banquet-start-time"
                  value={state.startTime}
                  onChange={(event) => banquet.setStartTime(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#1c212b] px-3.5 text-[16px] text-white focus:border-[#c5a059]/60 focus:outline-none"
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
                  className="mb-1.5 block text-xs font-medium text-white/65"
                >
                  Повод мероприятия
                </label>
                <select
                  id="banquet-occasion"
                  value={state.occasion}
                  onChange={(event) => banquet.setOccasion(event.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#1c212b] px-3.5 text-[16px] text-white focus:border-[#c5a059]/60 focus:outline-none"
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
          <div className="rounded-2xl border border-white/[0.08] bg-[#171b22] p-4 sm:p-5">
            <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
              Расчёт кухни (Антон Чистяков)
            </h3>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => banquet.setKitchenMode('preset')}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  state.kitchenMode === 'preset'
                    ? 'border-[#c5a059] bg-gradient-to-b from-[#c5a059] to-[#9a7432] text-[#111317]'
                    : 'border-white/[0.08] bg-[#1c212b] text-white/80 hover:text-[#f3e1b9]'
                }`}
              >
                По ориентиру
              </button>

              <button
                type="button"
                onClick={() => banquet.setKitchenMode('custom')}
                className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-colors sm:text-sm ${
                  state.kitchenMode === 'custom'
                    ? 'border-[#c5a059] bg-gradient-to-b from-[#c5a059] to-[#9a7432] text-[#111317]'
                    : 'border-white/[0.08] bg-[#1c212b] text-white/80 hover:text-[#f3e1b9]'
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
                          ? 'border-[#c5a059] bg-[#1c212b]'
                          : 'border-white/[0.08] bg-[#111317]/60 hover:border-[#c5a059]/40'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#f3e1b9]">
                          {preset.title}
                        </p>
                        <p className="mt-1 text-base font-bold text-white tabular-nums">
                          ~ {preset.pricePerGuest.toLocaleString('ru-RU')} ₽{' '}
                          <span className="text-xs font-normal text-white/55">
                            / гость
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#c5a059]">
                          {preset.outputPerGuest}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-white/65">
                          {preset.description}
                        </p>
                      </div>

                      <p className="mt-3 border-t border-white/[0.08] pt-2 text-xs font-medium text-white/80 tabular-nums">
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
              <div className="mt-3.5 rounded-xl border border-white/[0.08] bg-[#1c212b] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#f3e1b9]">
                      {totals.customItemsCount > 0
                        ? `Выбрано ${totals.customItemsCount} порц. на ${totals.kitchenCost.toLocaleString('ru-RU')} ₽`
                        : 'Блюда пока не выбраны'}
                    </p>
                    <p className="mt-0.5 text-xs text-white/60">
                      Без минимального чека по кухне — добавьте в смету только
                      нужные позиции из банкетного меню.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onTabChange('menu')}
                    className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#c5a059]/50 bg-[#171b22] px-4 text-xs font-semibold text-[#f3e1b9] transition-colors hover:bg-[#c5a059] hover:text-[#111317] sm:text-sm"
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
        className="mt-6 rounded-2xl border border-[#c5a059]/40 bg-[#1c212b] p-4 shadow-xl shadow-black/30 sm:p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
              Предварительный расчёт
            </h3>
            <p className="mt-0.5 text-xs text-white/55 tabular-nums">
              Дата: {formatRuDate(state.selectedDate)} · {state.guests} гост. ·{' '}
              {state.hours} ч
            </p>
          </div>

          <span className="text-xs text-white/55 tabular-nums">
            ~ {totals.perGuestCost.toLocaleString('ru-RU')} ₽ / гость
          </span>
        </div>

        <div className="mt-3 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-white/70">
              Аренда площадки ({state.hours} ч)
            </span>
            <span className="font-semibold text-white tabular-nums">
              {totals.totalRent.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-white/70">
              Кухня (
              {state.kitchenMode === 'preset'
                ? 'по ориентиру'
                : `выбрано ${totals.customItemsCount} порц.`}
              )
            </span>
            <span className="font-semibold text-white tabular-nums">
              {totals.kitchenCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-baseline justify-between gap-2 border-t border-white/[0.08] pt-2.5">
            <span className="font-semibold text-white">Итого по смете</span>
            <span className="font-display text-3xl font-bold text-[#f3e1b9] tabular-nums">
              {totals.totalCost.toLocaleString('ru-RU')} ₽
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#c5a059]/25 bg-[#171b22] px-3.5 py-2.5 text-xs sm:text-sm">
            <span className="text-white/75">
              Предоплата для фиксации даты (50% от аренды)
            </span>
            <span className="font-bold text-[#f3e1b9] tabular-nums">
              {totals.prepay.toLocaleString('ru-RU')} ₽
            </span>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <button
            type="button"
            onClick={onOpenLeadModal}
            className="flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold whitespace-nowrap text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99] sm:text-[15px]"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Забронировать дату и отправить смету</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex min-h-[50px] shrink-0 items-center justify-center gap-2 rounded-xl border border-[#c5a059]/45 bg-[#171b22] px-4 text-sm font-semibold whitespace-nowrap text-[#f3e1b9] transition-colors hover:border-[#c5a059] hover:bg-[#141820] active:scale-[0.99]"
          >
            <Printer
              className="h-4 w-4 shrink-0 text-[#c5a059]"
              aria-hidden="true"
            />
            <span>Печать / сохранить PDF</span>
          </button>
        </div>

        {printHintVisible ? (
          <p className="mt-2 text-[11px] leading-relaxed text-[#f3e1b9]/80">
            Если системное окно печати недоступно в этом браузере, нажмите
            «Забронировать дату и отправить смету» — полный текст сметы
            скопируется автоматически.
          </p>
        ) : null}

        <p className="mt-3 text-[11px] leading-relaxed text-white/45">
          {BANQUET_BOOKING_TERMS}
        </p>

        {isVkBanquet && (onShareClick || onOpenHallMenu) ? (
          <div className="mt-4 flex flex-col gap-2 border-t border-white/[0.08] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
            {onShareClick ? (
              <button
                type="button"
                onClick={onShareClick}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#171b22] px-4 text-xs font-medium text-white/85 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
              >
                {shareCopied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[#34d399]"
                      aria-hidden="true"
                    />
                    <span>Ссылка скопирована</span>
                  </>
                ) : (
                  <>
                    <Share2
                      className="h-4 w-4 text-[#c5a059]"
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
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#f3e1b9]/85 underline-offset-4 transition-colors hover:text-[#f3e1b9] hover:underline"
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
