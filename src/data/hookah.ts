import type {
  HookahBuilderTariff,
  HookahDailyMix,
  HookahStrength,
  MenuItem,
} from '../types/menu';

export const HOOKAH_ITEMS: readonly MenuItem[] = [
  {
    id: 'hookah-classic',
    sectionId: 'hookah',
    name: 'Паровой коктейль «Классика»',
    price: 800,
    tag: 'Будни до / после 18:00',
    isHit: true,
    description:
      'В выходные и праздничные дни цена весь день: 1000 ₽. Подберём вкус под настроение и желаемую крепость.',
    variants: [
      { label: 'Будни до 18:00', price: 800 },
      { label: 'После 18:00 / выходные', price: 1000 },
    ],
  },
  {
    id: 'hookah-premium',
    sectionId: 'hookah',
    name: 'Паровой коктейль «Премиум»',
    price: 1000,
    tag: 'Будни до / после 18:00',
    isHit: true,
    description:
      'В выходные и праздничные дни цена весь день: 1200 ₽. Премиальные линейки табаков и авторские миксы мастеров.',
    variants: [
      { label: 'Будни до 18:00', price: 1000 },
      { label: 'После 18:00 / выходные', price: 1200 },
    ],
  },
  {
    id: 'hookah-refill',
    sectionId: 'hookah',
    name: 'Перезабивка чаши',
    price: 600,
    tag: 'Классический табак',
    description: 'Перезабивка выполняется на классическом табаке.',
  },
  {
    id: 'hookah-grapefruit',
    sectionId: 'hookah',
    name: 'Авторская фруктовая чаша на грейпфруте',
    price: 1200,
    tag: 'Фруктовая чаша',
    description:
      'Натуральный цитрусовый аромат, мягкий пар и долгое курение (будни до / после 18:00).',
    variants: [
      { label: 'Будни до 18:00', price: 1200 },
      { label: 'После 18:00 / выходные', price: 1400 },
    ],
  },
  {
    id: 'hookah-pineapple',
    sectionId: 'hookah',
    name: 'Авторская фруктовая чаша на ананасе',
    price: 1500,
    tag: 'Фруктовая чаша',
    description:
      'Премиальная подача, тропическая сладость и жаростойкость (будни до / после 18:00).',
    variants: [
      { label: 'Будни до 18:00', price: 1500 },
      { label: 'После 18:00 / выходные', price: 1700 },
    ],
  },
] as const;

export const HOOKAH_WEEKEND_NOTE =
  'В выходные и праздничные дни цена весь день: 1000 ₽ / 1200 ₽ • Перезабивка выполняется на классическом табаке — 600 ₽';

/**
 * Ежедневная ротация «Микса дня» (14 авторских сборок).
 * Чтобы обновить сборки мастеров «Волна Лаундж», достаточно отредактировать этот массив.
 */
export const HOOKAH_DAILY_MIXES: readonly HookahDailyMix[] = [
  {
    id: 'mix-01',
    name: 'Северная волна',
    flavors: 'Северная клюква • Грейпфрут • Лёгкая хвоя',
    strength: 'Средняя',
    profile: 'Кисло-свежий',
    masterNote: 'Сбалансированный хвойно-ягодный микс с чистым послевкусием',
  },
  {
    id: 'mix-02',
    name: 'Тропический бриз',
    flavors: 'Спелый манго • Маракуйя • Прохладная мята',
    strength: 'Лёгкая',
    profile: 'Тропический',
    masterNote: 'Сочный сладкий старт и мягкая освежающая нота на выдохе',
  },
  {
    id: 'mix-03',
    name: 'Ягодный шторм',
    flavors: 'Чёрная смородина • Ежевика • Лимонная цедра',
    strength: 'Средняя',
    profile: 'Ягодный',
    masterNote: 'Насыщенный ягодный букет без приторности',
  },
  {
    id: 'mix-04',
    name: 'Цитрусовый горизонт',
    flavors: 'Красный апельсин • Лайм • Бергамот',
    strength: 'Средняя',
    profile: 'Цитрусовый',
    masterNote: 'Бодрящий чайно-цитрусовый микс для вечернего старта',
  },
  {
    id: 'mix-05',
    name: 'Карамельный штиль',
    flavors: 'Сливочная ваниль • Солёная карамель • Груша',
    strength: 'Лёгкая',
    profile: 'Десертный',
    masterNote: 'Мягкая кондитерская сборка к чаю и кофе',
  },
  {
    id: 'mix-06',
    name: 'Тёмный риф',
    flavors: 'Вишнёвая косточка • Тёмный ром • Щепотка корицы',
    strength: 'Крепкая',
    profile: 'Пряно-ягодный',
    masterNote: 'Глубокий насыщенный вкус для ценителей крепких сборок',
  },
  {
    id: 'mix-07',
    name: 'Изумрудный сад',
    flavors: 'Зелёное яблоко • Киви • Свежий базилик',
    strength: 'Лёгкая',
    profile: 'Свежий',
    masterNote: 'Хрустящая кислинка зелёных фруктов с травянистым оттенком',
  },
  {
    id: 'mix-08',
    name: 'Личи и роза',
    flavors: 'Сладкий личи • Малина • Лёгкий лепесток розы',
    strength: 'Лёгкая',
    profile: 'Фруктово-цветочный',
    masterNote: 'Деликатный ароматный микс с долгим мягким паром',
  },
  {
    id: 'mix-09',
    name: 'Ананасовый закат',
    flavors: 'Спелый ананас • Кокос • Капля лайма',
    strength: 'Средняя',
    profile: 'Тропический',
    masterNote: 'Классическое тропическое сочетание с цитрусовым акцентом',
  },
  {
    id: 'mix-10',
    name: 'Таёжный вечер',
    flavors: 'Лесная малина • Эвкалипт • Можжевельник',
    strength: 'Крепкая',
    profile: 'Хвойно-свежий',
    masterNote: 'Яркий хвойный профиль, хорошо держит жар всю сессию',
  },
  {
    id: 'mix-11',
    name: 'Гранатовый прилив',
    flavors: 'Спелый гранат • Клубника • Мятный лист',
    strength: 'Средняя',
    profile: 'Кисло-сладкий',
    masterNote: 'Терпкость граната, смягчённая спелой ягодой',
  },
  {
    id: 'mix-12',
    name: 'Персиковый лаундж',
    flavors: 'Белый персик • Абрикос • Жасминовый чай',
    strength: 'Лёгкая',
    profile: 'Фруктово-чайный',
    masterNote: 'Спокойный бархатистый вкус для долгого общения',
  },
  {
    id: 'mix-13',
    name: 'Пряный цитрус',
    flavors: 'Грейпфрут • Имбирь • Лемонграсс',
    strength: 'Крепкая',
    profile: 'Пряно-цитрусовый',
    masterNote: 'Характерная горчинка грейпфрута и согревающий имбирь',
  },
  {
    id: 'mix-14',
    name: 'Черничный крафт',
    flavors: 'Черничный маффин • Свежая черника • Лёд',
    strength: 'Средняя',
    profile: 'Десертно-ягодный',
    masterNote: 'Нежная выпечка в балансе с прохладной ягодой',
  },
] as const;

export const HOOKAH_STRENGTHS: readonly HookahStrength[] = [
  'Лёгкая',
  'Средняя',
  'Крепкая',
] as const;

export const HOOKAH_FLAVOR_PROFILES: readonly string[] = [
  'Ягодный',
  'Цитрус',
  'Тропики',
  'Свежий / Мята',
  'Десертный',
  'Пряный / Хвоя',
] as const;

export const HOOKAH_BUILDER_TARIFFS: readonly HookahBuilderTariff[] = [
  {
    id: 'classic-day',
    label: 'Классика (будни до 18:00)',
    shortLabel: 'Классика до 18:00',
    price: 800,
  },
  {
    id: 'classic-evening',
    label: 'Классика (после 18:00 / вых.)',
    shortLabel: 'Классика',
    price: 1000,
  },
  {
    id: 'premium-day',
    label: 'Премиум (будни до 18:00)',
    shortLabel: 'Премиум до 18:00',
    price: 1000,
  },
  {
    id: 'premium-evening',
    label: 'Премиум (после 18:00 / вых.)',
    shortLabel: 'Премиум',
    price: 1200,
  },
  {
    id: 'grapefruit-day',
    label: 'На грейпфруте (будни до 18:00)',
    shortLabel: 'Грейпфрут до 18:00',
    price: 1200,
  },
  {
    id: 'grapefruit-evening',
    label: 'На грейпфруте (после 18:00 / вых.)',
    shortLabel: 'Грейпфрут',
    price: 1400,
  },
  {
    id: 'pineapple-day',
    label: 'На ананасе (будни до 18:00)',
    shortLabel: 'Ананас до 18:00',
    price: 1500,
  },
  {
    id: 'pineapple-evening',
    label: 'На ананасе (после 18:00 / вых.)',
    shortLabel: 'Ананас',
    price: 1700,
  },
] as const;

/**
 * Возвращает индекс «Микса дня» по календарной дате в часовом поясе Москвы.
 */
export function getDailyMixIndex(date: Date = new Date()): number {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const parts = formatter.format(date).split('-');
  const year = Number(parts[0]) || 2026;
  const month = Number(parts[1]) || 1;
  const day = Number(parts[2]) || 1;
  const daySeed = year * 372 + month * 31 + day;
  return daySeed % HOOKAH_DAILY_MIXES.length;
}
