import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
  Send,
  Sparkles,
  UtensilsCrossed,
  Wine,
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
import {
  analyzeEventBriefWithGemini,
  formatAiPlanPlainText,
  submitEventBrief,
} from '../../services/api';
import type { LegalModalType, VkAppModule } from '../../types/app';
import {
  BRIEF_ALCOHOL_CARE_CHECKLIST,
  BRIEF_ALCOHOL_OPTIONS,
  BRIEF_BOTTLE_SERVING_OPTIONS,
  BRIEF_CLOSURE_OPTIONS,
  BRIEF_EQUIPMENT_SOURCE_OPTIONS,
  BRIEF_EXTRA_BAR_POLICY_OPTIONS,
  BRIEF_FOOD_SERVING_OPTIONS,
  BRIEF_HOOKAH_OPTIONS,
  BRIEF_OWN_FOOD_CHECKLIST,
  BRIEF_PAYMENT_OPTIONS,
  BRIEF_PROGRAM_ELEMENTS,
  BRIEF_READINESS_OPTIONS,
  BRIEF_SEATING_PLAN_OPTIONS,
  CONTACT_CHANNEL_OPTIONS,
  GUEST_RANGE_CHIPS,
  INITIAL_EVENT_BRIEF_STATE,
  type BriefClosureFormat,
  type EventBriefAiPlan,
  type EventBriefEstimateSummary,
  type EventBriefFormState,
  type EventBriefPayload,
  type QuickEstimateHandoffData,
} from '../../types/brief';
import { trackMetrikaGoal } from '../../utils/analytics';
import { copyTextToClipboard } from '../../utils/clipboard';
import { getVenueScheduleStatus } from '../../utils/schedule';
import { BanquetCalendar } from './BanquetCalendar';
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface EventBriefModalProps {
  isOpen: boolean;
  banquet: BanquetApi;
  defaultGuestName?: string;
  initialHandoff?: QuickEstimateHandoffData | null;
  vkModule: VkAppModule;
  onOpenBanquetMenu?: () => void;
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
  onClose: () => void;
}

const DRAFT_STORAGE_KEY = 'volna_event_brief_draft_v3';

const QUIZ_STEPS = [
  {
    id: 0,
    short: 'Дата и зал',
    title: 'Дата и пространство',
    subtitle: 'Базовые вводные, чтобы подобрать идеальную посадку под вашу компанию.',
    icon: MapPin,
  },
  {
    id: 1,
    short: 'Кухня',
    title: 'Рассадка и кухня',
    subtitle: 'Продумаем подачу заранее, чтобы блюда появлялись на столах точно в срок и без суеты.',
    icon: UtensilsCrossed,
  },
  {
    id: 2,
    short: 'Бар',
    title: 'Бар, напитки и кальяны',
    subtitle: 'Подготовим нужный запас льда, охладим напитки и настроим комфортные правила счёта.',
    icon: Wine,
  },
  {
    id: 3,
    short: 'Программа',
    title: 'Программа, техника и атмосфера',
    subtitle: 'Отметьте всё, что планируете на вечер — проверим звук, свет и тайминг заранее.',
    icon: Sparkles,
  },
  {
    id: 4,
    short: 'Контакт',
    title: 'Контакт и статус запроса',
    subtitle: 'Последний штрих — зафиксируем, с кем держать связь и на каком этапе вы сейчас.',
    icon: CreditCard,
  },
] as const;

const TIME_SLOTS = [
  '16:00 – 22:00',
  '17:00 – 23:00',
  '18:00 – 00:00',
  '19:00 – 01:00',
  'Пока не решили',
] as const;

function buildBriefId(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `#BR-${randomDigits}`;
}

function buildTimeRangeFromBanquet(
  startTime: string,
  durationHours: number,
): string {
  const [hhRaw, mmRaw] = startTime.split(':');
  const startH = Number(hhRaw);
  const startM = Number(mmRaw);
  if (!Number.isFinite(startH) || !Number.isFinite(startM)) {
    return '18:00 – 00:00';
  }
  const endH = (startH + Math.max(1, Math.round(durationHours))) % 24;
  const endLabel = `${String(endH).padStart(2, '0')}:${String(startM).padStart(2, '0')}`;
  return `${startTime} – ${endLabel}`;
}

function mapBanquetFormatToBrief(
  format: BanquetApi['state']['format'],
): BriefClosureFormat {
  return format === 'floor2'
    ? 'Только 2-й этаж'
    : 'Полное закрытие (1 и 2 этаж)';
}

function createPrefilledState(
  banquet: BanquetApi,
  defaultGuestName = '',
  handoff?: QuickEstimateHandoffData | null,
): EventBriefFormState {
  const { state } = banquet;
  const clampedGuests = Math.min(BANQUET_MAX_GUESTS, state.guests);
  const base: EventBriefFormState = {
    ...INITIAL_EVENT_BRIEF_STATE,
    eventName: state.occasion || 'День рождения',
    dateUndecided: !state.selectedDate,
    eventDate: state.selectedDate || '',
    eventTimeRange: buildTimeRangeFromBanquet(state.startTime, state.hours),
    guestsUndecided: false,
    guestsCount: `${clampedGuests} чел.`,
    closureFormat: mapBanquetFormatToBrief(state.format),
    kitchenChoice: state.kitchenMode === 'custom' ? 'custom' : 'preset',
    contactName: defaultGuestName.trim(),
  };

  if (!handoff) {
    return base;
  }

  const hGuests = Math.min(BANQUET_MAX_GUESTS, handoff.guests);
  return {
    ...base,
    eventName: handoff.occasion || base.eventName,
    dateUndecided: handoff.dateUndecided || !handoff.dateIso,
    eventDate: handoff.dateIso || '',
    guestsUndecided: handoff.guestsUndecided,
    guestsCount: handoff.guestsUndecided ? 'Пока сложно сказать' : `${hGuests} чел.`,
    closureFormat:
      !handoff.guestsUndecided && hGuests > 35
        ? 'Полное закрытие (1 и 2 этаж)'
        : mapBanquetFormatToBrief(state.format),
    contactName: handoff.contactName || base.contactName,
    contactValue: handoff.contactValue || '',
    preferredContactChannel: handoff.preferredChannel,
  };
}

function readStoredDraft(): EventBriefFormState | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EventBriefFormState> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      ...INITIAL_EVENT_BRIEF_STATE,
      ...parsed,
      ownFoodChecklist: Array.isArray(parsed.ownFoodChecklist)
        ? parsed.ownFoodChecklist.filter((v): v is string => typeof v === 'string')
        : [],
      alcoholCareOptions: Array.isArray(parsed.alcoholCareOptions)
        ? parsed.alcoholCareOptions.filter((v): v is string => typeof v === 'string')
        : ['prechill'],
      programElements: Array.isArray(parsed.programElements)
        ? parsed.programElements.filter((v): v is string => typeof v === 'string')
        : [],
      rulesConfirmed: Boolean(parsed.rulesConfirmed),
      consent152fz: Boolean(parsed.consent152fz),
    };
  } catch {
    return null;
  }
}

function parseGuestsNumber(raw: string, fallback: number): number {
  const match = raw.match(/\d+/);
  if (!match) return Math.min(BANQUET_MAX_GUESTS, fallback);
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed >= BANQUET_MIN_GUESTS
    ? Math.min(BANQUET_MAX_GUESTS, parsed)
    : Math.min(BANQUET_MAX_GUESTS, fallback);
}

function collectPendingClarifications(form: EventBriefFormState): string[] {
  const list: string[] = [];

  if (form.dateUndecided || !form.eventDate) {
    list.push('Дата мероприятия (пока не выбрана)');
  }
  if (form.eventTimeRange === 'Пока не решили' || !form.eventTimeRange.trim()) {
    list.push('Точное время начала и финала');
  }
  if (form.guestsUndecided) {
    list.push('Примерное количество гостей (пока сложно сказать)');
  }
  if (form.closureFormat === 'Посоветуйте, как лучше') {
    list.push('Выбор этажа / формата закрытия площадки');
  }
  if (
    form.seatingPlan === 'Пока не решили' ||
    form.seatingPlan === 'Нужен совет менеджера'
  ) {
    list.push(`План рассадки (${form.seatingPlan})`);
  }
  if (form.foodServingStyle === 'Пока не определились') {
    list.push('Формат подачи блюд');
  }
  if (form.kitchenChoice === 'chef_help') {
    list.push('Подбор банкетного меню с шефом / менеджером');
  }
  if (
    (form.foodServingStyle === 'Свой кейтеринг' || form.hasOwnCakeOrFood) &&
    form.ownFoodChecklist.includes('Уточним ближе к дате')
  ) {
    list.push('Детали по своему торту / кейтерингу');
  }
  if (form.alcoholFormat === 'Интересуюсь ценами и условиями') {
    list.push('Формат алкоголя (бар или свой с пробковым сбором)');
  } else if (
    form.alcoholFormat === 'Свой алкоголь' ||
    form.alcoholFormat === 'Комбинированный вариант'
  ) {
    if (form.alcoholBottleServing === 'Пока не решили') {
      list.push('Подача бутылок своего алкоголя (сразу на столы или доносить)');
    }
  }
  if (form.hookahFormat === 'Пока не решили') {
    list.push('Формат кальянов');
  }
  if (form.extraBarOrdersPolicy === 'Обсудим с менеджером') {
    list.push('Правила доп. заказов гостей на баре');
  }
  if (
    form.programElements.length === 0 ||
    form.programElements.includes('Пока ничего / не решили')
  ) {
    list.push('Программа вечера и техника');
  } else if (
    form.equipmentSource === 'Пока не уточняли' &&
    form.programElements.some((el) =>
      ['Ведущий', 'Диджей', 'Караоке', 'Проектор (видео / фото)'].includes(el),
    )
  ) {
    list.push('Чьё оборудование используют подрядчики (Волны или своё)');
  }
  if (form.paymentMethod === 'Решим позже') {
    list.push('Способ оплаты (наличные/перевод или счёт юрлицу)');
  }

  return list;
}

function buildCombinedDecisionMaker(form: EventBriefFormState): string {
  const parts = [
    form.contactName.trim(),
    form.contactValue.trim(),
    form.preferredContactChannel ? `(${form.preferredContactChannel})` : '',
  ].filter(Boolean);
  return parts.join(' · ') || 'Не указано';
}

function buildOwnFoodSummary(form: EventBriefFormState): string {
  const active =
    form.foodServingStyle === 'Свой кейтеринг' || form.hasOwnCakeOrFood;
  if (!active) {
    return `Кухня площадки (${form.foodServingStyle})`;
  }
  const parts = [
    form.foodServingStyle,
    form.hasOwnCakeOrFood ? 'свой торт / еда' : '',
    form.ownFoodChecklist.length > 0 ? form.ownFoodChecklist.join(', ') : '',
    form.foodCateringCake.trim(),
  ].filter(Boolean);
  return parts.join(' · ');
}

function buildAnswersSummary(
  form: EventBriefFormState,
  pendingClarification: string[],
): string {
  const dateDisplay =
    form.dateUndecided || !form.eventDate
      ? 'Дата ещё не выбрана'
      : formatRuDate(form.eventDate);

  const hasOwnAlcohol =
    form.alcoholFormat === 'Свой алкоголь' ||
    form.alcoholFormat === 'Комбинированный вариант';

  const careLabels = BRIEF_ALCOHOL_CARE_CHECKLIST.filter((c) =>
    form.alcoholCareOptions.includes(c.id),
  ).map((c) => c.label);

  const lines = [
    `1. Повод / название: ${form.eventName.trim() || 'Не указано'} (строго 18+)`,
    `2. Статус запроса: ${form.readinessStage}`,
    `3. Дата и время: ${dateDisplay} · ${form.eventTimeRange.trim() || 'Пока не решили'}`,
    `4. Гости: ${form.guestsUndecided ? 'Пока сложно сказать' : form.guestsCount.trim() || 'Не указано'}`,
    `5. Зона площадки: ${form.closureFormat}`,
    `6. Главный контакт (ЛПР): ${buildCombinedDecisionMaker(form)}`,
    `7. План рассадки: ${form.seatingPlan}${form.seatingWishes.trim() ? ` (${form.seatingWishes.trim()})` : ''}`,
    `8. Подача еды и торт: ${buildOwnFoodSummary(form)}`,
    `9. VIP / именинник / аллергии: ${form.hasVipOrAllergies ? form.vipOrAllergies.trim() || 'Есть нюансы (уточним)' : 'Нет'}`,
    `10. Алкоголь: ${form.alcoholFormat}`,
    `11. Забота о напитках: ${hasOwnAlcohol ? (careLabels.length > 0 ? careLabels.join('; ') : 'Без доп. отметок') : 'По бару заведения'}`,
    `12. Подача бутылок: ${hasOwnAlcohol ? form.alcoholBottleServing : 'Не актуально'}`,
    `13. Кальяны: ${form.hookahFormat}${form.hookahLimitAndZones.trim() ? ` (${form.hookahLimitAndZones.trim()})` : ''}`,
    `14. Доп. заказы гостей на баре: ${form.extraBarOrdersPolicy}`,
    `15. Программа вечера: ${form.programElements.length > 0 ? form.programElements.join(', ') : 'Пока ничего / не решили'}`,
    `16. Техника и подрядчики: ${form.equipmentSource}${form.contractorHospitality ? ' · Нужно питание/зона отдыха для подрядчиков' : ''}${form.setupArrivalTime.trim() ? ` · Заезд: ${form.setupArrivalTime.trim()}` : ''}`,
    `17. Декор и фотозона: ${form.programElements.includes('Свой декор / фотозона') ? form.decorAndPhotozone.trim() || 'Планируется (детали уточним)' : 'Без своего декора'}`,
    `18. Способ оплаты: ${form.paymentMethod}${form.paymentMethod === 'По счёту от юрлица' && form.paymentAndRequisites.trim() ? ` (${form.paymentAndRequisites.trim()})` : ''}`,
    form.additionalWishes.trim()
      ? `19. Пожелания и вопросы: ${form.additionalWishes.trim()}`
      : '',
  ].filter(Boolean);

  if (pendingClarification.length > 0) {
    lines.push(
      '',
      '⚠️ ДОУТОЧНИТЬ У ЗАКАЗЧИКА:',
      ...pendingClarification.map((item) => `• ${item}`),
    );
  }

  return lines.join('\n');
}

export function EventBriefModal({
  isOpen,
  banquet,
  defaultGuestName = '',
  initialHandoff = null,
  vkModule,
  onOpenBanquetMenu,
  onOpenLegalModal,
  onClose,
}: EventBriefModalProps) {
  const [step, setStep] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [form, setForm] = useState<EventBriefFormState>(() => {
    if (initialHandoff) {
      return createPrefilledState(banquet, defaultGuestName, initialHandoff);
    }
    return (
      readStoredDraft() ?? createPrefilledState(banquet, defaultGuestName, null)
    );
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'idle' | 'ai' | 'sending'>(
    'idle',
  );
  const [aiPlan, setAiPlan] = useState<EventBriefAiPlan | null>(null);
  const [bookingCopied, setBookingCopied] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    briefId: string;
    eventName: string;
    eventDateFormatted: string;
    totalCost: number;
    prepay: number;
    pendingCount: number;
    isPriceInquiry: boolean;
    fullBookingText: string;
    telegramPrefillText: string;
  } | null>(null);

  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!initialHandoff) return;
    const hGuests = Math.min(BANQUET_MAX_GUESTS, initialHandoff.guests);
    setForm((prev) => ({
      ...prev,
      eventName: initialHandoff.occasion || prev.eventName,
      dateUndecided: initialHandoff.dateUndecided || !initialHandoff.dateIso,
      eventDate: initialHandoff.dateIso || '',
      guestsUndecided: initialHandoff.guestsUndecided,
      guestsCount: initialHandoff.guestsUndecided
        ? 'Пока сложно сказать'
        : `${hGuests} чел.`,
      closureFormat:
        !initialHandoff.guestsUndecided && hGuests > 35
          ? 'Полное закрытие (1 и 2 этаж)'
          : prev.closureFormat,
      contactName: initialHandoff.contactName || prev.contactName,
      contactValue: initialHandoff.contactValue || prev.contactValue,
      preferredContactChannel: initialHandoff.preferredChannel,
    }));
  }, [initialHandoff]);

  useEffect(() => {
    if (!isOpen || submittedInfo) return;
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage restrictions
    }
  }, [form, isOpen, submittedInfo]);

  const updateField = useCallback(
    <K extends keyof EventBriefFormState>(
      key: K,
      value: EventBriefFormState[K],
    ) => {
      setErrorMessage(null);
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const toggleStringInArray = useCallback(
    (
      key: 'ownFoodChecklist' | 'alcoholCareOptions' | 'programElements',
      value: string,
    ) => {
      setForm((prev) => {
        const current = prev[key];
        if (key === 'programElements' && value === 'Пока ничего / не решили') {
          return {
            ...prev,
            programElements: current.includes(value) ? [] : [value],
          };
        }
        const cleaned =
          key === 'programElements'
            ? current.filter((item) => item !== 'Пока ничего / не решили')
            : current;
        const next = cleaned.includes(value)
          ? cleaned.filter((item) => item !== value)
          : [...cleaned, value];
        return { ...prev, [key]: next };
      });
    },
    [],
  );

  const pendingClarifications = useMemo(
    () => collectPendingClarifications(form),
    [form],
  );

  const numericGuests = useMemo(
    () => parseGuestsNumber(form.guestsCount, banquet.state.guests),
    [form.guestsCount, banquet.state.guests],
  );

  const estimateSummary = useMemo<EventBriefEstimateSummary>(() => {
    const { state, totals } = banquet;
    const formatMeta =
      BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
    const presetMeta =
      BANQUET_PRESETS.find((p) => p.id === state.presetId) ??
      BANQUET_PRESETS[1];

    const kitchenSummary =
      form.kitchenChoice === 'chef_help'
        ? 'Подбор меню с шефом / менеджером'
        : state.kitchenMode === 'preset'
          ? `Ориентир «${presetMeta.title}» (~${presetMeta.pricePerGuest.toLocaleString('ru-RU')} ₽/гость)`
          : totals.selectedLines.length > 0
            ? `Собранное меню (${totals.customItemsCount} порц.)`
            : 'Меню уточним с менеджером';

    const selectedItems =
      state.kitchenMode === 'custom'
        ? totals.selectedLines.map((line) => ({
            name: line.item.name,
            weight: line.item.weight,
            price: line.item.price,
            quantity: line.quantity,
            lineTotal: line.lineTotal,
          }))
        : [];

    const selectedItemsText =
      selectedItems.length > 0
        ? selectedItems
            .map(
              (line, idx) =>
                `${idx + 1}. ${line.name}${line.weight ? ` (${line.weight})` : ''} × ${line.quantity} — ${line.lineTotal.toLocaleString('ru-RU')} ₽`,
            )
            .join('\n')
        : '';

    const estimateText = banquet.formatEstimateText('#СМЕТА');

    return {
      formatLabel: formatMeta.title,
      hours: state.hours,
      guests: numericGuests,
      baseRent: totals.baseRent,
      extraHours: totals.extraHours,
      extraRent: totals.extraRent,
      rentCost: totals.totalRent,
      kitchenMode: state.kitchenMode,
      kitchenSummary,
      kitchenCost: totals.kitchenCost,
      totalCost: totals.totalCost,
      perGuestCost: totals.perGuestCost,
      prepay: totals.prepay,
      customItemsCount: totals.customItemsCount,
      selectedItems,
      selectedItemsText,
      estimateText,
    };
  }, [banquet, form.kitchenChoice, numericGuests]);

  const scrollTop = useCallback(() => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleGoToStep = (nextStep: number) => {
    setErrorMessage(null);
    setStep(Math.max(0, Math.min(QUIZ_STEPS.length - 1, nextStep)));
    scrollTop();
  };

  const handleResetDraft = () => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setForm(createPrefilledState(banquet, defaultGuestName, null));
    setStep(0);
    setErrorMessage(null);
  };

  const handleSelectVenueTile = (val: BriefClosureFormat) => {
    updateField('closureFormat', val);
    if (val === 'Только 2-й этаж') {
      banquet.setFormat('floor2');
    } else if (val === 'Полное закрытие (1 и 2 этаж)') {
      banquet.setFormat('full');
    }
  };

  const handleSelectGuestChip = (value: number) => {
    updateField('guestsUndecided', false);
    updateField('guestsCount', `${value} чел.`);
    banquet.setGuests(value);
    if (value > 35 && form.closureFormat === 'Только 2-й этаж') {
      handleSelectVenueTile('Полное закрытие (1 и 2 этаж)');
    }
  };

  const showOwnFoodDetails =
    form.foodServingStyle === 'Свой кейтеринг' || form.hasOwnCakeOrFood;
  const showOwnAlcoholDetails =
    form.alcoholFormat === 'Свой алкоголь' ||
    form.alcoholFormat === 'Комбинированный вариант';
  const showTechAndContractors = form.programElements.some((el) =>
    ['Ведущий', 'Диджей', 'Караоке', 'Проектор (видео / фото)'].includes(el),
  );
  const showDecorBlock = form.programElements.includes('Свой декор / фотозона');

  const handleSubmit = async () => {
    setErrorMessage(null);
    if (!form.contactName.trim()) {
      setErrorMessage('Укажите ваше имя, чтобы менеджер знал, как обратиться.');
      return;
    }
    if (form.contactValue.trim().length < 3) {
      setErrorMessage(
        'Укажите телефон или @telegram, куда отправить расчёт и план вечера.',
      );
      return;
    }
    if (!form.rulesConfirmed) {
      setErrorMessage(
        'Подтвердите, пожалуйста, формат площадки 18+ для отправки брифа.',
      );
      return;
    }
    if (!form.consent152fz) {
      setErrorMessage(
        'Подтвердите согласие на обработку персональных данных.',
      );
      return;
    }

    setSubmitting(true);
    setSubmitStage('ai');

    const briefId = buildBriefId();
    const dateFormatted =
      form.dateUndecided || !form.eventDate
        ? 'Дата ещё не выбрана'
        : formatRuDate(form.eventDate);

    const decisionMakerCombined = buildCombinedDecisionMaker(form);
    const answersSummary = buildAnswersSummary(form, pendingClarifications);
    const sourceLabel =
      vkModule === 'vk-banquet'
        ? 'VK Mini App (Банкеты · Конструктор 5 шагов)'
        : 'Сайт (Банкеты · Конструктор 5 шагов)';

    const isPriceInquiry =
      form.readinessStage === 'Пока прицениваемся и смотрим варианты' ||
      form.dateUndecided ||
      !form.eventDate;
    const leadIntent = isPriceInquiry ? 'price_inquiry' : 'ready_to_book';

    const hasOwnAlcohol = showOwnAlcoholDetails;
    const hasPrechill = form.alcoholCareOptions.includes('prechill');
    const hasCocktails = form.alcoholCareOptions.includes('cocktails');
    const hasSoftDrinks = form.alcoholCareOptions.includes('soft_drinks');
    const hasGlassToPlastic =
      form.alcoholCareOptions.includes('glass_to_plastic');

    const activeContractors = form.programElements.filter((el) =>
      ['Ведущий', 'Диджей'].includes(el),
    );

    const basePayload: EventBriefPayload = {
      type: 'event_brief',
      funnel_mode: 'full_brief',
      lead_intent: leadIntent,
      pending_clarification: pendingClarifications,
      briefId,
      eventName: form.eventName.trim() || 'Закрытое мероприятие',
      eventDate: form.dateUndecided ? '' : form.eventDate,
      eventDateFormatted: dateFormatted,
      eventTimeRange: form.eventTimeRange.trim() || 'Пока не решили',
      setupArrivalTime: form.setupArrivalTime.trim() || 'Уточним ближе к дате',
      guestsCount: form.guestsUndecided
        ? 'Пока сложно сказать'
        : form.guestsCount.trim() || `${banquet.state.guests} чел.`,
      decisionMaker: decisionMakerCombined,
      preferredContactChannel: form.preferredContactChannel,
      closureFormat: form.closureFormat,
      seatingWishes: `${form.seatingPlan}${form.seatingWishes.trim() ? ` · ${form.seatingWishes.trim()}` : ''}`,
      foodServingStyle: form.foodServingStyle,
      decorAndPhotozone: showDecorBlock
        ? form.decorAndPhotozone.trim() || 'Свой декор / фотозона (уточним)'
        : 'Без своего декора',
      welcomeDrink: form.programElements.includes('Велком-зона')
        ? 'Да, велком-зона на входе'
        : 'Без отдельной велком-зоны',
      programTimeline:
        form.programElements.length > 0
          ? form.programElements.join(', ')
          : 'Пока не решили',
      alcoholFormat: form.alcoholFormat,
      alcoholDeliveryTiming: hasOwnAlcohol
        ? hasPrechill
          ? 'Привезём заранее на охлаждение'
          : 'Уточним время завоза'
        : 'Не актуально',
      alcoholBottleServing: form.alcoholBottleServing,
      guestAlcoholCocktails: hasOwnAlcohol
        ? hasCocktails
          ? 'Да, нужны коктейли на баре из нашего алкоголя (доп. лёд/сиропы)'
          : 'Нет, только розлив'
        : 'По бару',
      drinksPreorder: hasSoftDrinks
        ? 'Нужны соки и газировка от бара (уточним количество)'
        : 'Уточним с менеджером',
      glasswareFormat: hasGlassToPlastic
        ? 'Старт в стекле, ближе к ночи можно перейти на пластик'
        : 'Стандартная подача в стекле',
      extraBarOrdersPolicy: form.extraBarOrdersPolicy,
      foodCateringCake: buildOwnFoodSummary(form),
      hookahFormat: form.hookahFormat,
      hookahLimitAndZones: form.hookahLimitAndZones.trim() || 'Не указано',
      contractors:
        activeContractors.length > 0
          ? `${activeContractors.join(', ')} (${form.equipmentSource})`
          : showTechAndContractors
            ? form.equipmentSource
            : 'Без сторонних подрядчиков',
      contractorHospitality: form.contractorHospitality,
      vipOrAllergies: form.hasVipOrAllergies
        ? form.vipOrAllergies.trim() || 'Есть VIP / аллергии (уточним)'
        : 'Нет',
      equipmentNeeds:
        form.programElements.length > 0
          ? `${form.programElements.join(', ')} · ${form.equipmentSource}`
          : 'Стандартный звук площадки',
      karaokeOrExtra: form.programElements.includes('Караоке')
        ? 'Да, планируется караоке'
        : 'Нет',
      playlistDeadline: 'За 1–2 дня до мероприятия',
      paymentMethod: form.paymentMethod,
      paymentAndRequisites:
        form.paymentMethod === 'По счёту от юрлица' &&
        form.paymentAndRequisites.trim()
          ? `${form.paymentMethod} — ${form.paymentAndRequisites.trim()}`
          : form.paymentMethod,
      additionalWishes: form.additionalWishes.trim(),
      rulesConfirmed: form.rulesConfirmed,
      consent152fz: form.consent152fz,
      answersSummary,
      estimate: estimateSummary,
      source: vkModule,
      sourceLabel,
      moscowTime: getVenueScheduleStatus().moscowTime,
      createdAt: new Date().toISOString(),
    };

    let aiSummaryText = '';
    try {
      const aiRes = await analyzeEventBriefWithGemini(basePayload);
      if (aiRes.ok && aiRes.plan) {
        setAiPlan(aiRes.plan);
        aiSummaryText = formatAiPlanPlainText(
          aiRes.plan,
          basePayload.eventName,
          dateFormatted,
        );
      }
    } catch {
      // Non-blocking AI recommendations
    }

    setSubmitStage('sending');
    const finalPayload: EventBriefPayload = {
      ...basePayload,
      aiPlanSummary: aiSummaryText || undefined,
    };

    try {
      await submitEventBrief(finalPayload);
      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
      trackMetrikaGoal('event_brief_submit', {
        funnelMode: 'full_brief',
        pendingCount: pendingClarifications.length,
      });

      const fullBookingText = [
        `Бриф банкета ${briefId} — «Волна Лаундж»`,
        `Дата: ${dateFormatted} (${basePayload.eventTimeRange})`,
        `Мероприятие: ${basePayload.eventName} · ${basePayload.guestsCount}`,
        `Площадка: ${basePayload.closureFormat}`,
        `Смета: ${estimateSummary.totalCost.toLocaleString('ru-RU')} ₽ (предоплата 50% аренды: ${estimateSummary.prepay.toLocaleString('ru-RU')} ₽)`,
        `Контакт: ${decisionMakerCombined}`,
        pendingClarifications.length > 0
          ? `Обсудим с менеджером: ${pendingClarifications.join('; ')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      setSubmittedInfo({
        briefId,
        eventName: basePayload.eventName,
        eventDateFormatted: dateFormatted,
        totalCost: estimateSummary.totalCost,
        prepay: estimateSummary.prepay,
        pendingCount: pendingClarifications.length,
        isPriceInquiry,
        fullBookingText,
        telegramPrefillText: `Здравствуйте! Отправил(а) бриф ${briefId} (${basePayload.eventName}, ${dateFormatted}, ${basePayload.guestsCount}).`,
      });
      scrollTop();
    } finally {
      setSubmitting(false);
      setSubmitStage('idle');
    }
  };

  const progressPercent = ((step + 1) / QUIZ_STEPS.length) * 100;
  const activeStepMeta = QUIZ_STEPS[step];

  return (
    <SheetModal
      isOpen={isOpen}
      onClose={onClose}
      title={
        submittedInfo
          ? submittedInfo.isPriceInquiry
            ? 'Заявка у нас — уже смотрим календарь'
            : 'Бриф принят — отличная база для вечера!'
          : 'Собрать вечер под ключ'
      }
      subtitle={
        submittedInfo
          ? `Номер обращения ${submittedInfo.briefId} · Ответим в ${form.preferredContactChannel}`
          : `Шаг ${step + 1} из ${QUIZ_STEPS.length} · ${activeStepMeta.title}`
      }
      maxWidthClass="max-w-2xl"
    >
      <div ref={topAnchorRef} className="space-y-4">
        {submittedInfo ? (
          /* THANK-YOU SCREEN */
          <div className="space-y-4">
            <div className="rounded-2xl border border-[color-mix(in_srgb,var(--status-open)_35%,transparent)] bg-[var(--status-open-bg)] p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-open)]"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[var(--ink-primary)]">
                    {submittedInfo.isPriceInquiry
                      ? `Заявка ${submittedInfo.briefId} передана управляющему`
                      : `Бриф ${submittedInfo.briefId} и PDF-смета уже у управляющего`}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {submittedInfo.isPriceInquiry
                      ? `Ответим вам в ${form.preferredContactChannel} с ориентиром по бюджету и свободным окнам. Без навязчивых звонков.`
                      : 'Мы уже передали детали управляющему. Проверим все пункты, аккуратно уточним моменты, где вы отметили «Пока не решили», и вернёмся к вам с готовым планом и сметой.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4 text-xs space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Дата</span>
                <span className="font-semibold text-[var(--ink-primary)]">
                  {submittedInfo.eventDateFormatted}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">Ориентир сметы</span>
                <span className="font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                  {submittedInfo.totalCost.toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--ink-muted)]">
                  Предоплата для фиксации даты
                </span>
                <span className="font-semibold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
                  {submittedInfo.prepay.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            </div>

            {aiPlan && aiPlan.summary ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)]">
                  <Sparkles
                    className="h-4 w-4 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Рекомендации площадки под ваш формат</span>
                </p>
                <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {aiPlan.summary}
                </p>
                {aiPlan.barAndPrepTips.length > 0 ? (
                  <ul className="space-y-1 border-t border-[var(--border-subtle)] pt-2 text-xs text-[var(--ink-muted)]">
                    {aiPlan.barAndPrepTips.slice(0, 3).map((tip) => (
                      <li key={tip} className="flex items-start gap-1.5">
                        <span className="text-[var(--accent-gold)]">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={`${TG_MANAGER}?text=${encodeURIComponent(submittedInfo.telegramPrefillText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="lounge-gold-cta inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold sm:text-sm"
              >
                <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Написать в Telegram</span>
              </a>

              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(
                    submittedInfo.fullBookingText,
                  );
                  if (ok) {
                    setBookingCopied(true);
                    window.setTimeout(() => setBookingCopied(false), 2000);
                  }
                }}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
              >
                {bookingCopied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[var(--status-open)]"
                      aria-hidden="true"
                    />
                    <span>Сводка скопирована</span>
                  </>
                ) : (
                  <>
                    <Copy
                      className="h-4 w-4 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>Скопировать сводку</span>
                  </>
                )}
              </button>
            </div>

            <a
              href={PHONE_TEL}
              className="flex min-h-[40px] items-center justify-center gap-1.5 text-xs text-[var(--ink-muted)] hover:text-[var(--accent-gold-strong)]"
            >
              <Phone
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Или позвонить управляющему</span>
            </a>
          </div>
        ) : (
          /* 5-STEP INTERACTIVE CONSTRUCTOR */
          <>
            {/* Progress bar + Step tabs + Live summary */}
            <div className="space-y-2.5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div className="grid grid-cols-5 gap-1">
                {QUIZ_STEPS.map((s) => {
                  const isActive = s.id === step;
                  const isCompleted = s.id < step;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleGoToStep(s.id)}
                      className={`rounded-lg px-1 py-1.5 text-center text-[11px] font-medium transition-colors ${
                        isActive
                          ? 'bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                          : isCompleted
                            ? 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)]'
                            : 'text-[var(--ink-subtle)] hover:text-[var(--ink-secondary)]'
                      }`}
                    >
                      <span className="block truncate">{s.short}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-[11px] text-[var(--ink-secondary)]">
                <span className="min-w-0 truncate">
                  {form.dateUndecided || !form.eventDate
                    ? 'Дата в выборе'
                    : formatRuDate(form.eventDate)}{' '}
                  · {form.guestsUndecided ? 'гости уточним' : `${numericGuests} гост.`}{' '}
                  ·{' '}
                  {form.closureFormat === 'Только 2-й этаж'
                    ? '2-й этаж (20 000 ₽)'
                    : form.closureFormat === 'Только 1-й этаж'
                      ? '1-й этаж'
                      : form.closureFormat === 'Посоветуйте, как лучше'
                        ? 'Зона по совету'
                        : 'Весь зал (30 000 ₽)'}
                </span>
                <span className="shrink-0 font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                  ~{estimateSummary.totalCost.toLocaleString('ru-RU')} ₽
                </span>
              </div>

              <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                {activeStepMeta.subtitle}
              </p>
            </div>

            {/* ================= ШАГ 1: Дата и пространство ================= */}
            {step === 0 ? (
              <div className="space-y-5">
                {/* 1. Date & time */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      1. Когда и во сколько планируете?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Укажите примерное время старта и финала — заложим запас на
                      подготовку.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        updateField('dateUndecided', true);
                        updateField('eventDate', '');
                        setCalendarOpen(false);
                      }}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        form.dateUndecided || !form.eventDate
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <span>Дата ещё не выбрана</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        updateField('dateUndecided', false);
                        setCalendarOpen((prev) => !prev || !form.eventDate);
                      }}
                      className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        !form.dateUndecided && form.eventDate
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                      }`}
                    >
                      <CalendarDays
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>
                        {form.eventDate
                          ? formatRuDate(form.eventDate)
                          : 'Выбрать дату'}
                      </span>
                    </button>
                  </div>

                  {calendarOpen && !form.dateUndecided ? (
                    <BanquetCalendar
                      compact
                      selectedDate={form.eventDate || null}
                      onSelectDate={(iso) => {
                        updateField('eventDate', iso ?? '');
                        updateField('dateUndecided', !iso);
                        banquet.setSelectedDate(iso);
                        if (iso) setCalendarOpen(false);
                      }}
                    />
                  ) : null}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {TIME_SLOTS.map((slot) => (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => updateField('eventTimeRange', slot)}
                        className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                          form.eventTimeRange === slot
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {slot}
                      </button>
                    ))}
                  </div>
                </section>

                {/* 2. Guests */}
                <section className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                        2. Сколько гостей ожидается?
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        Примерная цифра поможет рассчитать рассадку, количество
                        стекла и персонала. Строго 18+.
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                      {form.guestsUndecided ? 'Уточним' : `${numericGuests} чел.`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {GUEST_RANGE_CHIPS.map((chip) => {
                      const active =
                        !form.guestsUndecided &&
                        ((chip.value === 15 && numericGuests <= 20) ||
                          (chip.value === 28 &&
                            numericGuests > 20 &&
                            numericGuests <= 35) ||
                          (chip.value === 45 &&
                            numericGuests > 35 &&
                            numericGuests <= 50) ||
                          (chip.value === 55 && numericGuests > 50));
                      return (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => handleSelectGuestChip(chip.value)}
                          className={`min-h-[40px] flex-1 basis-[calc(50%-6px)] rounded-xl border px-2 text-xs font-semibold transition-colors sm:basis-auto ${
                            active
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {chip.label}
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => {
                        updateField('guestsUndecided', true);
                        updateField('guestsCount', 'Пока сложно сказать');
                      }}
                      className={`min-h-[40px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                        form.guestsUndecided
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-muted)]'
                      }`}
                    >
                      Пока сложно сказать
                    </button>
                  </div>

                  {!form.guestsUndecided ? (
                    <input
                      type="range"
                      min={BANQUET_MIN_GUESTS}
                      max={BANQUET_MAX_GUESTS}
                      value={numericGuests}
                      onChange={(e) =>
                        handleSelectGuestChip(Number(e.target.value))
                      }
                      aria-label="Количество гостей"
                      className="w-full accent-[var(--accent-gold)]"
                    />
                  ) : null}
                </section>

                {/* 3. Zone */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      3. Какую зону закрываем под вас?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      1-й этаж — драйв, неон, бар и танцы. 2-й этаж — тихий зал
                      до 35 чел. (VIP-комнаты изолированы и открыты другим
                      гостям при аренде только 2-го этажа).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {BRIEF_CLOSURE_OPTIONS.map((opt) => {
                      const active = form.closureFormat === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => handleSelectVenueTile(opt.value)}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          <p
                            className={`text-xs font-semibold ${
                              active
                                ? 'text-[var(--accent-gold-strong)]'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            {opt.hint}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 4. Occasion (strictly 18+, no minors toggle) */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      4. Какой повод?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Подскажет нам нужную атмосферу и формат сервиса.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {BANQUET_OCCASIONS.map((occ) => (
                      <button
                        key={occ}
                        type="button"
                        onClick={() => {
                          updateField('eventName', occ);
                          banquet.setOccasion(occ);
                        }}
                        className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                          form.eventName === occ
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {occ}
                      </button>
                    ))}
                  </div>

                  <input
                    type="text"
                    value={form.eventName}
                    onChange={(e) => updateField('eventName', e.target.value)}
                    placeholder="Или напишите уточнение (напр., «Юбилей Анны»)"
                    className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                  />
                </section>
              </div>
            ) : null}

            {/* ================= ШАГ 2: Рассадка и кухня ================= */}
            {step === 1 ? (
              <div className="space-y-5">
                {/* 1. Seating plan */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      1. Будет ли план рассадки гостей?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Поможет официантам безошибочно и вовремя выносить блюда и
                      напитки каждому гостю.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {BRIEF_SEATING_PLAN_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('seatingPlan', opt)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          form.seatingPlan === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {form.seatingPlan === 'Да, пришлём схему' ? (
                    <input
                      type="text"
                      value={form.seatingWishes}
                      onChange={(e) =>
                        updateField('seatingWishes', e.target.value)
                      }
                      placeholder="Пожелания по столам (напр., общий стол или несколько мягких зон)"
                      className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  ) : null}
                </section>

                {/* 2. Food serving style + Banquet menu / preset picker */}
                <section className="space-y-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      2. Как планируете подавать еду?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      От этого зависит сервировка столов и ритм работы команды в
                      зале. Без минимального чека по кухне.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {BRIEF_FOOD_SERVING_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('foodServingStyle', opt)}
                        className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                          form.foodServingStyle === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {/* Banquet kitchen mode synced with calculator */}
                  {form.foodServingStyle !== 'Свой кейтеринг' ? (
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        Расчёт банкетной кухни (шеф Антон Чистяков)
                      </p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateField('kitchenChoice', 'preset');
                            banquet.setKitchenMode('preset');
                          }}
                          className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                            form.kitchenChoice === 'preset'
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          Ориентир
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            updateField('kitchenChoice', 'custom');
                            banquet.setKitchenMode('custom');
                          }}
                          className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                            form.kitchenChoice === 'custom'
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          Свои блюда
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateField('kitchenChoice', 'chef_help')
                          }
                          className={`rounded-lg border px-2 py-2 text-center text-xs font-semibold transition-colors ${
                            form.kitchenChoice === 'chef_help'
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          Совет шефа
                        </button>
                      </div>

                      {form.kitchenChoice === 'preset' ? (
                        <div className="grid grid-cols-3 gap-1.5">
                          {BANQUET_PRESETS.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => banquet.setPresetId(p.id)}
                              className={`rounded-lg border px-2 py-1.5 text-center transition-colors ${
                                banquet.state.presetId === p.id
                                  ? 'border-[var(--accent-gold)] bg-[var(--bg-surface)] text-[var(--accent-gold-strong)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                              }`}
                            >
                              <span className="block text-[11px] font-semibold">
                                {p.title.split('•')[0].trim()}
                              </span>
                              <span className="block text-[11px] text-[var(--ink-muted)] tabular-nums">
                                ~{p.pricePerGuest.toLocaleString('ru-RU')} ₽
                              </span>
                            </button>
                          ))}
                        </div>
                      ) : null}

                      {form.kitchenChoice === 'custom' && onOpenBanquetMenu ? (
                        <button
                          type="button"
                          onClick={onOpenBanquetMenu}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3 text-xs font-semibold text-[var(--accent-gold-strong)] hover:bg-[var(--bg-accent-soft)]"
                        >
                          <UtensilsCrossed
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          <span>
                            {banquet.totals.customItemsCount > 0
                              ? `Выбрано ${banquet.totals.customItemsCount} порц. на ${banquet.totals.kitchenCost.toLocaleString('ru-RU')} ₽ — изменить`
                              : 'Открыть банкетное меню (черновик сохранится)'}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </section>

                {/* 3. Own cake / catering conditional block */}
                <section className="space-y-2">
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <div>
                      <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                        Принесём свой торт или закуски
                      </span>
                      <span className="block text-[11px] text-[var(--ink-muted)]">
                        Освободим место в холодильнике и подготовим тарелки,
                        приборы и нож без доплат
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={showOwnFoodDetails}
                      onChange={(e) =>
                        updateField('hasOwnCakeOrFood', e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-[var(--accent-gold)]"
                    />
                  </label>

                  {showOwnFoodDetails ? (
                    <div className="space-y-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-3.5">
                      <p className="text-xs font-semibold text-[var(--accent-gold-strong)]">
                        Детали по своей еде и торту
                      </p>
                      <div className="space-y-1.5">
                        {BRIEF_OWN_FOOD_CHECKLIST.map((item) => {
                          const checked = form.ownFoodChecklist.includes(item);
                          return (
                            <label
                              key={item}
                              className="flex cursor-pointer items-center gap-2.5 text-xs text-[var(--ink-secondary)]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleStringInArray('ownFoodChecklist', item)
                                }
                                className="h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                              />
                              <span>{item}</span>
                            </label>
                          );
                        })}
                      </div>
                      <input
                        type="text"
                        value={form.foodCateringCake}
                        onChange={(e) =>
                          updateField('foodCateringCake', e.target.value)
                        }
                        placeholder="Во сколько привезёте торт или комментарий (необязательно)"
                        className="mt-1 min-h-[40px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                      />
                    </div>
                  ) : null}
                </section>

                {/* 4. VIP / Allergies */}
                <section className="space-y-2">
                  <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5">
                    <div>
                      <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                        Есть VIP-гости, именинник или аллергии / непьющие гости
                      </span>
                      <span className="block text-[11px] text-[var(--ink-muted)]">
                        Предупредим кухню и бар заранее, чтобы каждый чувствовал
                        себя комфортно
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={form.hasVipOrAllergies}
                      onChange={(e) =>
                        updateField('hasVipOrAllergies', e.target.checked)
                      }
                      className="h-5 w-5 shrink-0 accent-[var(--accent-gold)]"
                    />
                  </label>

                  {form.hasVipOrAllergies ? (
                    <textarea
                      rows={2}
                      value={form.vipOrAllergies}
                      onChange={(e) =>
                        updateField('vipOrAllergies', e.target.value)
                      }
                      placeholder="Например: именинник за главным столом, 2 гостя не едят орехи"
                      className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  ) : null}
                </section>
              </div>
            ) : null}

            {/* ================= ШАГ 3: Бар, напитки и кальяны ================= */}
            {step === 2 ? (
              <div className="space-y-5">
                {/* 1. Alcohol */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      1. Как поступим с алкоголем?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Можно принести свой (пробковый сбор: вино 400 ₽, крепкий
                      500 ₽) или работать по карте нашего бара.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {BRIEF_ALCOHOL_OPTIONS.map((opt) => {
                      const active = form.alcoholFormat === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateField('alcoholFormat', opt.value)}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            active
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
                          }`}
                        >
                          <p
                            className={`text-xs font-semibold ${
                              active
                                ? 'text-[var(--accent-gold-strong)]'
                                : 'text-[var(--ink-primary)]'
                            }`}
                          >
                            {opt.label}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                            {opt.hint}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {/* Conditional care block */}
                  {showOwnAlcoholDetails ? (
                    <div className="space-y-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-3.5">
                      <div>
                        <p className="text-xs font-semibold text-[var(--accent-gold-strong)]">
                          Забота о ваших напитках
                        </p>
                        <p className="text-[11px] text-[var(--ink-muted)]">
                          Всё примем по списку, охладим заранее и красиво
                          подадим.
                        </p>
                      </div>

                      <div className="space-y-2">
                        {BRIEF_ALCOHOL_CARE_CHECKLIST.map((item) => {
                          const checked = form.alcoholCareOptions.includes(
                            item.id,
                          );
                          return (
                            <label
                              key={item.id}
                              className="flex cursor-pointer items-start gap-2.5 text-xs"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  toggleStringInArray(
                                    'alcoholCareOptions',
                                    item.id,
                                  )
                                }
                                className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                              />
                              <span>
                                <span className="block font-medium text-[var(--ink-primary)]">
                                  {item.label}
                                </span>
                                <span className="block text-[11px] text-[var(--ink-muted)]">
                                  {item.hint}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="border-t border-[var(--border-subtle)] pt-2.5">
                        <p className="text-xs font-semibold text-[var(--ink-primary)]">
                          Как подавать бутылки?
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {BRIEF_BOTTLE_SERVING_OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() =>
                                updateField('alcoholBottleServing', opt)
                              }
                              className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                                form.alcoholBottleServing === opt
                                  ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : null}
                </section>

                {/* 2. Hookah */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      2. Кальяны на мероприятии
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Заранее закрепим мастеров и при необходимости оставим один
                      этаж без дыма.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {BRIEF_HOOKAH_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('hookahFormat', opt)}
                        className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                          form.hookahFormat === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {form.hookahFormat === 'Включаем в общий бюджет' ||
                  form.hookahFormat === 'Нужна некурящая зона' ? (
                    <input
                      type="text"
                      value={form.hookahLimitAndZones}
                      onChange={(e) =>
                        updateField('hookahLimitAndZones', e.target.value)
                      }
                      placeholder="Например: до 6 кальянов в общий счёт, 2-й этаж — некурящий"
                      className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  ) : null}
                </section>

                {/* 3. Extra bar orders policy (NEW grey zone from microcopy file) */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      3. Если гости захотят заказать дополнительно на баре
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Чтобы в конце вечера не было сюрпризов в итоговом чеке.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {BRIEF_EXTRA_BAR_POLICY_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('extraBarOrdersPolicy', opt)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          form.extraBarOrdersPolicy === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
            ) : null}

            {/* ================= ШАГ 4: Программа, техника и атмосфера ================= */}
            {step === 3 ? (
              <div className="space-y-5">
                {/* 1. Program multi-chips */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      1. Что будет в программе вечера?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Можно выбрать несколько пунктов — выстроим плавный тайминг
                      без накладок между кухней и ведущим.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {BRIEF_PROGRAM_ELEMENTS.map((item) => {
                      const active = form.programElements.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() =>
                            toggleStringInArray('programElements', item)
                          }
                          className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                            active
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {active ? (
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : null}
                          <span>{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* 2. Conditional Tech & Contractors */}
                {showTechAndContractors ? (
                  <section className="space-y-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-3.5">
                    <div>
                      <h3 className="text-xs font-semibold text-[var(--accent-gold-strong)]">
                        Техника и подрядчики
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                        Подготовим розетки, техническую зону и проверим файлы за
                        1–2 дня до старта.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {BRIEF_EQUIPMENT_SOURCE_OPTIONS.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => updateField('equipmentSource', opt)}
                          className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                            form.equipmentSource === opt
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>

                    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-xs">
                      <span className="text-[var(--ink-primary)]">
                        Нужно предусмотреть питание / зону отдыха для ведущего,
                        диджея или фотографа
                      </span>
                      <input
                        type="checkbox"
                        checked={form.contractorHospitality}
                        onChange={(e) =>
                          updateField('contractorHospitality', e.target.checked)
                        }
                        className="h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                      />
                    </label>

                    <input
                      type="text"
                      value={form.setupArrivalTime}
                      onChange={(e) =>
                        updateField('setupArrivalTime', e.target.value)
                      }
                      placeholder="Во сколько заезд подрядчиков на настройку? (необязательно)"
                      className="min-h-[40px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  </section>
                ) : null}

                {/* 3. Conditional Decor block */}
                {showDecorBlock ? (
                  <section className="space-y-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-3.5">
                    <div>
                      <h3 className="text-xs font-semibold text-[var(--accent-gold-strong)]">
                        Пара слов про декор
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                        Шары и фотозону удобно монтировать за 1–2 часа до
                        старта. Чтобы сохранить интерьер, просим не использовать
                        конфетти, блёстки и хлопушки.
                      </p>
                    </div>

                    <input
                      type="text"
                      value={form.decorAndPhotozone}
                      onChange={(e) =>
                        updateField('decorAndPhotozone', e.target.value)
                      }
                      placeholder="Что планируете привезти и во сколько монтаж? (необязательно)"
                      className="min-h-[40px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  </section>
                ) : null}
              </div>
            ) : null}

            {/* ================= ШАГ 5: Контакт и статус запроса ================= */}
            {step === 4 ? (
              <div className="space-y-4">
                {/* Summary Check */}
                <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--ink-muted)]">Мероприятие</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {form.eventName || 'Закрытый вечер'} ·{' '}
                      {form.guestsUndecided
                        ? 'число уточним'
                        : `${numericGuests} гост.`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--ink-muted)]">Дата и зона</span>
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {form.dateUndecided || !form.eventDate
                        ? 'В выборе'
                        : formatRuDate(form.eventDate)}{' '}
                      ·{' '}
                      {form.closureFormat === 'Только 2-й этаж'
                        ? '2-й этаж'
                        : form.closureFormat === 'Только 1-й этаж'
                          ? '1-й этаж'
                          : form.closureFormat === 'Посоветуйте, как лучше'
                            ? 'По совету'
                            : 'Весь зал'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      Ориентир сметы (PDF)
                    </span>
                    <span className="text-base font-bold whitespace-nowrap text-[var(--accent-gold-strong)] tabular-nums">
                      {estimateSummary.totalCost.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--ink-muted)]">
                      Предоплата 50% аренды
                    </span>
                    <span className="font-semibold whitespace-nowrap text-[var(--ink-primary)] tabular-nums">
                      {estimateSummary.prepay.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                </div>

                {pendingClarifications.length > 0 ? (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
                    <p className="font-semibold text-[var(--accent-gold-strong)]">
                      Спокойно уточним позже с менеджером (
                      {pendingClarifications.length}):
                    </p>
                    <p className="mt-1 leading-relaxed text-[var(--ink-muted)]">
                      {pendingClarifications.slice(0, 4).join(' · ')}
                      {pendingClarifications.length > 4
                        ? ` и ещё ${pendingClarifications.length - 4}`
                        : ''}
                    </p>
                  </div>
                ) : null}

                {/* 1. Readiness stage */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      1. На каком этапе вы сейчас?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Не обязывает к брони — просто помогает нам ответить
                      точнее.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {BRIEF_READINESS_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('readinessStage', opt)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          form.readinessStage === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </section>

                {/* 2. Main contact */}
                <section className="space-y-2.5">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      2. Кто главный контакт по мероприятию?
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Все организационные решения и тайминги будем согласовывать
                      только с вами, чтобы избежать путаницы.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={form.contactName}
                      onChange={(e) =>
                        updateField('contactName', e.target.value)
                      }
                      placeholder="Ваше имя"
                      autoComplete="name"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={form.contactValue}
                      onChange={(e) =>
                        updateField('contactValue', e.target.value)
                      }
                      placeholder="Телефон или @telegram"
                      autoComplete="tel"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[var(--ink-muted)]">
                      Как удобнее ответить:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {CONTACT_CHANNEL_OPTIONS.map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() =>
                            updateField('preferredContactChannel', ch)
                          }
                          className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                            form.preferredContactChannel === ch
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                          }`}
                        >
                          {ch}
                        </button>
                      ))}
                    </div>
                  </div>
                </section>

                {/* 3. Payment */}
                <section className="space-y-2">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                      3. Удобный способ оплаты
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {BRIEF_PAYMENT_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => updateField('paymentMethod', opt)}
                        className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                          form.paymentMethod === opt
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  {form.paymentMethod === 'По счёту от юрлица' ? (
                    <div>
                      <input
                        type="text"
                        value={form.paymentAndRequisites}
                        onChange={(e) =>
                          updateField('paymentAndRequisites', e.target.value)
                        }
                        placeholder="ИНН или карточка организации"
                        className="min-h-[42px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                        Можно прислать позже в переписке.
                      </p>
                    </div>
                  ) : null}
                </section>

                {/* 4. Additional wishes */}
                <section className="space-y-1.5">
                  <label
                    htmlFor="brief-additional-wishes"
                    className="block text-sm font-semibold text-[var(--ink-primary)]"
                  >
                    4. Пожелания или вопросы{' '}
                    <span className="text-xs font-normal text-[var(--ink-muted)]">
                      (необязательно)
                    </span>
                  </label>
                  <textarea
                    id="brief-additional-wishes"
                    rows={2}
                    value={form.additionalWishes}
                    onChange={(e) =>
                      updateField('additionalWishes', e.target.value)
                    }
                    placeholder="Например: нужна помощь с поиском ведущего или есть особые пожелания по музыке"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-3 text-[16px] text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--border-accent)] focus:outline-none"
                  />
                </section>

                {/* Consent & 18+ */}
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={form.rulesConfirmed}
                      onChange={(e) =>
                        updateField('rulesConfirmed', e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                    />
                    <span>
                      Учитываю, что площадка работает строго 18+ (без
                      несовершеннолетних).
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs text-[var(--ink-secondary)]">
                    <input
                      type="checkbox"
                      checked={form.consent152fz}
                      onChange={(e) =>
                        updateField('consent152fz', e.target.checked)
                      }
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                    />
                    <span>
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
                      </button>
                      .
                    </span>
                  </label>
                </div>
              </div>
            ) : null}

            {/* Micro-reassurance footer note */}
            {step < QUIZ_STEPS.length - 1 ? (
              <p className="text-center text-[11px] italic text-[var(--ink-subtle)]">
                Не знаете точный ответ? Выбирайте «Пока не решили» — спокойно
                обсудим позже.
              </p>
            ) : null}

            {/* Error Banner */}
            {errorMessage ? (
              <div className="flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-3.5 py-2.5 text-xs text-[var(--status-closed)]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {/* Navigation Footer */}
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => handleGoToStep(step - 1)}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-semibold text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Назад</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="inline-flex min-h-[42px] items-center gap-1 rounded-xl px-2.5 text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Сбросить</span>
                </button>
              )}

              {step < QUIZ_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => handleGoToStep(step + 1)}
                  className="lounge-gold-cta inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold sm:flex-none sm:px-6"
                >
                  <span>Дальше</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="lounge-gold-cta inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-sm font-semibold leading-snug disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2
                        className="h-4 w-4 shrink-0 animate-spin"
                        aria-hidden="true"
                      />
                      <span>
                        {submitStage === 'ai'
                          ? 'Готовим рекомендации…'
                          : 'Отправляем бриф…'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Отправить бриф и получить расчёт</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </SheetModal>
  );
}
