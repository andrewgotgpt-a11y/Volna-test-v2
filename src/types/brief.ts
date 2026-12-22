import type { VkAppModule } from './app';

export type BriefClosureFormat =
  | 'Полное закрытие (1 и 2 этаж)'
  | 'Только 2-й этаж'
  | 'Только 1-й этаж'
  | 'Бронь части столов';

export type BriefWelcomeDrink =
  | 'Да, игристое и бокалы на входе'
  | 'Нет, гости сразу проходят за столы';

export type BriefAlcoholFormat =
  | 'Свой алкоголь с пробковым сбором'
  | 'Алкоголь по меню бара'
  | 'Смешанный формат';

export type BriefAlcoholDelivery =
  | 'Заранее (накануне или утром в день банкета)'
  | 'Привезём вместе с гостями'
  | 'Не актуально';

export type BriefGuestCocktails =
  | 'Да, нужен доп. запас льда и бармен на коктейли'
  | 'Нет, только розлив';

export type BriefGlassware =
  | 'Весь вечер в стекле'
  | 'Старт в стекле (фужеры/бокалы), переход на пластик ближе к ночи'
  | 'Только пластик';

export type BriefHookahFormat =
  | 'Входят в общий бюджет (указать лимит ниже)'
  | 'Гости заказывают и оплачивают сами'
  | 'Кальяны не нужны';

export type BriefKaraokeOption =
  | 'Нет'
  | 'Да, нужно согласовать тех. возможность заранее';

export const BRIEF_CLOSURE_OPTIONS: readonly BriefClosureFormat[] = [
  'Полное закрытие (1 и 2 этаж)',
  'Только 2-й этаж',
  'Только 1-й этаж',
  'Бронь части столов',
];

export const BRIEF_WELCOME_OPTIONS: readonly BriefWelcomeDrink[] = [
  'Да, игристое и бокалы на входе',
  'Нет, гости сразу проходят за столы',
];

export const BRIEF_ALCOHOL_OPTIONS: readonly BriefAlcoholFormat[] = [
  'Свой алкоголь с пробковым сбором',
  'Алкоголь по меню бара',
  'Смешанный формат',
];

export const BRIEF_ALCOHOL_DELIVERY_OPTIONS: readonly BriefAlcoholDelivery[] = [
  'Заранее (накануне или утром в день банкета)',
  'Привезём вместе с гостями',
  'Не актуально',
];

export const BRIEF_COCKTAILS_OPTIONS: readonly BriefGuestCocktails[] = [
  'Да, нужен доп. запас льда и бармен на коктейли',
  'Нет, только розлив',
];

export const BRIEF_GLASSWARE_OPTIONS: readonly BriefGlassware[] = [
  'Весь вечер в стекле',
  'Старт в стекле (фужеры/бокалы), переход на пластик ближе к ночи',
  'Только пластик',
];

export const BRIEF_HOOKAH_OPTIONS: readonly BriefHookahFormat[] = [
  'Входят в общий бюджет (указать лимит ниже)',
  'Гости заказывают и оплачивают сами',
  'Кальяны не нужны',
];

export const BRIEF_EQUIPMENT_OPTIONS = [
  'Нужен проектор',
  'Нужны микрофоны',
  'Нужна наша музыка (пришлём плейлист)',
  'Привезём своё оборудование',
  'Нужна проверка видео-материалов',
] as const;

export const BRIEF_KARAOKE_OPTIONS: readonly BriefKaraokeOption[] = [
  'Нет',
  'Да, нужно согласовать тех. возможность заранее',
];

export interface EventBriefFormState {
  // Блок 1. Базовая информация и контакты (вопросы 1–6)
  eventName: string; // 1*
  eventDate: string; // 2* (YYYY-MM-DD)
  eventTimeRange: string; // 3*
  setupArrivalTime: string; // 4
  guestsCount: string; // 5*
  decisionMaker: string; // 6*

  // Блок 2. Зонирование и рассадка (вопросы 7–9)
  closureFormat: BriefClosureFormat; // 7
  seatingWishes: string; // 8
  decorAndPhotozone: string; // 9

  // Блок 3. Тайминг (вопросы 10–11)
  welcomeDrink: BriefWelcomeDrink; // 10
  programTimeline: string; // 11

  // Блок 4. Бар, алкоголь, посуда и еда (вопросы 12–17)
  alcoholFormat: BriefAlcoholFormat; // 12
  alcoholDeliveryTiming: BriefAlcoholDelivery; // 13
  guestAlcoholCocktails: BriefGuestCocktails; // 14
  drinksPreorder: string; // 15
  glasswareFormat: BriefGlassware; // 16
  foodCateringCake: string; // 17

  // Блок 5. Кальяны (вопросы 18–19)
  hookahFormat: BriefHookahFormat; // 18
  hookahLimitAndZones: string; // 19

  // Блок 6. Техника, программа и подрядчики (вопросы 20–23)
  contractors: string; // 20
  equipmentNeeds: string[]; // 21
  karaokeOrExtra: BriefKaraokeOption; // 22
  playlistDeadline: string; // 23

  // Блок 7. Финансы и согласование (вопросы 24–25)
  paymentAndRequisites: string; // 24
  rulesConfirmed: boolean; // 25*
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
  briefId: string;
  eventName: string;
  eventDate: string;
  eventDateFormatted: string;
  eventTimeRange: string;
  setupArrivalTime: string;
  guestsCount: string;
  decisionMaker: string;
  closureFormat: BriefClosureFormat;
  seatingWishes: string;
  decorAndPhotozone: string;
  welcomeDrink: BriefWelcomeDrink;
  programTimeline: string;
  alcoholFormat: BriefAlcoholFormat;
  alcoholDeliveryTiming: BriefAlcoholDelivery;
  guestAlcoholCocktails: BriefGuestCocktails;
  drinksPreorder: string;
  glasswareFormat: BriefGlassware;
  foodCateringCake: string;
  hookahFormat: BriefHookahFormat;
  hookahLimitAndZones: string;
  contractors: string;
  equipmentNeeds: string;
  karaokeOrExtra: BriefKaraokeOption;
  playlistDeadline: string;
  paymentAndRequisites: string;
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
  eventDate: '',
  eventTimeRange: '18:00 – 00:00',
  setupArrivalTime: '',
  guestsCount: '',
  decisionMaker: '',

  closureFormat: 'Полное закрытие (1 и 2 этаж)',
  seatingWishes: '',
  decorAndPhotozone: '',

  welcomeDrink: 'Нет, гости сразу проходят за столы',
  programTimeline: '',

  alcoholFormat: 'Свой алкоголь с пробковым сбором',
  alcoholDeliveryTiming: 'Заранее (накануне или утром в день банкета)',
  guestAlcoholCocktails: 'Нет, только розлив',
  drinksPreorder: '',
  glasswareFormat:
    'Старт в стекле (фужеры/бокалы), переход на пластик ближе к ночи',
  foodCateringCake: '',

  hookahFormat: 'Гости заказывают и оплачивают сами',
  hookahLimitAndZones: '',

  contractors: '',
  equipmentNeeds: [],
  karaokeOrExtra: 'Нет',
  playlistDeadline: '',

  paymentAndRequisites: '',
  rulesConfirmed: false,
  consent152fz: false,
};
