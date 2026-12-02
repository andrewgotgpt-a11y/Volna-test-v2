import type { MenuItem, MenuSectionMeta } from '../types/menu';
import { BAR_ITEMS, BAR_SUBCATEGORIES } from './bar';
import { DESSERT_ITEMS, FRYER_ITEMS, SAUCE_ITEMS } from './fryerAndDesserts';
import { HOOKAH_ITEMS } from './hookah';
import { KITCHEN_ITEMS, KITCHEN_SUBCATEGORIES } from './kitchen';
import { CORKAGE_ITEMS, SNACK_ITEMS } from './snacksAndPromos';
import { TEA_AND_COFFEE_ITEMS, TEA_COFFEE_SUBCATEGORIES } from './teaAndCoffee';

export const MENU_SECTIONS: readonly MenuSectionMeta[] = [
  {
    id: 'kitchen',
    title: 'Кухня Антона Чистякова',
    shortTitle: 'Кухня',
    icon: '🍽',
    subtitle: 'Основная кухня работает с 18:00',
    notice: 'Фритюр и десерты доступны к заказу весь день',
    subCategories: KITCHEN_SUBCATEGORIES,
  },
  {
    id: 'fryer',
    title: 'Горячий фритюр и соусы',
    shortTitle: 'Фритюр',
    icon: '🍟',
    subtitle: 'Доступен к заказу весь день',
  },
  {
    id: 'desserts',
    title: 'Фирменные десерты',
    shortTitle: 'Десерты',
    icon: '🍰',
    subtitle: 'Сладкая коллекция к чаю и кофе весь день',
  },
  {
    id: 'hookah',
    title: 'Паровые коктейли',
    shortTitle: 'Кальяны',
    icon: '💨',
    subtitle: 'Классика, премиум, фруктовые чаши и авторские миксы',
  },
  {
    id: 'bar',
    title: 'Коктейльная и барная карта',
    shortTitle: 'Бар',
    icon: '🍸',
    subtitle: 'Коктейли, домашние настойки, шоты и пивная карта',
    notice: 'Скидка 10% за барной стойкой для всех гостей у контактного бара',
    subCategories: BAR_SUBCATEGORIES,
  },
  {
    id: 'tea-coffee',
    title: 'Чай, кофе и лимонады',
    shortTitle: 'Чай и кофе',
    icon: '🫖',
    subtitle: 'Чайная коллекция, крафтовый чай, кофе и прохладительные напитки',
    notice: 'Гостевой Wi-Fi: WAVE (без пароля)',
    subCategories: TEA_COFFEE_SUBCATEGORIES,
  },
  {
    id: 'snacks',
    title: 'Снеки и пробковый сбор',
    shortTitle: 'Снеки',
    icon: '🥜',
    subtitle: 'Подаются к напиткам весь день',
  },
  {
    id: 'promos',
    title: 'Постоянные акции',
    shortTitle: 'Акции',
    icon: '🎁',
    subtitle: 'Еженедельные предложения и скидки для гостей',
  },
] as const;

export const ALL_MENU_ITEMS: readonly MenuItem[] = [
  ...KITCHEN_ITEMS,
  ...FRYER_ITEMS,
  ...SAUCE_ITEMS,
  ...DESSERT_ITEMS,
  ...HOOKAH_ITEMS,
  ...BAR_ITEMS,
  ...TEA_AND_COFFEE_ITEMS,
  ...SNACK_ITEMS,
  ...CORKAGE_ITEMS,
];
