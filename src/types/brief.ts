import type { VkAppModule } from './app';
import type { BanquetFormatId } from './banquet';

export type FunnelMode = 'quick_estimate' | 'full_brief';
export type LeadIntent = 'price_inquiry' | 'ready_to_book';
export type ContactChannel = 'Telegram' | 'VK' | 'Звонок';

export type BriefClosureFormat =
  | 'Полное закрытие (1 и 2 этаж)'
  | 'Только 2-й этаж'
  | 'Только 1-й этаж'
  | 'Посоветуйте, как лучше';

export type BriefSeatingPlan =
  | 'Да, пришлём схему'
  | 'Свободная посадка'
  | 'Пока не решили'
  | 'Нужен совет менеджера';

export type BriefFoodServingStyle =
  | 'Общие блюда «в стол»'
  | 'Порционно каждому гостю'
  | 'Фуршет'
  | 'Свой кейтеринг'
  | 'Пока не определились';

export type BriefAlcoholFormat =
  | 'Свой алкоголь'
  | 'По бару заведения'
  | 'Комбинированный вариант'
  | 'Интересуюсь ценами и условиями';

export type BriefBottleServing =
  | 'Выставить на столы сразу'
  | 'Держать в холоде и доносить по мере расхода'
  | 'Пока не решили';

export type BriefHookahFormat =
  | 'Включаем в общий бюджет'
  | 'Гости заказывают и платят сами'
  | 'Нужна некурящая зона'
  | 'Без кальянов'
  | 'Пока не решили';

export type BriefExtraBarPolicy =
  | 'Гости оплачивают сами сразу'
  | 'Записываем в общий счёт'
  | 'Только после согласования со мной'
  | 'Обсудим с менеджером';

export type BriefEquipmentSource =
  | 'Используем технику Волны'
  | 'Подрядчики привезут своё'
  | 'Пока не уточняли';

export type BriefReadinessStage =
  | 'Готовы обсуждать бронь и задаток'
  | 'Пока прицениваемся и смотрим варианты';

export type BriefPaymentMethod =
  | 'Наличные / перевод'
  | 'По счёту от юрлица'
  | 'Решим позже';

export type BriefKitchenChoice = 'preset' | 'custom' | 'chef_help';

export const BRIEF_CLOSURE_OPTIONS: readonly {
  value: BriefClosureFormat;
  label: string;
  hint: string;
}[] = [
  {
    value: 'Полное закрытие (1 и 2 этаж)',
    label: 'Весь лаундж (2 этажа)',
    hint: 'До 50 чел. (50+ фуршет) · 30 000 ₽ / 6 ч · включая обе VIP',
  },
  {
    value: 'Только 2-й этаж',
    label: 'Только 2-й этаж',
    hint: 'До 35 чел. · 20 000 ₽ / 6 ч · VIP-комнаты изолированы',
  },
  {
    value: 'Только 1-й этаж',
    label: 'Только 1-й этаж',
    hint: 'Бар, неон и танцы · обсудим условия',
  },
  {
    value: 'Посоветуйте, как лучше',
    label: 'Посоветуйте, как лучше',
    hint: 'Подберём зону под число гостей и формат',
  },
];

export const BRIEF_SEATING_PLAN_OPTIONS: readonly BriefSeatingPlan[] = [
  'Да, пришлём схему',
  'Свободная посадка',
  'Пока не решили',
  'Нужен совет менеджера',
];

export const BRIEF_FOOD_SERVING_OPTIONS: readonly BriefFoodServingStyle[] = [
  'Общие блюда «в стол»',
  'Порционно каждому гостю',
  'Фуршет',
  'Свой кейтеринг',
  'Пока не определились',
];

export const BRIEF_OWN_FOOD_CHECKLIST = [
  'Нужно место в холодильнике (торт / закуски)',
  'Нужна посуда, приборы и нож для торта',
  'Пригодятся контейнеры забрать еду с собой',
  'Уточним ближе к дате',
] as const;

export const BRIEF_ALCOHOL_OPTIONS: readonly {
  value: BriefAlcoholFormat;
  label: string;
  hint: string;
}[] = [
  {
    value: 'Свой алкоголь',
    label: 'Свой алкоголь',
    hint: 'Пробковый сбор: вино 400 ₽ · крепкий 500 ₽ · Б/А и пиво 0 ₽',
  },
  {
    value: 'По бару заведения',
    label: 'По бару заведения',
    hint: 'Коктейли, вино, пиво и крепкое по карте бара',
  },
  {
    value: 'Комбинированный вариант',
    label: 'Комбинированный вариант',
    hint: 'Часть привезём с собой + заказ по бару',
  },
  {
    value: 'Интересуюсь ценами и условиями',
    label: 'Интересуюсь ценами и условиями',
    hint: 'Сравним варианты вместе с менеджером',
  },
];

export const BRIEF_ALCOHOL_CARE_CHECKLIST = [
  {
    id: 'prechill',
    label: 'Привезём алкоголь заранее на охлаждение',
    hint: 'Примем накануне или утром, чтобы игристое было идеальной температуры',
  },
  {
    id: 'cocktails',
    label: 'Нужны коктейли на баре из нашего алкоголя',
    hint: 'Подготовим доп. лёд, сиропы и гарниры',
  },
  {
    id: 'soft_drinks',
    label: 'Нужны соки и газировка от бара',
    hint: 'Соки 2 л (500 ₽) и газировка 2 л (400 ₽) охладим заранее',
  },
  {
    id: 'glass_to_plastic',
    label: 'Начинаем в стекле, ближе к ночи можно перейти на пластик',
    hint: 'Комфортно для активной части вечера и танцев',
  },
] as const;

export const BRIEF_BOTTLE_SERVING_OPTIONS: readonly BriefBottleServing[] = [
  'Выставить на столы сразу',
  'Держать в холоде и доносить по мере расхода',
  'Пока не решили',
];

export const BRIEF_HOOKAH_OPTIONS: readonly BriefHookahFormat[] = [
  'Включаем в общий бюджет',
  'Гости заказывают и платят сами',
  'Нужна некурящая зона',
  'Без кальянов',
  'Пока не решили',
];

export const BRIEF_EXTRA_BAR_POLICY_OPTIONS: readonly BriefExtraBarPolicy[] = [
  'Гости оплачивают сами сразу',
  'Записываем в общий счёт',
  'Только после согласования со мной',
  'Обсудим с менеджером',
];

export const BRIEF_PROGRAM_ELEMENTS = [
  'Велком-зона',
  'Ведущий',
  'Диджей',
  'Свой плейлист',
  'Караоке',
  'Проектор (видео / фото)',
  'Свой декор / фотозона',
  'Пока ничего / не решили',
] as const;

export const BRIEF_EQUIPMENT_SOURCE_OPTIONS: readonly BriefEquipmentSource[] = [
  'Используем технику Волны',
  'Подрядчики привезут своё',
  'Пока не уточняли',
];

export const BRIEF_READINESS_OPTIONS: readonly BriefReadinessStage[] = [
  'Готовы обсуждать бронь и задаток',
  'Пока прицениваемся и смотрим варианты',
];

export const BRIEF_PAYMENT_OPTIONS: readonly BriefPaymentMethod[] = [
  'Наличные / перевод',
  'По счёту от юрлица',
  'Решим позже',
];

export const CONTACT_CHANNEL_OPTIONS: readonly ContactChannel[] = [
  'Telegram',
  'VK',
  'Звонок',
];

export const GUEST_RANGE_CHIPS = [
  { label: 'До 20', value: 15, hint: 'Камерно · 2-й этаж' },
  { label: '20–35', value: 28, hint: '2-й этаж (до 35 чел.)' },
  { label: '35–50', value: 45, hint: 'Всё здание (до 50 чел.)' },
  { label: '50+ фуршет', value: 55, hint: 'Фуршет на 2 этажах' },
] as const;

export interface QuickEstimateHandoffData {
  dateIso: string | null;
  dateUndecided: boolean;
  guests: number;
  guestsUndecided: boolean;
  occasion: string;
  contactName: string;
  contactValue: string;
  preferredChannel: ContactChannel;
}

export interface QuickEstimatePayload {
  type: 'banquet';
  funnel_mode: 'quick_estimate';
  lead_intent: 'price_inquiry';
  pending_clarification: string[];
  code: string;
  dateIso: string;
  date: string;
  guests: number;
  guestsRangeLabel: string;
  hours: number;
  startTime: string;
  occasion: string;
  format: BanquetFormatId;
  formatLabel: string;
  kitchenMode: 'preset';
  kitchenSummary: string;
  rentCost: number;
  kitchenCost: number;
  totalCost: number;
  prepay: number;
  name: string;
  contact: string;
  channel: ContactChannel;
  wishes: string;
  text: string;
  consent152fz: boolean;
  source: VkAppModule;
  sourceLabel: string;
  moscowTime: string;
  createdAt: string;
}

export interface EventBriefFormState {
  // Шаг 1 · Дата и пространство (строго 18+)
  eventName: string;
  dateUndecided: boolean;
  eventDate: string;
  eventTimeRange: string;
  guestsUndecided: boolean;
  guestsCount: string;
  closureFormat: BriefClosureFormat;

  // Шаг 2 · Рассадка и кухня
  seatingPlan: BriefSeatingPlan;
  seatingWishes: string;
  foodServingStyle: BriefFoodServingStyle;
  kitchenChoice: BriefKitchenChoice;
  hasOwnCakeOrFood: boolean;
  ownFoodChecklist: string[];
  foodCateringCake: string;
  hasVipOrAllergies: boolean;
  vipOrAllergies: string;

  // Шаг 3 · Бар, напитки и кальяны
  alcoholFormat: BriefAlcoholFormat;
  alcoholCareOptions: string[];
  alcoholBottleServing: BriefBottleServing;
  hookahFormat: BriefHookahFormat;
  hookahLimitAndZones: string;
  extraBarOrdersPolicy: BriefExtraBarPolicy;

  // Шаг 4 · Программа, техника и атмосфера
  programElements: string[];
  equipmentSource: BriefEquipmentSource;
  contractorHospitality: boolean;
  setupArrivalTime: string;
  decorAndPhotozone: string;

  // Шаг 5 · Контакт и статус запроса
  readinessStage: BriefReadinessStage;
  contactName: string;
  contactValue: string;
  preferredContactChannel: ContactChannel;
  paymentMethod: BriefPaymentMethod;
  paymentAndRequisites: string;
  additionalWishes: string;
  rulesConfirmed: boolean;
  consent152fz: boolean;
}

export interface EventBriefEstimateDishLine {
  name: string;
  weight?: string;
  price: number;
  quantity: number;
  lineTotal: number;
}

export interface EventBriefEstimateSummary {
  formatLabel: string;
  hours: number;
  guests: number;
  baseRent: number;
  extraHours: number;
  extraRent: number;
  rentCost: number;
  kitchenMode: 'preset' | 'custom';
  kitchenSummary: string;
  kitchenCost: number;
  totalCost: number;
  perGuestCost: number;
  prepay: number;
  customItemsCount: number;
  selectedItems: EventBriefEstimateDishLine[];
  selectedItemsText: string;
  estimateText: string;
}

export interface EventBriefPayload {
  type: 'event_brief';
  funnel_mode: FunnelMode;
  lead_intent: LeadIntent;
  pending_clarification: string[];
  briefId: string;
  eventName: string;
  eventDate: string;
  eventDateFormatted: string;
  eventTimeRange: string;
  setupArrivalTime: string;
  guestsCount: string;
  decisionMaker: string;
  preferredContactChannel: ContactChannel;
  closureFormat: BriefClosureFormat;
  seatingWishes: string;
  foodServingStyle: BriefFoodServingStyle;
  decorAndPhotozone: string;
  welcomeDrink: string;
  programTimeline: string;
  alcoholFormat: BriefAlcoholFormat;
  alcoholDeliveryTiming: string;
  alcoholBottleServing: BriefBottleServing;
  guestAlcoholCocktails: string;
  drinksPreorder: string;
  glasswareFormat: string;
  extraBarOrdersPolicy: BriefExtraBarPolicy;
  foodCateringCake: string;
  hookahFormat: BriefHookahFormat;
  hookahLimitAndZones: string;
  contractors: string;
  contractorHospitality: boolean;
  vipOrAllergies: string;
  equipmentNeeds: string;
  karaokeOrExtra: string;
  playlistDeadline: string;
  paymentMethod: BriefPaymentMethod;
  paymentAndRequisites: string;
  additionalWishes: string;
  rulesConfirmed: boolean;
  consent152fz: boolean;
  answersSummary: string;
  estimate?: EventBriefEstimateSummary;
  aiPlanSummary?: string;
  source: VkAppModule;
  sourceLabel: string;
  moscowTime: string;
  createdAt: string;
}

export interface BriefAiMenuRecommendation {
  dishName: string;
  category: string;
  portions: string;
  estimatedPriceRub: number;
  reason: string;
}

export interface BriefAiTimelineItem {
  time: string;
  title: string;
  details: string;
}

export interface EventBriefAiPlan {
  summary: string;
  menuRecommendations: BriefAiMenuRecommendation[];
  estimatedMenuTotalRub: number;
  timeline: BriefAiTimelineItem[];
  barAndPrepTips: string[];
  managerNotes: string[];
  generatedAt: string;
}

export const INITIAL_EVENT_BRIEF_STATE: EventBriefFormState = {
  eventName: '',
  dateUndecided: false,
  eventDate: '',
  eventTimeRange: '18:00 – 00:00',
  guestsUndecided: false,
  guestsCount: '',
  closureFormat: 'Только 2-й этаж',

  seatingPlan: 'Свободная посадка',
  seatingWishes: '',
  foodServingStyle: 'Общие блюда «в стол»',
  kitchenChoice: 'preset',
  hasOwnCakeOrFood: false,
  ownFoodChecklist: [],
  foodCateringCake: '',
  hasVipOrAllergies: false,
  vipOrAllergies: '',

  alcoholFormat: 'Интересуюсь ценами и условиями',
  alcoholCareOptions: ['prechill'],
  alcoholBottleServing: 'Держать в холоде и доносить по мере расхода',
  hookahFormat: 'Гости заказывают и платят сами',
  hookahLimitAndZones: '',
  extraBarOrdersPolicy: 'Гости оплачивают сами сразу',

  programElements: [],
  equipmentSource: 'Используем технику Волны',
  contractorHospitality: false,
  setupArrivalTime: '',
  decorAndPhotozone: '',

  readinessStage: 'Готовы обсуждать бронь и задаток',
  contactName: '',
  contactValue: '',
  preferredContactChannel: 'Telegram',
  paymentMethod: 'Наличные / перевод',
  paymentAndRequisites: '',
  additionalWishes: '',
  rulesConfirmed: true,
  consent152fz: false,
};
