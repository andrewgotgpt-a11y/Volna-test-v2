import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Loader2,
  MessageCircle,
  Phone,
  Send,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import { PHONE_TEL, TG_MANAGER } from '../../config/appConfig';
import {
  BANQUET_FORMATS,
  BANQUET_MAX_GUESTS,
  BANQUET_MIN_GUESTS,
  BANQUET_OCCASIONS,
  BANQUET_PRESETS,
} from '../../data/banquetMenu';
import { submitQuickEstimate } from '../../services/api';
import type { LegalModalType, VkAppModule } from '../../types/app';
import {
  CONTACT_CHANNEL_OPTIONS,
  GUEST_RANGE_CHIPS,
  type ContactChannel,
  type QuickEstimateHandoffData,
  type QuickEstimatePayload,
} from '../../types/brief';
import { trackMetrikaGoal } from '../../utils/analytics';
import { getVenueScheduleStatus } from '../../utils/schedule';
import { BanquetCalendar } from './BanquetCalendar';
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface QuickEstimateModalProps {
  isOpen: boolean;
  banquet: BanquetApi;
  defaultGuestName?: string;
  vkModule: VkAppModule;
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
  onUpgradeToFullBrief: (handoff: QuickEstimateHandoffData) => void;
  onClose: () => void;
}

const QUICK_OCCASIONS = [
  'День рождения',
  'Корпоратив',
  'Свадебное торжество',
  'Мальчишник / девичник',
  'Встреча друзей / выпускников',
  'Закрытая вечеринка',
  'Другой повод',
] as const;

function buildQuickCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `#QK-${digits}`;
}

export function QuickEstimateModal({
  isOpen,
  banquet,
  defaultGuestName = '',
  vkModule,
  onOpenLegalModal,
  onUpgradeToFullBrief,
  onClose,
}: QuickEstimateModalProps) {
  const { state } = banquet;

  const [dateUndecided, setDateUndecided] = useState<boolean>(
    !state.selectedDate,
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(
    state.selectedDate,
  );
  const [calendarOpen, setCalendarOpen] = useState<boolean>(
    Boolean(state.selectedDate),
  );
  const [guestsUndecided, setGuestsUndecided] = useState<boolean>(false);
  const [guests, setGuests] = useState<number>(
    Math.min(BANQUET_MAX_GUESTS, state.guests),
  );
  const [occasion, setOccasion] = useState<string>(
    BANQUET_OCCASIONS.includes(state.occasion)
      ? state.occasion
      : QUICK_OCCASIONS[0],
  );
  const [contactName, setContactName] = useState<string>(
    defaultGuestName.trim(),
  );
  const [contactValue, setContactValue] = useState<string>('');
  const [preferredChannel, setPreferredChannel] =
    useState<ContactChannel>('Telegram');
  const [consent152fz, setConsent152fz] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);

  const recommendedFormat = useMemo(() => {
    const id = !guestsUndecided && guests > 35 ? 'full' : state.format;
    return BANQUET_FORMATS.find((f) => f.id === id) ?? BANQUET_FORMATS[0];
  }, [guests, guestsUndecided, state.format]);

  const mediumPreset = BANQUET_PRESETS[1] ?? BANQUET_PRESETS[0];
  const estimatedRent = recommendedFormat.pricePer6Hours;
  const estimatedKitchen = mediumPreset.pricePerGuest * guests;
  const estimatedTotal = estimatedRent + estimatedKitchen;
  const estimatedPrepay = Math.round(estimatedRent * 0.5);

  const activeRangeLabel = useMemo(() => {
    if (guestsUndecided) return 'Пока не знаем';
    if (guests <= 20) return 'До 20 гостей';
    if (guests <= 35) return '20–35 гостей';
    if (guests <= 50) return '35–50 гостей';
    return '50+ гостей (фуршет)';
  }, [guests, guestsUndecided]);

  const handoffData = useMemo<QuickEstimateHandoffData>(
    () => ({
      dateIso: dateUndecided ? null : selectedDate,
      dateUndecided,
      guests,
      guestsUndecided,
      occasion,
      contactName: contactName.trim(),
      contactValue: contactValue.trim(),
      preferredChannel,
    }),
    [
      contactName,
      contactValue,
      dateUndecided,
      guests,
      guestsUndecided,
      occasion,
      preferredChannel,
      selectedDate,
    ],
  );

  const handleSelectDateFromCal = (iso: string | null) => {
    setSelectedDate(iso);
    setDateUndecided(!iso);
    banquet.setSelectedDate(iso);
  };

  const handleSelectGuestChip = (value: number) => {
    setGuestsUndecided(false);
    setGuests(value);
    banquet.setGuests(value);
    if (value > 35 && state.format === 'floor2') {
      banquet.setFormat('full');
    }
  };

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!contactName.trim()) {
      setErrorMessage('Укажите, пожалуйста, как к вам обращаться.');
      return;
    }
    if (contactValue.trim().length < 3) {
      setErrorMessage('Оставьте телефон или @telegram, чтобы мы ответили.');
      return;
    }
    if (!consent152fz) {
      setErrorMessage(
        'Подтвердите согласие на обработку персональных данных, чтобы отправить запрос.',
      );
      return;
    }

    setSubmitting(true);
    const code = buildQuickCode();
    const pendingClarification: string[] = [];
    if (dateUndecided || !selectedDate) {
      pendingClarification.push('Дата мероприятия (гость пока выбирает)');
    }
    if (guestsUndecided) {
      pendingClarification.push('Примерное количество гостей (пока не знают)');
    }
    pendingClarification.push(
      'Детали по меню, алкоголю и программе (быстрый расчёт за 30 сек)',
    );

    const sourceLabel =
      vkModule === 'vk-banquet'
        ? 'VK Mini App (Банкеты · Быстрый расчёт)'
        : 'Сайт (Банкеты · Быстрый расчёт)';

    const summaryLines = [
      `⚡ Быстрый расчёт ${code} (30 сек)`,
      `Дата: ${dateUndecided || !selectedDate ? 'Дата пока не выбрана' : formatRuDate(selectedDate)}`,
      `Гостей: ${guestsUndecided ? 'Пока не знаем' : `~${guests} чел. (${activeRangeLabel})`}`,
      `Повод: ${occasion} (строго 18+)`,
      `Ориентир площадки: ${recommendedFormat.title} (6 ч) — ${estimatedRent.toLocaleString('ru-RU')} ₽`,
      `Ориентир с кухней: ~${estimatedTotal.toLocaleString('ru-RU')} ₽ (предоплата 50% аренды: ${estimatedPrepay.toLocaleString('ru-RU')} ₽)`,
      `Контакт: ${contactName.trim()} · ${contactValue.trim()} (${preferredChannel})`,
    ];

    const payload: QuickEstimatePayload = {
      type: 'banquet',
      funnel_mode: 'quick_estimate',
      lead_intent: 'price_inquiry',
      pending_clarification: pendingClarification,
      code,
      dateIso: dateUndecided || !selectedDate ? '' : selectedDate,
      date:
        dateUndecided || !selectedDate
          ? 'Дата пока не выбрана'
          : formatRuDate(selectedDate),
      guests: guestsUndecided ? 0 : guests,
      guestsRangeLabel: activeRangeLabel,
      hours: 6,
      startTime: state.startTime,
      occasion,
      format: recommendedFormat.id,
      formatLabel: recommendedFormat.title,
      kitchenMode: 'preset',
      kitchenSummary: `Ориентир «${mediumPreset.title}» (быстрый запрос)`,
      rentCost: estimatedRent,
      kitchenCost: estimatedKitchen,
      totalCost: estimatedTotal,
      prepay: estimatedPrepay,
      name: contactName.trim(),
      contact: contactValue.trim(),
      channel: preferredChannel,
      wishes: `⚡ Быстрый расчёт за 30 сек · ${activeRangeLabel}`,
      text: summaryLines.join('\n'),
      consent152fz: true,
      source: vkModule,
      sourceLabel,
      moscowTime: getVenueScheduleStatus().moscowTime,
      createdAt: new Date().toISOString(),
    };

    try {
      await submitQuickEstimate(payload);
      if (!guestsUndecided) {
        banquet.setGuests(guests);
      }
      banquet.setOccasion(occasion);
      trackMetrikaGoal('banquet_quick_estimate_submit', {
        guests: guestsUndecided ? 0 : guests,
        hasDate: Boolean(!dateUndecided && selectedDate),
      });
      setSubmittedCode(code);
    } finally {
      setSubmitting(false);
    }
  };

  const telegramDirectUrl = useMemo(() => {
    const text = `Здравствуйте! Отправил(а) быстрый расчёт ${submittedCode ?? ''}: ${
      dateUndecided || !selectedDate
        ? 'дата пока не выбрана'
        : formatRuDate(selectedDate)
    }, ${guestsUndecided ? 'число гостей уточняем' : `~${guests} гостей`}, повод: ${occasion}.`;
    return `${TG_MANAGER}?text=${encodeURIComponent(text)}`;
  }, [
    dateUndecided,
    guests,
    guestsUndecided,
    occasion,
    selectedDate,
    submittedCode,
  ]);

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        submittedCode
          ? 'Заявка у нас — уже смотрим календарь'
          : 'Проверим дату и сориентируем по бюджету'
      }
      subtitle={
        submittedCode
          ? `Номер обращения ${submittedCode}`
          : '4 коротких вопроса на 30 секунд · Без обязательств'
      }
      maxWidthClass="max-w-xl"
    >
      {submittedCode ? (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[color-mix(in_srgb,var(--status-open)_35%,transparent)] bg-[var(--status-open-bg)] p-4">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-open)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Заявка {submittedCode} уже у управляющего
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Ответим вам в{' '}
                  <strong className="text-[var(--ink-primary)]">
                    {preferredChannel}
                  </strong>{' '}
                  с ориентиром по бюджету и свободным окнам. Без навязчивых
                  звонков.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[var(--ink-muted)]">
                Аренда ({recommendedFormat.title}, 6 ч)
              </span>
              <span className="shrink-0 font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                {estimatedRent.toLocaleString('ru-RU')} ₽
              </span>
            </div>
            {!guestsUndecided ? (
              <div className="mt-1.5 flex items-baseline justify-between gap-2">
                <span className="text-[var(--ink-muted)]">
                  Ориентир с кухней на ~{guests} гостей
                </span>
                <span className="shrink-0 font-semibold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
                  ~{estimatedTotal.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            ) : null}
          </div>

          {/* Soft Upsell to Full 5-Step Brief */}
          <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-start gap-2.5">
              <Sparkles
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                  Уже знаете детали по еде и алкоголю?
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  Перенесём вашу дату, гостей и контакт в 5-шаговый конструктор
                  — подготовим точную PDF-смету и план вечера.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onUpgradeToFullBrief(handoffData)}
              className="lounge-gold-cta mt-3 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-semibold leading-snug transition-opacity hover:opacity-95"
            >
              <ClipboardList className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Хочу сразу указать детали по бару и программе</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href={telegramDirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)]"
            >
              <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Написать в Telegram сразу</span>
            </a>

            <a
              href={PHONE_TEL}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
            >
              <Phone
                className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Позвонить управляющему</span>
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Live rough estimate strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 font-medium text-[var(--ink-secondary)]">
              <Zap
                className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>
                {recommendedFormat.title}
                {guestsUndecided ? '' : ` · ~${guests} гост.`}
              </span>
            </span>
            <span className="shrink-0 font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
              аренда {estimatedRent.toLocaleString('ru-RU')} ₽ / 6 ч
            </span>
          </div>

          {/* 1. Date or "Дата пока не выбрана" */}
          <section className="space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                1. Когда планируете?
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Можно выбрать конкретный день в календаре или отметить, что дата
                пока в поиске.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setDateUndecided(true);
                  setSelectedDate(null);
                  setCalendarOpen(false);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  dateUndecided
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                }`}
              >
                {dateUndecided ? (
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : null}
                <span>Дата пока не выбрана</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDateUndecided(false);
                  setCalendarOpen((prev) => !prev || !selectedDate);
                }}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  !dateUndecided
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                }`}
              >
                <CalendarDays
                  className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>
                  {!dateUndecided && selectedDate
                    ? formatRuDate(selectedDate)
                    : 'Выбрать дату'}
                </span>
              </button>
            </div>

            {calendarOpen && !dateUndecided ? (
              <div className="pt-1">
                <BanquetCalendar
                  compact
                  selectedDate={selectedDate}
                  onSelectDate={handleSelectDateFromCal}
                />
              </div>
            ) : null}
          </section>

          {/* 2. Guests count chips + "Пока не знаем" + slider up to 60 */}
          <section className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                  2. Сколько будет гостей?
                </h3>
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  2-й этаж комфортен до 35 чел., всё здание — до 50 чел. (50+
                  под фуршет). Строго 18+.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                {guestsUndecided ? 'Уточним' : guests}
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {GUEST_RANGE_CHIPS.map((chip) => {
                const isSelected =
                  !guestsUndecided &&
                  ((chip.value === 15 && guests <= 20) ||
                    (chip.value === 28 && guests > 20 && guests <= 35) ||
                    (chip.value === 45 && guests > 35 && guests <= 50) ||
                    (chip.value === 55 && guests > 50));

                return (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleSelectGuestChip(chip.value)}
                    className={`min-h-[40px] flex-1 basis-[calc(50%-6px)] rounded-xl border px-2.5 py-2 text-center text-xs font-semibold transition-colors sm:basis-auto ${
                      isSelected
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setGuestsUndecided(true)}
                className={`min-h-[40px] rounded-xl border px-3 py-2 text-center text-xs font-medium transition-colors ${
                  guestsUndecided
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)] hover:border-[var(--border-accent)]'
                }`}
              >
                Пока не знаем
              </button>
            </div>

            {!guestsUndecided ? (
              <input
                type="range"
                min={BANQUET_MIN_GUESTS}
                max={BANQUET_MAX_GUESTS}
                value={guests}
                onChange={(event) =>
                  handleSelectGuestChip(Number(event.target.value))
                }
                aria-label="Количество гостей"
                className="w-full accent-[var(--accent-gold)]"
              />
            ) : null}
          </section>

          {/* 3. Occasion chips */}
          <section className="space-y-2">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                3. Какой повод?
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Поможет предложить подходящую рассадку и формат меню.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_OCCASIONS.map((item) => {
                const isSelected = occasion === item;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setOccasion(item)}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:border-[var(--border-accent)]'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Contact */}
          <section className="space-y-2.5">
            <div>
              <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                4. Куда прислать расчёт?
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                Напишем в мессенджер без навязчивых звонков.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="Ваше имя"
                autoComplete="name"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
              />
              <input
                type="text"
                value={contactValue}
                onChange={(e) => setContactValue(e.target.value)}
                placeholder="Телефон или @telegram"
                autoComplete="tel"
                className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--ink-muted)]">
                Удобнее в:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CONTACT_CHANNEL_OPTIONS.map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => setPreferredChannel(ch)}
                    className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                      preferredChannel === ch
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                    }`}
                  >
                    {ch}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--ink-secondary)]">
              <input
                type="checkbox"
                checked={consent152fz}
                onChange={(e) => setConsent152fz(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[var(--accent-gold)]"
              />
              <span className="leading-relaxed">
                Согласен(на) на{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenLegalModal('consent');
                  }}
                  className="text-[var(--accent-gold-strong)] underline underline-offset-2"
                >
                  обработку персональных данных
                </button>{' '}
                и учитываю, что площадка работает строго 18+.
              </span>
            </label>
          </section>

          {errorMessage ? (
            <p className="rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-3.5 py-2.5 text-xs text-[var(--status-closed)]">
              {errorMessage}
            </p>
          ) : null}

          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleSubmit()}
              disabled={submitting}
              className="lounge-gold-cta flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-center text-sm font-semibold leading-snug transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Отправляем запрос…</span>
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Получить расчёт</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onUpgradeToFullBrief(handoffData)}
              className="flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[var(--ink-muted)] transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              <span>
                Уже знаете детали по еде и алкоголю? Перейти к подробному брифу
              </span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </SheetModal>
  );
}
