export type AppMode = 'hall' | 'banquet';

export type VkAppModule = 'web' | 'vk-menu' | 'vk-banquet';

export type ActiveSheet =
  | 'booking'
  | 'review'
  | 'services'
  | 'sections'
  | 'order'
  | null;

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  weight?: string;
  mode: AppMode;
}

export interface VenueScheduleStatus {
  isOpen: boolean;
  isKitchenOpen: boolean;
  kitchenOpensAtLabel: string;
  statusLabel: string;
  todayHoursLabel: string;
  moscowTime: string;
  isWeekendShift: boolean;
  isDaytimeHookahTariff: boolean;
}

export type ServiceModalType =
  | 'nutrition'
  | 'events'
  | 'pwa'
  | 'game'
  | 'quick_estimate'
  | 'brief'
  | null;

export type LegalModalType = 'privacy' | 'consent' | 'cookies' | null;

export type CookieConsentChoice = 'essential' | 'all';

export type ReviewCriterion =
  | 'Кухня'
  | 'Кальян'
  | 'Бар'
  | 'Обслуживание'
  | 'Атмосфера'
  | 'Чистота';

export interface ReviewPayload {
  type: 'review';
  reviewId: string;
  rating: number;
  ratingLabel: string;
  criteria: ReviewCriterion[];
  comment: string;
  contact: string;
  consent152fz: boolean;
  source: VkAppModule;
  sourceLabel: string;
  moscowTime: string;
  createdAt: string;
}
