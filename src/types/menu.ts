export interface PriceVariant {
  label: string;
  price: number;
}

export interface NutritionInfo {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
}

export type MenuSectionId =
  | 'kitchen'
  | 'fryer'
  | 'desserts'
  | 'hookah'
  | 'bar'
  | 'beer'
  | 'tea-coffee'
  | 'snacks'
  | 'promos';

export type MenuFilterId = 'all' | 'hits' | 'new' | 'under400';

export interface MenuSubCategory {
  id: string;
  label: string;
}

export interface MenuSectionMeta {
  id: MenuSectionId;
  title: string;
  shortTitle: string;
  icon: string;
  subtitle: string;
  notice?: string;
  subCategories?: readonly MenuSubCategory[];
}

export interface MenuItem {
  id: string;
  sectionId: MenuSectionId;
  subCategoryId?: string;
  subCategoryLabel?: string;
  name: string;
  description?: string;
  weight?: string;
  price: number;
  variants?: readonly PriceVariant[];
  image?: string;
  tag?: string;
  isHit?: boolean;
  isNew?: boolean;
  nutrition?: NutritionInfo;
}

export type HookahStrength = 'Лёгкая' | 'Средняя' | 'Крепкая';

export interface HookahDailyMix {
  id: string;
  name: string;
  flavors: string;
  strength: HookahStrength;
  profile: string;
  masterNote?: string;
}

export interface HookahBuilderTariff {
  id: string;
  label: string;
  shortLabel: string;
  price: number;
}

export interface PromoItem {
  id: string;
  badge: string;
  title: string;
  description: string;
}

export interface CartItem {
  key: string;
  itemId: string;
  name: string;
  variantLabel?: string;
  price: number;
  quantity: number;
  weight?: string;
  sectionId: MenuSectionId;
  note?: string;
}
