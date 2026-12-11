import type { NutritionInfo } from './menu';

export type BanquetCategoryId =
  | 'salads'
  | 'platters'
  | 'snacks'
  | 'hot'
  | 'canapes'
  | 'sandwiches';

export interface BanquetCategoryMeta {
  id: BanquetCategoryId;
  title: string;
  shortTitle: string;
  subtitle: string;
}

export interface BanquetItem {
  id: string;
  categoryId: BanquetCategoryId;
  subGroup?: string;
  name: string;
  weight?: string;
  price: number;
  tag?: string;
  description?: string;
  nutrition?: NutritionInfo;
}

export type BanquetFormatId = 'floor2' | 'full';
export type BanquetKitchenMode = 'preset' | 'custom';
export type BanquetPresetId = 'basic' | 'medium' | 'lux';
export type BanquetTab = 'venue' | 'menu';

export interface BanquetFormatOption {
  id: BanquetFormatId;
  badge: string;
  title: string;
  pricePer6Hours: number;
  capacityShort: string;
  summary: string;
  bullets: readonly string[];
}

export interface BanquetPresetOption {
  id: BanquetPresetId;
  title: string;
  pricePerGuest: number;
  outputPerGuest: string;
  description: string;
}

export interface BanquetState {
  format: BanquetFormatId;
  selectedDate: string | null; // YYYY-MM-DD
  guests: number; // 5..80
  hours: number; // 6..12
  startTime: string;
  occasion: string;
  kitchenMode: BanquetKitchenMode;
  presetId: BanquetPresetId;
  customQuantities: Record<string, number>;
}

export interface BanquetSelectedLine {
  item: BanquetItem;
  quantity: number;
  lineTotal: number;
}

export interface BanquetTotals {
  baseRent: number;
  extraHours: number;
  extraRent: number;
  totalRent: number;
  kitchenCost: number;
  totalCost: number;
  prepay: number;
  perGuestCost: number;
  customItemsCount: number;
  selectedLines: readonly BanquetSelectedLine[];
}

export interface BanquetLeadPayload {
  type: 'banquet';
  source: 'web' | 'vk-menu' | 'vk-banquet';
  sourceLabel: string;
  code: string;
  format: BanquetFormatId;
  formatLabel: string;
  date: string;
  dateIso: string;
  guests: number;
  hours: number;
  startTime: string;
  occasion: string;
  kitchenMode: BanquetKitchenMode;
  kitchenSummary: string;
  baseRent: number;
  extraHours: number;
  extraRent: number;
  rentCost: number;
  kitchenCost: number;
  totalCost: number;
  perGuestCost: number;
  prepay: number;
  customItemsCount: number;
  name: string;
  contact: string;
  wishes: string;
  consent152fz: boolean;
  items: {
    id: string;
    name: string;
    weight?: string;
    price: number;
    quantity: number;
    total: number;
  }[];
  itemsText: string;
  text: string;
}
