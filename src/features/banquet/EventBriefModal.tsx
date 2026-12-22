import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  CreditCard,
  Flame,
  Link2,
  Loader2,
  MapPin,
  MessageCircle,
  Mic,
  Phone,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  UtensilsCrossed,
  Wine,
} from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import { PHONE_TEL, TG_MANAGER, VK_MANAGER } from '../../config/appConfig';
import { BANQUET_FORMATS, BANQUET_PRESETS } from '../../data/banquetMenu';
import {
  analyzeEventBriefWithGemini,
  formatAiPlanPlainText,
  submitEventBrief,
} from '../../services/api';
import type { LegalModalType, VkAppModule } from '../../types/app';
import {
  BRIEF_ALCOHOL_DELIVERY_OPTIONS,
  BRIEF_ALCOHOL_OPTIONS,
  BRIEF_CLOSURE_OPTIONS,
  BRIEF_COCKTAILS_OPTIONS,
  BRIEF_EQUIPMENT_OPTIONS,
  BRIEF_GLASSWARE_OPTIONS,
  BRIEF_HOOKAH_OPTIONS,
  BRIEF_KARAOKE_OPTIONS,
  BRIEF_WELCOME_OPTIONS,
  INITIAL_EVENT_BRIEF_STATE,
  type BriefClosureFormat,
  type EventBriefAiPlan,
  type EventBriefEstimateSummary,
  type EventBriefFormState,
  type EventBriefPayload,
} from '../../types/brief';
import { trackMetrikaGoal } from '../../utils/analytics';
import { copyTextToClipboard } from '../../utils/clipboard';
import { getVenueScheduleStatus } from '../../utils/schedule';
import { formatRuDate, type BanquetApi } from './useBanquetState';

function getTodayIsoMoscow(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Moscow',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

interface EventBriefModalProps {
  isOpen: boolean;
  banquet: BanquetApi;
  defaultGuestName?: string;
  vkModule: VkAppModule;
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
  onClose: () => void;
}

const DRAFT_STORAGE_KEY = 'volna_event_brief_draft_v1';

const BRIEF_STEPS = [
  { id: 0, short: 'База', title: 'Блок 1. Базовая информация и контакты', icon: CalendarDays },
  { id: 1, short: 'Зал', title: 'Блок 2. Зонирование и рассадка', icon: MapPin },
  { id: 2, short: 'Тайминг', title: 'Блок 3. Тайминг («Время — Событие»)', icon: Clock },
  { id: 3, short: 'Бар и еда', title: 'Блок 4. Бар, алкоголь, посуда и еда', icon: Wine },
  { id: 4, short: 'Кальяны', title: 'Блок 5. Кальяны', icon: Flame },
  { id: 5, short: 'Техника', title: 'Блок 6. Техника, программа и подрядчики', icon: Mic },
  { id: 6, short: 'Финал', title: 'Блок 7. Финансы и согласование', icon: CreditCard },
] as const;

function formatDateRu(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return isoDate || 'Не указана';
  }
  const [y, m, d] = isoDate.split('-');
  return `${d}.${m}.${y}`;
}

function buildTimeRangeFromBanquet(startTime: string, durationHours: number): string {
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
): EventBriefFormState {
  const { state } = banquet;
  return {
    ...INITIAL_EVENT_BRIEF_STATE,
    eventName: state.occasion ? state.occasion : '',
    eventDate: state.selectedDate || '',
    eventTimeRange: buildTimeRangeFromBanquet(state.startTime, state.hours),
    guestsCount: state.guests ? `${state.guests} чел.` : '',
    decisionMaker: defaultGuestName.trim(),
    closureFormat: mapBanquetFormatToBrief(state.format),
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
      equipmentNeeds: Array.isArray(parsed.equipmentNeeds)
        ? parsed.equipmentNeeds.filter((v): v is string => typeof v === 'string')
        : [],
      rulesConfirmed: Boolean(parsed.rulesConfirmed),
      consent152fz: Boolean(parsed.consent152fz),
    };
  } catch {
    return null;
  }
}

function buildBriefId(): string {
  const randomDigits = Math.floor(1000 + Math.random() * 9000);
  return `#BR-${randomDigits}`;
}

function parseNumericGuestEstimate(value: string): number {
  const matches = value.match(/\d+/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map((n) => Number(n) || 0));
}

function buildAnswersSummary(form: EventBriefFormState): string {
  const lines = [
    `1. Название мероприятия / компании: ${form.eventName.trim() || 'Не указано'}`,
    `2. Дата мероприятия: ${formatDateRu(form.eventDate)}`,
    `3. Время проведения (гости): ${form.eventTimeRange.trim() || 'Не указано'}`,
    `4. Время заезда организаторов / подрядчиков: ${form.setupArrivalTime.trim() || 'Не указано'}`,
    `5. Количество гостей: ${form.guestsCount.trim() || 'Не указано'}`,
    `6. Ответственное лицо на площадке (ЛПР): ${form.decisionMaker.trim() || 'Не указано'}`,
    `7. Формат закрытия площадки: ${form.closureFormat}`,
    `8. Пожелания по рассадке и использованию этажей: ${form.seatingWishes.trim() || 'Не указано'}`,
    `9. Декор и фотозона: ${form.decorAndPhotozone.trim() || 'Не указано'}`,
    `10. Велком-дринк и обслуживание на входе: ${form.welcomeDrink}`,
    `11. Официальная часть и ключевые точки программы: ${form.programTimeline.trim() || 'Не указано'}`,
    `12. Алкоголь на мероприятии: ${form.alcoholFormat}`,
    `13. Когда привезут свой алкоголь: ${form.alcoholDeliveryTiming}`,
    `14. Коктейли из алкоголя гостей: ${form.guestAlcoholCocktails}`,
    `15. Предзаказ соков и газировки: ${form.drinksPreorder.trim() || 'Не указано'}`,
    `16. Посуда (стекло / пластик): ${form.glasswareFormat}`,
    `17. Еда, кейтеринг и торт: ${form.foodCateringCake.trim() || 'Не указано'}`,
    `18. Формат заказа и оплаты кальянов: ${form.hookahFormat}`,
    `19. Лимит по кальянам и некурящие зоны: ${form.hookahLimitAndZones.trim() || 'Не указано'}`,
    `20. Подрядчики (ведущий, DJ, фотограф): ${form.contractors.trim() || 'Не указано'}`,
    `21. Оборудование и музыка: ${form.equipmentNeeds.length > 0 ? form.equipmentNeeds.join(', ') : 'Не указано'}`,
    `22. Караоке или доп. активности: ${form.karaokeOrExtra}`,
    `23. Когда пришлют плейлист и медиаматериалы: ${form.playlistDeadline.trim() || 'Не указано'}`,
    `24. Способ оплаты и реквизиты: ${form.paymentAndRequisites.trim() || 'Не указано'}`,
    `25. Подтверждение правил (строго 18+) и единого ЛПР: ${form.rulesConfirmed ? 'Да, подтверждено' : 'Нет'}`,
  ];
  return lines.join('\n');
}

export function EventBriefModal({
  isOpen,
  banquet,
  defaultGuestName = '',
  vkModule,
  onOpenLegalModal,
  onClose,
}: EventBriefModalProps) {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<EventBriefFormState>(() => {
    return readStoredDraft() ?? createPrefilledState(banquet, defaultGuestName);
  });
  const [hasExistingDraft, setHasExistingDraft] = useState<boolean>(
    () => readStoredDraft() !== null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStage, setSubmitStage] = useState<'idle' | 'ai' | 'sending'>('idle');
  const [aiStatus, setAiStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [aiPlan, setAiPlan] = useState<EventBriefAiPlan | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiCopied, setAiCopied] = useState(false);
  const [bookingCopied, setBookingCopied] = useState(false);
  const [submittedInfo, setSubmittedInfo] = useState<{
    briefId: string;
    eventName: string;
    eventDateFormatted: string;
    formatLabel: string;
    guestsCount: string;
    totalCost: number;
    prepay: number;
    fullBookingText: string;
    telegramPrefillText: string;
  } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [prefillAppliedToast, setPrefillAppliedToast] = useState(false);

  const lastPayloadRef = useRef<EventBriefPayload | null>(null);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);
  const todayIso = useMemo(() => getTodayIsoMoscow(), []);

  // Build live calculator estimate summary attached to the unified booking
  const estimateSummary = useMemo<EventBriefEstimateSummary>(() => {
    const { state, totals } = banquet;
    const formatMeta =
      BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
    const presetMeta =
      BANQUET_PRESETS.find((p) => p.id === state.presetId) ?? BANQUET_PRESETS[1];

    const kitchenSummary =
      state.kitchenMode === 'preset'
        ? `Ориентир «${presetMeta.title}» (~${presetMeta.pricePerGuest.toLocaleString('ru-RU')} ₽/гость)`
        : totals.selectedLines.length > 0
          ? `Собранное меню (${totals.customItemsCount} порц.)`
          : 'Меню уточним с менеджером (0 ₽)';

    const selectedItems =
      state.kitchenMode === 'custom' && totals.selectedLines.length > 0
        ? totals.selectedLines.map((line) => ({
            name: line.item.name,
            weight: line.item.weight || '',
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
                `${idx + 1}. ${line.name} × ${line.quantity} — ${line.lineTotal.toLocaleString('ru-RU')} ₽`,
            )
            .join('\n')
        : '';

    return {
      formatLabel: formatMeta.title,
      hours: state.hours,
      guests: state.guests,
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
      estimateText: banquet.formatEstimateText('#BR-DRAFT'),
    };
  }, [banquet]);

  // Sync latest calculator date, time, guests, format (and VK user name) whenever modal opens
  useEffect(() => {
    if (!isOpen || submittedInfo) {
      return;
    }
    const { state } = banquet;
    setForm((prev) => ({
      ...prev,
      eventName: prev.eventName.trim() ? prev.eventName : state.occasion || '',
      eventDate: state.selectedDate || prev.eventDate,
      eventTimeRange: buildTimeRangeFromBanquet(state.startTime, state.hours),
      guestsCount: state.guests ? `${state.guests} чел.` : prev.guestsCount,
      decisionMaker: prev.decisionMaker.trim()
        ? prev.decisionMaker
        : defaultGuestName.trim(),
      closureFormat: mapBanquetFormatToBrief(state.format),
    }));
  }, [
    isOpen,
    submittedInfo,
    banquet.state.selectedDate,
    banquet.state.startTime,
    banquet.state.hours,
    banquet.state.guests,
    banquet.state.format,
    banquet.state.occasion,
    defaultGuestName,
  ]);

  // Auto-save draft while filling out
  useEffect(() => {
    if (!isOpen || submittedInfo) {
      return;
    }
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Ignore storage restrictions
    }
  }, [form, isOpen, submittedInfo]);

  const scrollStepToTop = useCallback(() => {
    topAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const updateField = useCallback(
    <K extends keyof EventBriefFormState>(
      key: K,
      value: EventBriefFormState[K],
    ) => {
      setForm((prev) => ({ ...prev, [key]: value }));
      setErrorMessage(null);
    },
    [],
  );

  const toggleEquipment = useCallback((label: string) => {
    setForm((prev) => {
      const exists = prev.equipmentNeeds.includes(label);
      return {
        ...prev,
        equipmentNeeds: exists
          ? prev.equipmentNeeds.filter((item) => item !== label)
          : [...prev.equipmentNeeds, label],
      };
    });
  }, []);

  const handleApplyCalculatorData = useCallback(() => {
    const { state } = banquet;
    setForm((prev) => ({
      ...prev,
      eventName: state.occasion || prev.eventName,
      eventDate: state.selectedDate || prev.eventDate,
      eventTimeRange: buildTimeRangeFromBanquet(state.startTime, state.hours),
      guestsCount: state.guests ? `${state.guests} чел.` : prev.guestsCount,
      closureFormat: mapBanquetFormatToBrief(state.format),
    }));
    setHasExistingDraft(false);
    setPrefillAppliedToast(true);
    window.setTimeout(() => setPrefillAppliedToast(false), 2400);
  }, [banquet]);

  const handleResetDraft = useCallback(() => {
    try {
      window.localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setForm(createPrefilledState(banquet, defaultGuestName));
    setHasExistingDraft(false);
    setErrorMessage(null);
    setStep(0);
  }, [banquet, defaultGuestName]);

  const handleCopyBriefLink = useCallback(async () => {
    const baseUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}${window.location.pathname}`
        : 'https://волна-лаундж.рф/';
    const ok = await copyTextToClipboard(`${baseUrl}#brief`);
    if (ok) {
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 2200);
    }
  }, []);

  const goToStep = useCallback(
    (nextStep: number) => {
      const clamped = Math.max(0, Math.min(BRIEF_STEPS.length - 1, nextStep));
      setStep(clamped);
      setErrorMessage(null);
      scrollStepToTop();
    },
    [scrollStepToTop],
  );

  const validateRequired = useCallback((): {
    valid: boolean;
    message?: string;
    targetStep?: number;
  } => {
    if (form.eventName.trim().length < 2) {
      return {
        valid: false,
        message: 'Укажите название мероприятия или компании (вопрос 1).',
        targetStep: 0,
      };
    }
    if (!form.eventDate) {
      return {
        valid: false,
        message: 'Выберите дату мероприятия (вопрос 2).',
        targetStep: 0,
      };
    }
    if (form.eventTimeRange.trim().length < 3) {
      return {
        valid: false,
        message: 'Укажите время проведения для гостей (вопрос 3).',
        targetStep: 0,
      };
    }
    if (form.guestsCount.trim().length < 1) {
      return {
        valid: false,
        message: 'Укажите количество гостей (вопрос 5).',
        targetStep: 0,
      };
    }
    if (form.decisionMaker.trim().length < 5) {
      return {
        valid: false,
        message:
          'Укажите ФИО и телефон ответственного лица на площадке — ЛПР (вопрос 6).',
        targetStep: 0,
      };
    }
    if (!form.rulesConfirmed) {
      return {
        valid: false,
        message:
          'Подтвердите точность анкеты, возрастной ценз 18+ и правило единого ЛПР (вопрос 25).',
        targetStep: 6,
      };
    }
    if (!form.consent152fz) {
      return {
        valid: false,
        message:
          'Необходимо согласие на обработку персональных данных (152-ФЗ).',
        targetStep: 6,
      };
    }
    return { valid: true };
  }, [form]);

  const handleSubmit = async () => {
    const check = validateRequired();
    if (!check.valid) {
      if (typeof check.targetStep === 'number') {
        setStep(check.targetStep);
      }
      setErrorMessage(check.message ?? 'Проверьте обязательные поля.');
      scrollStepToTop();
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMessage(
        'Нет подключения к сети. Черновик анкеты сохранён на вашем устройстве — нажмите «Отправить» снова, когда появится интернет.',
      );
      return;
    }

    setSubmitting(true);
    setSubmitStage('ai');
    setAiStatus('loading');
    setAiPlan(null);
    setAiError(null);
    setErrorMessage(null);

    const briefId = buildBriefId();
    const { moscowTime } = getVenueScheduleStatus();
    const eventDateFormatted = formatDateRu(form.eventDate);
    const sourceLabel =
      vkModule === 'vk-banquet'
        ? 'ВК Мини-приложение (Банкеты)'
        : vkModule === 'vk-menu'
          ? 'ВК Мини-приложение (Меню)'
          : 'Сайт волна-лаундж.рф (#brief)';

    const estimateForSubmit: EventBriefEstimateSummary = {
      ...estimateSummary,
      estimateText: banquet.formatEstimateText(briefId, {
        name: form.decisionMaker.trim(),
      }),
    };

    const basePayload: EventBriefPayload = {
      type: 'event_brief',
      briefId,
      eventName: form.eventName.trim(),
      eventDate: form.eventDate,
      eventDateFormatted,
      eventTimeRange: form.eventTimeRange.trim(),
      setupArrivalTime: form.setupArrivalTime.trim() || 'Не указано',
      guestsCount: form.guestsCount.trim(),
      decisionMaker: form.decisionMaker.trim(),
      closureFormat: form.closureFormat,
      seatingWishes: form.seatingWishes.trim() || 'Не указано',
      decorAndPhotozone: form.decorAndPhotozone.trim() || 'Не указано',
      welcomeDrink: form.welcomeDrink,
      programTimeline: form.programTimeline.trim() || 'Не указано',
      alcoholFormat: form.alcoholFormat,
      alcoholDeliveryTiming: form.alcoholDeliveryTiming,
      guestAlcoholCocktails: form.guestAlcoholCocktails,
      drinksPreorder: form.drinksPreorder.trim() || 'Не указано',
      glasswareFormat: form.glasswareFormat,
      foodCateringCake: form.foodCateringCake.trim() || 'Не указано',
      hookahFormat: form.hookahFormat,
      hookahLimitAndZones: form.hookahLimitAndZones.trim() || 'Не указано',
      contractors: form.contractors.trim() || 'Не указано',
      equipmentNeeds:
        form.equipmentNeeds.length > 0
          ? form.equipmentNeeds.join(', ')
          : 'Не указано',
      karaokeOrExtra: form.karaokeOrExtra,
      playlistDeadline: form.playlistDeadline.trim() || 'Не указано',
      paymentAndRequisites: form.paymentAndRequisites.trim() || 'Не указано',
      rulesConfirmed: form.rulesConfirmed,
      consent152fz: form.consent152fz,
      answersSummary: buildAnswersSummary(form),
      estimate: estimateForSubmit,
      source: vkModule,
      sourceLabel,
      moscowTime,
      createdAt: new Date().toISOString(),
    };

    lastPayloadRef.current = basePayload;

    try {
      // 1. Analyze questionnaire + calculator estimate with Gemini API on server
      const aiResult = await analyzeEventBriefWithGemini(basePayload);
      let aiPlanSummary: string | undefined;

      if (aiResult.ok && aiResult.plan) {
        setAiPlan(aiResult.plan);
        setAiStatus('ready');
        aiPlanSummary = formatAiPlanPlainText(
          aiResult.plan,
          basePayload.eventName,
          eventDateFormatted,
        );
        trackMetrikaGoal('event_brief_ai_plan', {
          dishes: aiResult.plan.menuRecommendations.length,
        });
      } else {
        setAiStatus('error');
        setAiError(
          aiResult.error ??
            'Не удалось сформировать ИИ-рекомендации. Вы можете повторить запрос ниже.',
        );
      }

      // 2. Deliver ONE unified booking (estimate + 25 answers + AI summary) to manager via GAS v3.2
      setSubmitStage('sending');
      const finalPayload: EventBriefPayload = aiPlanSummary
        ? { ...basePayload, aiPlanSummary }
        : basePayload;

      const result = await submitEventBrief(finalPayload);
      if (result.deliveryMode === 'offline') {
        setErrorMessage(
          'Нет подключения к сети. Черновик анкеты сохранён на вашем устройстве — нажмите «Завершить бронирование» снова, когда появится интернет.',
        );
        return;
      }

      trackMetrikaGoal('banquet_booking_complete', {
        guests: banquet.state.guests,
        total: banquet.totals.totalCost,
        source: vkModule,
      });
      trackMetrikaGoal('event_brief_submit', { source: vkModule });

      const fullBookingParts = [
        estimateForSubmit.estimateText,
        '',
        `АНКЕТА МЕРОПРИЯТИЯ ${briefId}:`,
        basePayload.answersSummary,
      ];
      if (aiPlanSummary) {
        fullBookingParts.push('', aiPlanSummary);
      }
      const fullBookingText = fullBookingParts.join('\n');

      const telegramPrefillText = [
        `Здравствуйте! Отправил(а) бронирование банкета ${briefId} через сайт «Волна Лаундж».`,
        `Мероприятие: ${basePayload.eventName}`,
        `Дата и время: ${eventDateFormatted}, ${basePayload.eventTimeRange}`,
        `Площадка и гости: ${estimateForSubmit.formatLabel}, ${basePayload.guestsCount}`,
        `Предварительная смета: ${estimateForSubmit.totalCost.toLocaleString('ru-RU')} ₽ (предоплата 50% аренды: ${estimateForSubmit.prepay.toLocaleString('ru-RU')} ₽)`,
        `Ответственный (ЛПР): ${basePayload.decisionMaker}`,
      ].join('\n');

      void copyTextToClipboard(fullBookingText);

      try {
        window.localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      setSubmittedInfo({
        briefId,
        eventName: basePayload.eventName,
        eventDateFormatted,
        formatLabel: estimateForSubmit.formatLabel,
        guestsCount: basePayload.guestsCount,
        totalCost: estimateForSubmit.totalCost,
        prepay: estimateForSubmit.prepay,
        fullBookingText,
        telegramPrefillText,
      });
      scrollStepToTop();
    } catch {
      setErrorMessage(
        'Не удалось отправить бронирование. Черновик сохранён — попробуйте ещё раз через пару секунд.',
      );
    } finally {
      setSubmitting(false);
      setSubmitStage('idle');
    }
  };

  const handleRetryAiAnalysis = useCallback(async () => {
    const payload = lastPayloadRef.current;
    if (!payload) {
      return;
    }
    setAiStatus('loading');
    setAiError(null);
    const aiResult = await analyzeEventBriefWithGemini(payload);
    if (aiResult.ok && aiResult.plan) {
      setAiPlan(aiResult.plan);
      setAiStatus('ready');
      trackMetrikaGoal('event_brief_ai_plan', {
        dishes: aiResult.plan.menuRecommendations.length,
      });
    } else {
      setAiStatus('error');
      setAiError(
        aiResult.error ??
          'Не удалось сформировать ИИ-рекомендации. Попробуйте ещё раз.',
      );
    }
  }, []);

  const handleCopyAiPlan = useCallback(async () => {
    if (!aiPlan || !submittedInfo) {
      return;
    }
    const text = formatAiPlanPlainText(
      aiPlan,
      submittedInfo.eventName,
      submittedInfo.eventDateFormatted,
    );
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setAiCopied(true);
      window.setTimeout(() => setAiCopied(false), 2400);
    }
  }, [aiPlan, submittedInfo]);

  const handleCopyFullBooking = useCallback(async () => {
    if (!submittedInfo) {
      return;
    }
    const ok = await copyTextToClipboard(submittedInfo.fullBookingText);
    if (ok) {
      setBookingCopied(true);
      window.setTimeout(() => setBookingCopied(false), 2400);
    }
  }, [submittedInfo]);

  const guestEstimate = useMemo(
    () => parseNumericGuestEstimate(form.guestsCount),
    [form.guestsCount],
  );
  const showChillingWarning =
    form.alcoholFormat !== 'Алкоголь по меню бара' &&
    form.alcoholDeliveryTiming === 'Привезём вместе с гостями';
  const showWelcomeGlasswareNote =
    guestEstimate >= 40 &&
    form.welcomeDrink === 'Да, игристое и бокалы на входе';
  const showTechDeadlineNote =
    form.karaokeOrExtra !== 'Нет' ||
    form.equipmentNeeds.includes('Привезём своё оборудование');

  const hasCalculatorDiff = Boolean(
    banquet.state.selectedDate || banquet.state.occasion || banquet.state.guests,
  );

  if (!isOpen) {
    return null;
  }

  const currentStepMeta = BRIEF_STEPS[step] ?? BRIEF_STEPS[0];
  const progressPercent = Math.round(((step + 1) / BRIEF_STEPS.length) * 100);

  return (
    <SheetModal
      isOpen={isOpen}
      title={
        submittedInfo
          ? 'Бронирование отправлено'
          : 'Опросник и бронирование банкета'
      }
      subtitle={
        submittedInfo
          ? `Заявка ${submittedInfo.briefId}, смета и анкета переданы управляющему в Telegram`
          : 'Шаг 2 из 3 · 25 вопросов (строго 18+) → единая отправка сметы и анкеты в Telegram'
      }
      maxWidthClass="md:max-w-2xl"
      onClose={onClose}
    >
      <div ref={topAnchorRef} className="space-y-4">
        {submittedInfo ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--status-open)]/40 bg-[var(--status-open-soft)] text-[var(--status-open)]">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>

            <div>
              <p className="text-xs font-semibold tracking-wider text-[var(--accent-gold)] uppercase tabular-nums">
                Бронирование {submittedInfo.briefId} отправлено
              </p>
              <h3 className="font-display mt-1 text-2xl font-bold text-[var(--accent-gold-strong)]">
                Заявка и анкета уже у управляющего
              </h3>
              <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                Мероприятие{' '}
                <strong className="text-[var(--ink-primary)]">
                  «{submittedInfo.eventName}»
                </strong>{' '}
                ({submittedInfo.eventDateFormatted}) вместе со сметой из
                калькулятора передано в Telegram-бот управляющего. Он проверит
                дату, свяжется с вами для фиксации и подготовит бриф команде.
              </p>
            </div>

            {/* Unified Estimate & Prepay Summary */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left text-xs">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <p className="text-[var(--ink-muted)]">Площадка и гости</p>
                  <p className="mt-0.5 font-semibold text-[var(--ink-primary)]">
                    {submittedInfo.formatLabel} · {submittedInfo.guestsCount}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--ink-muted)]">Дата мероприятия</p>
                  <p className="mt-0.5 font-semibold text-[var(--ink-primary)] tabular-nums">
                    {submittedInfo.eventDateFormatted}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--ink-muted)]">Предварительная смета</p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--accent-gold-strong)] tabular-nums">
                    {submittedInfo.totalCost.toLocaleString('ru-RU')} ₽
                  </p>
                </div>
                <div>
                  <p className="text-[var(--ink-muted)]">
                    Предоплата 50% от аренды
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                    {submittedInfo.prepay.toLocaleString('ru-RU')} ₽
                  </p>
                </div>
              </div>
            </div>

            {/* Gemini AI Menu & Timeline Recommendations */}
            <div className="rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
                <div className="flex items-center gap-2">
                  <Sparkles
                    className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                      Рекомендации по меню и таймингу
                    </h4>
                    <p className="text-[11px] text-[var(--ink-muted)]">
                      Сформировано на основе ваших ответов и меню «Волна Лаундж»
                    </p>
                  </div>
                </div>

                {aiStatus === 'ready' && aiPlan ? (
                  <button
                    type="button"
                    onClick={() => void handleCopyAiPlan()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
                  >
                    {aiCopied ? (
                      <>
                        <Check
                          className="h-3.5 w-3.5 text-[var(--status-open)]"
                          aria-hidden="true"
                        />
                        <span className="text-[var(--status-open)]">
                          Скопировано
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Скопировать план</span>
                      </>
                    )}
                  </button>
                ) : null}
              </div>

              {aiStatus === 'loading' ? (
                <div className="flex items-center gap-2.5 py-5 text-xs text-[var(--ink-secondary)]">
                  <Loader2
                    className="h-4 w-4 shrink-0 animate-spin text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>
                    Подбираем блюда из банкетного меню, порции и тайминг вечера…
                  </span>
                </div>
              ) : null}

              {aiStatus === 'error' ? (
                <div className="mt-3 space-y-2.5">
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {aiError ||
                      'Не удалось сформировать рекомендации прямо сейчас.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleRetryAiAnalysis()}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3.5 text-xs font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-elevated)]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Повторить анализ ИИ</span>
                  </button>
                </div>
              ) : null}

              {aiStatus === 'ready' && aiPlan ? (
                <div className="mt-3.5 space-y-4">
                  {aiPlan.summary ? (
                    <p className="text-xs leading-relaxed text-[var(--ink-primary)] sm:text-[13px]">
                      {aiPlan.summary}
                    </p>
                  ) : null}

                  {/* Recommended menu items */}
                  {aiPlan.menuRecommendations.length > 0 ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                          <UtensilsCrossed
                            className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                            aria-hidden="true"
                          />
                          <span>Рекомендуемое банкетное меню</span>
                        </p>
                        {aiPlan.estimatedMenuTotalRub > 0 ? (
                          <span className="text-xs font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                            ~{aiPlan.estimatedMenuTotalRub.toLocaleString('ru-RU')} ₽
                          </span>
                        ) : null}
                      </div>

                      <div className="divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65">
                        {aiPlan.menuRecommendations.map((item, idx) => (
                          <div
                            key={`${item.dishName}-${idx}`}
                            className="px-3 py-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                              <span className="font-semibold text-[var(--ink-primary)]">
                                {item.dishName}
                              </span>
                              <span className="font-medium text-[var(--accent-gold-strong)] tabular-nums">
                                {item.portions}
                                {item.estimatedPriceRub > 0
                                  ? ` · ~${item.estimatedPriceRub.toLocaleString('ru-RU')} ₽`
                                  : ''}
                              </span>
                            </div>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-muted)]">
                              <span className="text-[var(--ink-secondary)]">
                                {item.category}
                              </span>
                              {item.reason ? ` — ${item.reason}` : ''}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/* Recommended banquet timeline */}
                  {aiPlan.timeline.length > 0 ? (
                    <div className="space-y-2">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                        <Clock
                          className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                          aria-hidden="true"
                        />
                        <span>Рекомендуемый тайминг («Время — Событие»)</span>
                      </p>
                      <ol className="space-y-1.5">
                        {aiPlan.timeline.map((slot, idx) => (
                          <li
                            key={`${slot.time}-${idx}`}
                            className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/55 px-3 py-2 text-xs"
                          >
                            <span className="min-w-[68px] shrink-0 font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                              {slot.time}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[var(--ink-primary)]">
                                {slot.title}
                              </p>
                              {slot.details ? (
                                <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                                  {slot.details}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  {/* Bar and preparation tips */}
                  {aiPlan.barAndPrepTips.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                        <Wine
                          className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                          aria-hidden="true"
                        />
                        <span>Советы по бару и подготовке</span>
                      </p>
                      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--ink-secondary)]">
                        {aiPlan.barAndPrepTips.map((tip, idx) => (
                          <li key={idx}>{tip}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Direct manager contact & full booking copy */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left">
              <p className="text-xs font-semibold text-[var(--ink-primary)]">
                Хотите ускорить фиксацию даты? Напишите или позвоните
                управляющему:
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
                <a
                  href={`${TG_MANAGER}?text=${encodeURIComponent(submittedInfo.telegramPrefillText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lounge-gold-cta inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-opacity hover:opacity-95"
                >
                  <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Написать в Telegram</span>
                </a>
                <a
                  href={VK_MANAGER}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)]"
                >
                  <MessageCircle
                    className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Написать в ВК</span>
                </a>
                <a
                  href={`tel:${PHONE_TEL}`}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)]"
                >
                  <Phone
                    className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Позвонить</span>
                </a>
              </div>

              <button
                type="button"
                onClick={() => void handleCopyFullBooking()}
                className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 px-3.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
              >
                {bookingCopied ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[var(--status-open)]"
                      aria-hidden="true"
                    />
                    <span className="text-[var(--status-open)]">
                      Полная заявка (смета + анкета) скопирована
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Скопировать полную заявку (смета + анкета)</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-left text-xs leading-relaxed text-[var(--ink-secondary)]">
              <p className="font-semibold text-[var(--ink-primary)]">
                Напоминание по дедлайнам:
              </p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                <li>
                  Плейлист, видео и тех. проверка оборудования — минимум за 2–3
                  дня до даты.
                </li>
                <li>
                  Свой алкоголь лучше привезти накануне или утром в день
                  банкета, чтобы успеть охладить.
                </li>
                <li>
                  Все изменения в день банкета принимаются строго через
                  указанного ЛПР.
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={onClose}
                className="lounge-gold-cta min-h-[46px] rounded-xl px-6 text-sm font-semibold transition-opacity hover:opacity-95"
              >
                Вернуться к банкетам
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubmittedInfo(null);
                  setAiStatus('idle');
                  setAiPlan(null);
                  setAiError(null);
                  setForm(createPrefilledState(banquet, defaultGuestName));
                  setStep(0);
                }}
                className="min-h-[46px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)]"
              >
                Заполнить новую заявку
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Top utility bar: copy direct link + calculator sync + reset draft */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
              <div className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                <ClipboardList
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span className="font-medium tabular-nums">
                  Шаг {step + 1} из {BRIEF_STEPS.length}
                </span>
                <span className="text-[var(--ink-subtle)]">·</span>
                <span className="text-[var(--ink-muted)]">
                  Черновик сохраняется сам
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyBriefLink()}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
                >
                  {linkCopied ? (
                    <>
                      <Check
                        className="h-3.5 w-3.5 text-[var(--status-open)]"
                        aria-hidden="true"
                      />
                      <span className="text-[var(--status-open)]">
                        Ссылка скопирована
                      </span>
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Ссылка на анкету</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetDraft}
                  title="Очистить все поля анкеты"
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-[11px] font-medium text-[var(--ink-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  <span>Сбросить</span>
                </button>
              </div>
            </div>

            {/* Optional 1-click calculator sync banner if restored from saved draft */}
            {hasExistingDraft && hasCalculatorDiff && step === 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3.5 py-2.5 text-xs">
                <span className="text-[var(--ink-primary)]">
                  Восстановлен сохранённый черновик. Подставить дату, гостей и
                  формат из калькулятора?
                </span>
                <button
                  type="button"
                  onClick={handleApplyCalculatorData}
                  className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg border border-[var(--border-accent)] bg-[var(--bg-surface)] px-3 font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-elevated)]"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Подставить из калькулятора</span>
                </button>
              </div>
            ) : null}

            {prefillAppliedToast ? (
              <p className="rounded-xl border border-[var(--status-open)]/35 bg-[var(--status-open-soft)] px-3 py-2 text-xs text-[var(--status-open)]">
                Дата, время, гости и формат площадки подставлены из калькулятора.
              </p>
            ) : null}

            {/* Clickable 7-step navigator + progress bar */}
            <div className="space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                <div
                  className="h-full rounded-full bg-[var(--accent-gold)] transition-all duration-200"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              <div
                role="tablist"
                aria-label="Блоки анкеты мероприятия"
                className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5"
              >
                {BRIEF_STEPS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === step;
                  const isDone = item.id < step;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => goToStep(item.id)}
                      className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                        isActive
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] font-semibold text-[var(--accent-gold-strong)]'
                          : isDone
                            ? 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/60 text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isActive
                            ? 'text-[var(--accent-gold)]'
                            : 'text-[var(--ink-muted)]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {item.id + 1}. {item.short}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active step heading */}
            <div className="border-b border-[var(--border-subtle)] pb-2">
              <h3 className="font-display text-lg font-bold text-[var(--accent-gold-strong)] sm:text-xl">
                {currentStepMeta.title}
              </h3>
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[var(--status-closed)]/45 bg-[var(--status-closed-soft)] px-3.5 py-2.5 text-xs text-[var(--status-closed)]"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <span>{errorMessage}</span>
              </div>
            ) : null}

            {/* ===================== STEP 1: Questions 1–6 ===================== */}
            {step === 0 ? (
              <div className="space-y-3.5">
                {/* Live calculator estimate summary strip */}
                <div className="rounded-xl border border-[var(--border-accent)]/60 bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--accent-gold-strong)]">
                      Смета из калькулятора:{' '}
                      {estimateSummary.totalCost.toLocaleString('ru-RU')} ₽
                    </span>
                    <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      Предоплата 50% аренды:{' '}
                      {estimateSummary.prepay.toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    {estimateSummary.formatLabel} ({estimateSummary.hours} ч) ·{' '}
                    Аренда {estimateSummary.rentCost.toLocaleString('ru-RU')} ₽ ·{' '}
                    {estimateSummary.kitchenSummary}:{' '}
                    {estimateSummary.kitchenCost.toLocaleString('ru-RU')} ₽
                    {banquet.state.selectedDate
                      ? ` · Дата ${formatRuDate(banquet.state.selectedDate)}`
                      : ''}
                  </p>
                  {estimateSummary.customItemsCount > 0 ? (
                    <p className="mt-1 text-[11px] text-[var(--accent-gold)]">
                      Выбранные блюда ({estimateSummary.customItemsCount} порц.)
                      автоматически прикрепятся к брони и ИИ-рекомендациям.
                    </p>
                  ) : null}
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    1. Название мероприятия / компании{' '}
                    <span className="text-[var(--accent-gold)]">*</span>
                  </span>
                  <input
                    type="text"
                    value={form.eventName}
                    onChange={(e) => updateField('eventName', e.target.value)}
                    placeholder="Например: Корпоратив «Северсталь» или Юбилей Анны"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                      2. Дата мероприятия{' '}
                      <span className="text-[var(--accent-gold)]">*</span>
                    </span>
                    <input
                      type="date"
                      min={todayIso}
                      value={form.eventDate}
                      onChange={(e) => updateField('eventDate', e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                      3. Время проведения для гостей{' '}
                      <span className="text-[var(--accent-gold)]">*</span>
                    </span>
                    <input
                      type="text"
                      value={form.eventTimeRange}
                      onChange={(e) =>
                        updateField('eventTimeRange', e.target.value)
                      }
                      placeholder="Например: 18:00 – 01:00"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                      4. Время заезда организаторов / подрядчиков
                    </span>
                    <input
                      type="text"
                      value={form.setupArrivalTime}
                      onChange={(e) =>
                        updateField('setupArrivalTime', e.target.value)
                      }
                      placeholder="Например: 16:30 (декор и DJ)"
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </label>

                  <label className="block space-y-1.5">
                    <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                      5. Количество гостей (точное или диапазон){' '}
                      <span className="text-[var(--accent-gold)]">*</span>
                    </span>
                    <input
                      type="text"
                      value={form.guestsCount}
                      onChange={(e) =>
                        updateField('guestsCount', e.target.value)
                      }
                      placeholder="Например: 35–40 чел."
                      className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    6. Ответственное лицо на площадке (ЛПР): ФИО и телефон{' '}
                    <span className="text-[var(--accent-gold)]">*</span>
                  </span>
                  <input
                    type="text"
                    value={form.decisionMaker}
                    onChange={(e) =>
                      updateField('decisionMaker', e.target.value)
                    }
                    placeholder="Например: Иванова Мария, +7 (900) 000-00-00"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <span className="block text-[11px] leading-relaxed text-[var(--ink-muted)]">
                    Единственный человек, уполномоченный менять тайминг и
                    согласовывать доп. расходы в день банкета.
                  </span>
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 2: Questions 7–9 ===================== */}
            {step === 1 ? (
              <div className="space-y-4">
                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    7. Формат закрытия площадки
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {BRIEF_CLOSURE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('closureFormat', option)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.closureFormat === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.closureFormat === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    1-й этаж: барная стойка, активная зона, танцы, неон. 2-й
                    этаж: камерный лаундж, диваны, проектор, свечи.
                  </p>
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    8. Пожелания по рассадке и использованию этажей
                  </span>
                  <textarea
                    rows={3}
                    value={form.seatingWishes}
                    onChange={(e) =>
                      updateField('seatingWishes', e.target.value)
                    }
                    placeholder="Например: банкетная рассадка на 2-м этаже, фуршет и танцпол на 1-м, нужна ли перестановка мебели, где зона ведущего"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    9. Декор и фотозона
                  </span>
                  <textarea
                    rows={3}
                    value={form.decorAndPhotozone}
                    onChange={(e) =>
                      updateField('decorAndPhotozone', e.target.value)
                    }
                    placeholder="Будут ли шары, фотозона, цветы, во сколько приедут декораторы на монтаж"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <div className="flex items-start gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>
                      Обратите внимание: конфетти, блёстки, хлопушки, пиротехника
                      и крепление декора на скотч/гвозди к стенам запрещены.
                    </span>
                  </div>
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 3: Questions 10–11 ===================== */}
            {step === 2 ? (
              <div className="space-y-4">
                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    10. Нужен ли велком-дринк и обслуживание на входе?
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_WELCOME_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('welcomeDrink', option)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.welcomeDrink === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.welcomeDrink === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>

                  {showWelcomeGlasswareNote ? (
                    <div className="flex items-start gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3 py-2 text-[11px] text-[var(--ink-secondary)]">
                      <Sparkles
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>
                        Отмечено {guestEstimate}+ гостей и велком: бар заранее
                        подготовит необходимое количество фужеров и лёд.
                      </span>
                    </div>
                  ) : null}
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    11. Официальная часть и ключевые точки программы («Время —
                    Событие»)
                  </span>
                  <textarea
                    rows={5}
                    value={form.programTimeline}
                    onChange={(e) =>
                      updateField('programTimeline', e.target.value)
                    }
                    placeholder={
                      'Например:\n18:00 — сбор гостей и велком\n18:30 — официальная часть и тосты\n19:30 — подача горячего\n21:00 — вынос торта\n21:30 — диджей и танцы, переход на пластик\n01:00 — финал'
                    }
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <span className="block text-[11px] text-[var(--ink-muted)]">
                    Укажите ориентировочные слоты: сбор гостей, официальная
                    часть, работа ведущего, вынос горячего/торта, начало танцев,
                    финал.
                  </span>
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 4: Questions 12–17 ===================== */}
            {step === 3 ? (
              <div className="space-y-4">
                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    12. Алкоголь на мероприятии
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_ALCOHOL_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('alcoholFormat', option)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.alcoholFormat === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.alcoholFormat === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-[var(--ink-muted)]">
                    Ориентир пробкового сбора: 400 ₽ — вино / игристое, 500 ₽ —
                    крепкий алкоголь (за бутылку).
                  </p>
                </fieldset>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    13. Если алкоголь свой — когда планируете его привезти?
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_ALCOHOL_DELIVERY_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          updateField('alcoholDeliveryTiming', option)
                        }
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.alcoholDeliveryTiming === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.alcoholDeliveryTiming === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>

                  {showChillingWarning ? (
                    <div className="flex items-start gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-primary)]">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                        aria-hidden="true"
                      />
                      <span>
                        Важно: если привезти игристое и белое вино вместе с
                        гостями, оно не успеет охладиться. Рекомендуем
                        согласовать доставку накануне или утром в день банкета.
                      </span>
                    </div>
                  ) : null}
                </fieldset>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    14. Нужно ли приготовление коктейлей на баре из алкоголя
                    гостей?
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_COCKTAILS_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() =>
                          updateField('guestAlcoholCocktails', option)
                        }
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.guestAlcoholCocktails === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.guestAlcoholCocktails === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    15. Предзаказ соков и газировки (вкусы и количество литров)
                  </span>
                  <textarea
                    rows={2}
                    value={form.drinksPreorder}
                    onChange={(e) =>
                      updateField('drinksPreorder', e.target.value)
                    }
                    placeholder="Например: сок апельсин 4 л, вишня 4 л, яблоко 2 л, кола 6 л"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                  <span className="block text-[11px] text-[var(--ink-muted)]">
                    Ориентир: соки 2 л (ананас, яблоко, вишня, апельсин) — 500 ₽;
                    газировка 2 л — 400 ₽.
                  </span>
                </label>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    16. Посуда (стекло / пластик)
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_GLASSWARE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('glasswareFormat', option)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.glasswareFormat === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.glasswareFormat === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    17. Еда, кейтеринг и торт
                  </span>
                  <textarea
                    rows={3}
                    value={form.foodCateringCake}
                    onChange={(e) =>
                      updateField('foodCateringCake', e.target.value)
                    }
                    placeholder="Наше банкетное меню или кейтеринг, нужно ли место в холодильнике под торт, нужна ли посуда/приборы/нож для торта, кто отвечает за вынос"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 5: Questions 18–19 ===================== */}
            {step === 4 ? (
              <div className="space-y-4">
                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    18. Формат заказа и оплаты кальянов
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_HOOKAH_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('hookahFormat', option)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.hookahFormat === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.hookahFormat === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    19. Лимит по кальянам и наличие некурящих зон
                  </span>
                  <input
                    type="text"
                    value={form.hookahLimitAndZones}
                    onChange={(e) =>
                      updateField('hookahLimitAndZones', e.target.value)
                    }
                    placeholder="Например: До 10 чаш в общий счёт; 2-й этаж держим без дыма до 20:00"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 6: Questions 20–23 ===================== */}
            {step === 5 ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    20. Подрядчики (ведущий, диджей, фотограф и др.)
                  </span>
                  <textarea
                    rows={3}
                    value={form.contractors}
                    onChange={(e) => updateField('contractors', e.target.value)}
                    placeholder="Кто будет, имена/телефоны и точное время работы на площадке"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    21. Оборудование и музыка (отметьте нужное)
                  </legend>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {BRIEF_EQUIPMENT_OPTIONS.map((option) => {
                      const checked = form.equipmentNeeds.includes(option);
                      return (
                        <button
                          key={option}
                          type="button"
                          role="checkbox"
                          aria-checked={checked}
                          onClick={() => toggleEquipment(option)}
                          className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                            checked
                              ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                          }`}
                        >
                          <span>{option}</span>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                              checked
                                ? 'border-[var(--accent-gold)] bg-[var(--accent-gold)] text-[var(--ink-on-gold)]'
                                : 'border-[var(--border-strong)]'
                            }`}
                          >
                            {checked ? <Check className="h-3 w-3" /> : null}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-semibold text-[var(--ink-primary)]">
                    22. Планируется ли караоке или другие доп. активности?
                  </legend>
                  <div className="space-y-2">
                    {BRIEF_KARAOKE_OPTIONS.map((option) => (
                      <button
                        key={option}
                        type="button"
                        onClick={() => updateField('karaokeOrExtra', option)}
                        className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors sm:text-sm ${
                          form.karaokeOrExtra === option
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)]'
                        }`}
                      >
                        <span>{option}</span>
                        {form.karaokeOrExtra === option ? (
                          <Check className="h-4 w-4 shrink-0 text-[var(--accent-gold)]" />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </fieldset>

                {showTechDeadlineNote ? (
                  <div className="flex items-start gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3 py-2 text-[11px] leading-relaxed text-[var(--ink-primary)]">
                    <AlertTriangle
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span>
                      Для караоке и стороннего оборудования обязательна
                      техническая проверка на площадке минимум за 2 дня до
                      банкета.
                    </span>
                  </div>
                ) : null}

                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    23. Когда пришлёте плейлист и медиаматериалы на проверку?
                  </span>
                  <input
                    type="text"
                    value={form.playlistDeadline}
                    onChange={(e) =>
                      updateField('playlistDeadline', e.target.value)
                    }
                    placeholder="Дедлайн: минимум за 2–3 дня до мероприятия"
                    className="min-h-[44px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>
              </div>
            ) : null}

            {/* ===================== STEP 7: Questions 24–25 + Review ===================== */}
            {step === 6 ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                    24. Способ оплаты и реквизиты
                  </span>
                  <textarea
                    rows={3}
                    value={form.paymentAndRequisites}
                    onChange={(e) =>
                      updateField('paymentAndRequisites', e.target.value)
                    }
                    placeholder="Наличные / перевод / счёт на юрлицо; если по счёту — укажите реквизиты организации и контакт бухгалтера"
                    className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
                  />
                </label>

                {/* Combined booking + calculator estimate review card */}
                <div className="space-y-3 rounded-xl border border-[var(--border-accent)]/60 bg-[var(--bg-surface)] p-3.5 text-xs">
                  <p className="font-semibold text-[var(--accent-gold-strong)]">
                    Итоговая сводка бронирования перед отправкой в Telegram
                  </p>
                  <dl className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <div>
                      <dt className="text-[var(--ink-muted)]">Мероприятие:</dt>
                      <dd className="font-medium text-[var(--ink-primary)]">
                        {form.eventName.trim() || 'Не указано'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">Дата и время:</dt>
                      <dd className="font-medium text-[var(--ink-primary)] tabular-nums">
                        {formatDateRu(form.eventDate)} ·{' '}
                        {form.eventTimeRange.trim() || '—'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">Гости и формат:</dt>
                      <dd className="font-medium text-[var(--ink-primary)]">
                        {form.guestsCount.trim() || '—'} · {form.closureFormat}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--ink-muted)]">ЛПР на площадке:</dt>
                      <dd className="font-medium text-[var(--ink-primary)]">
                        {form.decisionMaker.trim() || 'Не указан'}
                      </dd>
                    </div>
                  </dl>

                  <div className="border-t border-[var(--border-subtle)] pt-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-[var(--ink-muted)]">
                        Аренда ({estimateSummary.formatLabel},{' '}
                        {estimateSummary.hours} ч):
                      </span>
                      <span className="font-medium text-[var(--ink-primary)] tabular-nums">
                        {estimateSummary.rentCost.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-[var(--ink-muted)]">
                        Кухня ({estimateSummary.kitchenSummary}):
                      </span>
                      <span className="font-medium text-[var(--ink-primary)] tabular-nums">
                        {estimateSummary.kitchenCost.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--border-subtle)] pt-2">
                      <span className="font-semibold text-[var(--ink-primary)]">
                        Итого по смете:
                      </span>
                      <span className="text-sm font-bold text-[var(--accent-gold-strong)] tabular-nums">
                        {estimateSummary.totalCost.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                      <span>Предоплата 50% от аренды для фиксации даты:</span>
                      <span className="font-semibold text-[var(--ink-secondary)] tabular-nums">
                        {estimateSummary.prepay.toLocaleString('ru-RU')} ₽
                      </span>
                    </div>
                  </div>
                </div>

                {/* Question 25 required checkbox */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] p-3 text-xs leading-relaxed text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={form.rulesConfirmed}
                    onChange={(e) =>
                      updateField('rulesConfirmed', e.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                  />
                  <span>
                    <strong className="font-semibold">
                      25. Подтверждение правил (строго 18+):{' '}
                    </strong>
                    Подтверждаю, что все гости старше 18 лет, анкета заполнена
                    точно, а любые изменения в день мероприятия согласуются
                    строго через указанного ЛПР.
                  </span>
                </label>

                {/* 152-FZ Consent checkbox */}
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
                  <input
                    type="checkbox"
                    checked={form.consent152fz}
                    onChange={(e) =>
                      updateField('consent152fz', e.target.checked)
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-gold)]"
                  />
                  <span>
                    Даю{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegalModal('consent')}
                      className="font-medium text-[var(--accent-gold-strong)] underline underline-offset-2"
                    >
                      согласие на обработку персональных данных
                    </button>{' '}
                    согласно{' '}
                    <button
                      type="button"
                      onClick={() => onOpenLegalModal('privacy')}
                      className="font-medium text-[var(--accent-gold-strong)] underline underline-offset-2"
                    >
                      Политике ПДн
                    </button>{' '}
                    (152-ФЗ).
                  </span>
                </label>
              </div>
            ) : null}

            {/* Footer step navigation */}
            <div className="flex items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3.5">
              {step > 0 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step - 1)}
                  className="inline-flex min-h-[46px] items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)]"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Назад</span>
                </button>
              ) : (
                <span className="text-[11px] text-[var(--ink-muted)]">
                  * Обязательные поля
                </span>
              )}

              {step < BRIEF_STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => goToStep(step + 1)}
                  className="lounge-gold-cta inline-flex min-h-[46px] items-center gap-1.5 rounded-xl px-5 text-sm font-semibold transition-opacity hover:opacity-95"
                >
                  <span>Далее</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmit()}
                  className="lounge-gold-cta inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitStage === 'ai'
                      ? 'Готовим рекомендации ИИ…'
                      : submitStage === 'sending'
                        ? 'Отправляем бронь в Telegram…'
                        : 'Завершить бронирование и отправить управляющему'}
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </SheetModal>
  );
}
