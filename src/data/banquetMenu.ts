import type {
  BanquetCategoryMeta,
  BanquetFormatOption,
  BanquetItem,
  BanquetPresetOption,
} from '../types/banquet';

export const BANQUET_BASE_HOURS = 6;
export const BANQUET_EXTENSION_PRICE_PER_HOUR = 5000;
export const BANQUET_MIN_GUESTS = 5;
export const BANQUET_MAX_GUESTS = 60;
export const BANQUET_MIN_HOURS = 6;
export const BANQUET_MAX_HOURS = 12;

export const BANQUET_FORMATS: readonly BanquetFormatOption[] = [
  {
    id: 'floor2',
    badge: 'Формат 1 • Камерный праздник',
    title: 'Второй этаж',
    pricePer6Hours: 20000,
    capacityShort: 'до 35 чел.',
    summary:
      'Тихая приватная локация в центре города со своей парковкой для компании до 35 гостей.',
    bullets: [
      'Комфортная посадка и фуршет: до 35 гостей в основном банкетном зале-лаунже 2-го этажа',
      'Оснащение и комфорт: тихое место в центре со своей парковкой, мощная вентиляция, качественный звук и проектор для фото и видео',
      'Изоляция VIP-комнат: классическая VIP и VIP с караоке отделены от общего зала и остаются доступными для других гостей — потоки аудиторий не пересекаются',
      'Без минимального чека по кухне и без ограничений по шуму — только ваша компания в основном зале',
    ],
  },
  {
    id: 'full',
    badge: 'Формат 2 • Всё здание под ключ',
    title: 'Всё заведение целиком',
    pricePer6Hours: 30000,
    capacityShort: 'до 50 чел. (50+ фуршет)',
    summary:
      'Абсолютная приватность: оба этажа и обе VIP-комнаты полностью в распоряжении ваших гостей.',
    bullets: [
      'Комфортная вместимость: до 50 гостей в банкетном формате (50+ в формате фуршета на двух этажах)',
      'Полный доступ к VIP-зонам: в вашем распоряжении оба этажа, классическая VIP-комната, VIP с караоке, игровые приставки и PS5',
      'Зонирование без границ: банкет на 2-м этаже, танцпол, бар и велком-зона на 1-м этаже, собственная парковка (летняя веранда открыта только летом и ранней осенью)',
      'Полное закрытие: в здании находитесь только вы, ваши гости и команда заведения',
    ],
  },
] as const;

export const BANQUET_INCLUDED_IN_RENT: readonly string[] = [
  'Комфорт и оснащение: тихая локация в центре со своей парковкой, мощная вентиляция, качественный звук и проектор для фото/видео',
  'VIP-комнаты: при аренде только 2-го этажа классическая VIP и VIP с караоке изолированы и открыты для других гостей (без пересечения потоков); при закрытии всего здания обе VIP и приставки полностью ваши',
  'Сервис и персонал: работа команды до 4 сотрудников на смене — без дополнительного сервисного сбора',
  'Ваш праздничный торт: можно принести свой торт без доплат за вынос (тарелки, приборы и нож включены)',
  'Декор и фотозона: подготовка зала и помощь в размещении вашей фотозоны',
  'Летняя веранда: работает только в тёплый сезон (летом и ранней осенью); в зимний и весенний периоды закрыта',
] as const;

export const BANQUET_ALCOHOL_AND_OPTIONS: readonly string[] = [
  'Без минимального чека по кухне: вы заказываете только те блюда из меню, которые нужны вашим гостям',
  'Безалкогольные напитки и пиво: пробковый сбор на Б/А продукцию и пиво не действует (доступны по барной карте заведения)',
  'Свой алкоголь (пробковый сбор за 1 бутылку): вино и напитки до 20% — 400 ₽; крепкий алкоголь от 20% — 500 ₽',
  'Дополнительно по запросу: кальянный безлимит на время банкета, подбор проверенных DJ и ведущего',
] as const;

export const BANQUET_BOOKING_TERMS =
  'Для фиксации даты вносится предоплата 50% от стоимости аренды площадки. Оставшаяся часть аренды и полная смета по меню оплачиваются перед мероприятием. Работаем с физическими и юридическими лицами: выставляем счёт и заключаем договор.';

export const BANQUET_PRESETS: readonly BanquetPresetOption[] = [
  {
    id: 'basic',
    title: 'Базовый • Фуршет',
    pricePerGuest: 1850,
    outputPerGuest: '~ 550–600 г / гость',
    description:
      '2 вида брускетт или канапе, сытный мини-круассан или мини-сэндвич, порционный салат и горячая закуска.',
  },
  {
    id: 'medium',
    title: 'Средний • Банкет',
    pricePerGuest: 2850,
    outputPerGuest: '~ 950–1 050 г / гость',
    description:
      'Холодные ассорти-плато в стол (мясное, сырное, овощное, фрукты), порционный салат, основное горячее блюдо с гарниром.',
  },
  {
    id: 'lux',
    title: 'Максимальный • Люкс',
    pricePerGuest: 3950,
    outputPerGuest: '~ 1 200–1 300 г / гость',
    description:
      'Богатые плато (рыбное с копчёным тунцом, мясное, сырное, фрукты), горячие закуски, салат с ростбифом/форелью, медальоны или стейк сёмги.',
  },
] as const;

export const BANQUET_OCCASIONS: readonly string[] = [
  'День рождения',
  'Юбилей',
  'Корпоратив',
  'Свадебное торжество',
  'Мальчишник / девичник',
  'Встреча друзей / выпускников',
  'Закрытая вечеринка',
  'Другой повод',
] as const;

export const BANQUET_START_TIMES: readonly string[] = [
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
  '21:00',
] as const;

export const BANQUET_CATEGORIES: readonly BanquetCategoryMeta[] = [
  {
    id: 'salads',
    title: 'Авторские и классические салаты',
    shortTitle: 'Салаты',
    subtitle: 'Индивидуальная подача • 200 г',
  },
  {
    id: 'platters',
    title: 'Холодные закуски и ассорти в стол',
    shortTitle: 'Ассорти-плато',
    subtitle: 'Банкетные плато на компанию',
  },
  {
    id: 'snacks',
    title: 'Закуски к столу и мини-шашлычки',
    shortTitle: 'Закуски и шашлычки',
    subtitle: 'Хрустящие, рулетные закуски и шпажки',
  },
  {
    id: 'hot',
    title: 'Основные горячие блюда и гарниры',
    shortTitle: 'Горячее и гарниры',
    subtitle: 'Индивидуальная банкетная подача и гарниры 150 г',
  },
  {
    id: 'canapes',
    title: 'Канапе, тарталетки и мини-круассаны',
    shortTitle: 'Канапе и тарталетки',
    subtitle: 'Фуршетное меню • Finger Food • 1 шт.',
  },
  {
    id: 'sandwiches',
    title: 'Мини-сэндвичи и брускетты',
    shortTitle: 'Сэндвичи и брускетты',
    subtitle: 'Тосты (по 2 шт. в порции) и 10 авторских брускетт',
  },
] as const;

/**
 * Все 75 позиций банкетного и фуршетного меню Антона Чистякова строго 1-в-1 из PDF
 * с расчётным КБЖУ на стандартную порцию.
 */
export const BANQUET_ITEMS: readonly BanquetItem[] = [
  // =========================================================================
  // 1. САЛАТЫ (9 шт.)
  // =========================================================================
  {
    id: 'bq-salad-caesar-chicken',
    categoryId: 'salads',
    name: 'Цезарь с цыплёнком',
    weight: '200 г',
    price: 630,
    tag: 'Классика',
    description:
      'Нежное куриное филе, хрустящий салат айсберг, пармезан, томаты черри, перепелиные яйца, соус «Цезарь» и печёные гренки.',
    nutrition: { kcal: 365, protein: 22, fat: 22, carbs: 19 },
  },
  {
    id: 'bq-salad-caesar-shrimp',
    categoryId: 'salads',
    name: 'Цезарь с королевскими креветками',
    weight: '200 г',
    price: 750,
    tag: 'Морской',
    description:
      'Обжаренные королевские креветки, салат айсберг, пармезан, томаты черри, перепелиное яйцо, соус «Цезарь» и печёные гренки.',
    nutrition: { kcal: 340, protein: 20, fat: 20, carbs: 19 },
  },
  {
    id: 'bq-salad-caesar-trout',
    categoryId: 'salads',
    name: 'Цезарь с карельской форелью с/с',
    weight: '200 г',
    price: 750,
    tag: 'Деликатесный',
    description:
      'Ломтики слабосолёной карельской форели, салат айсберг, пармезан, черри, перепелиные яйца, фирменный соус и хрустящие гренки.',
    nutrition: { kcal: 385, protein: 21, fat: 25, carbs: 19 },
  },
  {
    id: 'bq-salad-roastbeef',
    categoryId: 'salads',
    name: 'Салат с ростбифом',
    weight: '200 г',
    price: 760,
    tag: 'От шефа',
    description:
      'Сочный ростбиф, айсберг, черри, болгарский перец, запечённые картофельные дольки, корнишоны и медово-горчичная заправка.',
    nutrition: { kcal: 335, protein: 19, fat: 19, carbs: 22 },
  },
  {
    id: 'bq-salad-greek-royal',
    categoryId: 'salads',
    name: 'Греческий по-королевски',
    weight: '200 г',
    price: 610,
    tag: 'Свежий • Песто',
    description:
      'Сыр фета, вяленые томаты, айсберг, болгарский перец, свежие огурцы, оливки, маринованный лук, оливковое масло и соус песто.',
    nutrition: { kcal: 275, protein: 7, fat: 22, carbs: 12 },
  },
  {
    id: 'bq-salad-country',
    categoryId: 'salads',
    name: 'Салат по-деревенски',
    weight: '200 г',
    price: 580,
    tag: 'Сытный',
    description:
      'Баварские колбаски, копчёная буженина, румяные картофельные дольки, маринованные огурчики, айсберг, черри, зелень и фирменная заправка.',
    nutrition: { kcal: 420, protein: 16, fat: 29, carbs: 23 },
  },
  {
    id: 'bq-salad-mimosa-trout',
    categoryId: 'salads',
    name: 'Мимоза с форелью слабой соли',
    weight: '200 г',
    price: 570,
    tag: 'Нежный',
    description:
      'Слоёный салат с форелью слабого посола, отварным картофелем, морковью, куриным и перепелиным яйцом, зеленью и майонезом.',
    nutrition: { kcal: 390, protein: 15, fat: 27, carbs: 21 },
  },
  {
    id: 'bq-salad-herring-fur-coat',
    categoryId: 'salads',
    name: 'Сельдь под шубой',
    weight: '200 г',
    price: 510,
    tag: 'Традиция',
    description:
      'Классическое исполнение с филе сельди слабого посола, отварным картофелем, морковью, яйцами, сладкой свёклой, майонезом и зеленью.',
    nutrition: { kcal: 360, protein: 11, fat: 24, carbs: 25 },
  },
  {
    id: 'bq-salad-olivier',
    categoryId: 'salads',
    name: 'Оливье классический / с бужениной',
    weight: '200 г',
    price: 490,
    tag: 'На выбор',
    description:
      'На ваш выбор: с любимой докторской колбасой или с копчёной бужениной, картофелем, морковью, яйцом, зеленью и огурчиком.',
    nutrition: { kcal: 380, protein: 12, fat: 26, carbs: 24 },
  },

  // =========================================================================
  // 2. АССОРТИ-ПЛАТО В СТОЛ (6 шт.)
  // =========================================================================
  {
    id: 'bq-platter-meat',
    categoryId: 'platters',
    name: 'Мясное ассорти',
    weight: '350 г',
    price: 1290,
    description:
      'Домашняя буженина, ростбиф, сырокопчёные деликатесы, горчица и маринованные корнишоны.',
    nutrition: { kcal: 940, protein: 76, fat: 68, carbs: 6 },
  },
  {
    id: 'bq-platter-fish',
    categoryId: 'platters',
    name: 'Рыбное ассорти',
    weight: '350 г',
    price: 1490,
    description:
      'Лосось и карельская форель слабого посола, копчёный тунец, лимон, маслины и свежая зелень.',
    nutrition: { kcal: 645, protein: 68, fat: 40, carbs: 4 },
  },
  {
    id: 'bq-platter-cheese',
    categoryId: 'platters',
    name: 'Сырное ассорти',
    weight: '300 г',
    price: 1150,
    description:
      'Благородный Дор Блю, выдержанный пармезан, маасдам и мягкие сыры с мёдом, виноградом и орехами.',
    nutrition: { kcal: 1020, protein: 58, fat: 74, carbs: 32 },
  },
  {
    id: 'bq-platter-veggie',
    categoryId: 'platters',
    name: 'Овощное ассорти',
    weight: '400 г',
    price: 650,
    description:
      'Свежие спелые томаты, хрустящие огурцы, сладкий болгарский перец, редис и ароматная зелень.',
    nutrition: { kcal: 95, protein: 4, fat: 1, carbs: 18 },
  },
  {
    id: 'bq-platter-pickles',
    categoryId: 'platters',
    name: 'Ассортимент солений',
    weight: '400 г',
    price: 690,
    description:
      'Хрустящие бочковые огурчики, маринованные томаты черри, квашеная капуста и маринованный красный лук.',
    nutrition: { kcal: 110, protein: 4, fat: 1, carbs: 22 },
  },
  {
    id: 'bq-platter-fruit',
    categoryId: 'platters',
    name: 'Фруктовая тарелка',
    weight: '600 г',
    price: 990,
    description:
      'С сезонными фруктами и ягодами лучшего качества. Вы можете выбрать всё самое любимое.',
    nutrition: { kcal: 330, protein: 4, fat: 2, carbs: 78 },
  },

  // =========================================================================
  // 3. ЗАКУСКИ И МИНИ-ШАШЛЫЧКИ (9 шт.)
  // =========================================================================
  {
    id: 'bq-snack-ham-rolls',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Рулетики из ветчины',
    weight: '200 г',
    price: 420,
    description:
      'Нежная ветчина с пикантной сырно-чесночной начинкой и зеленью',
    nutrition: { kcal: 540, protein: 28, fat: 44, carbs: 8 },
  },
  {
    id: 'bq-snack-eggplant-rolls',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Рулетики из баклажанов',
    weight: '200 г',
    price: 460,
    description:
      'Обжаренные слайсы баклажана с творожным сыром, грецким орехом и чесноком',
    nutrition: { kcal: 430, protein: 11, fat: 36, carbs: 16 },
  },
  {
    id: 'bq-snack-fried-cheese',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Жареный сыр',
    weight: '200 г',
    price: 450,
    description:
      'Хрустящие сырные палочки в золотистой панировке с тягучей серединкой',
    nutrition: { kcal: 640, protein: 29, fat: 44, carbs: 32 },
  },
  {
    id: 'bq-snack-chicken-wings',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Куриные крылья',
    weight: '300 г',
    price: 600,
    description: 'Запечённые до румяной корочки сочные куриные крылышки',
    nutrition: { kcal: 690, protein: 54, fat: 48, carbs: 10 },
  },
  {
    id: 'bq-snack-breaded-shrimp',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Креветки в панировке',
    weight: '200 г',
    price: 650,
    description: 'Тигровые креветки в воздушной хрустящей панировке',
    nutrition: { kcal: 460, protein: 26, fat: 24, carbs: 34 },
  },
  {
    id: 'bq-snack-fish-batter',
    categoryId: 'snacks',
    subGroup: 'Закуски к столу',
    name: 'Рыба в кляре',
    weight: '200 г',
    price: 490,
    description: 'Нежное филе белой рыбы в тонком золотистом кляре',
    nutrition: { kcal: 470, protein: 28, fat: 26, carbs: 30 },
  },
  {
    id: 'bq-skewer-chicken',
    categoryId: 'snacks',
    subGroup: 'Мини-шашлычки на шпажках',
    name: 'Мини-шашлычки с курицей',
    weight: '150 г',
    price: 450,
    nutrition: { kcal: 270, protein: 34, fat: 13, carbs: 4 },
  },
  {
    id: 'bq-skewer-shrimp',
    categoryId: 'snacks',
    subGroup: 'Мини-шашлычки на шпажках',
    name: 'Мини-шашлычки с креветками',
    weight: '120 г',
    price: 690,
    nutrition: { kcal: 175, protein: 24, fat: 8, carbs: 2 },
  },
  {
    id: 'bq-skewer-salmon',
    categoryId: 'snacks',
    subGroup: 'Мини-шашлычки на шпажках',
    name: 'Мини-шашлычки с лососем',
    weight: '120 г',
    price: 750,
    nutrition: { kcal: 255, protein: 24, fat: 17, carbs: 2 },
  },

  // =========================================================================
  // 4. ГОРЯЧЕЕ И ГАРНИРЫ (20 шт.)
  // =========================================================================
  // Мясные блюда (7)
  {
    id: 'bq-hot-beef-medallions',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Медальоны из говядины с соусом Деми-гласс',
    weight: '150/60 г',
    price: 1190,
    description:
      'Нежная говяжья вырезка идеальной прожарки под насыщенным соусом Деми-гласс',
    nutrition: { kcal: 410, protein: 39, fat: 25, carbs: 7 },
  },
  {
    id: 'bq-hot-pork-ribs-bbq',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Свиные рёбрышки BBQ',
    weight: '300/150/95 г',
    price: 1290,
    description:
      'Томлёные рёбра в глазури барбекю с картофельными дольками и сочным салатом коул-слоу',
    nutrition: { kcal: 1180, protein: 58, fat: 78, carbs: 62 },
  },
  {
    id: 'bq-hot-pork-ribs-honey-mustard',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Свиные рёбрышки медово-горчичные',
    weight: '300/150/95 г',
    price: 1350,
    description:
      'Рёбрышки в пряном медово-горчичном соусе с печёным картофелем и салатом коул-слоу',
    nutrition: { kcal: 1210, protein: 58, fat: 79, carbs: 66 },
  },
  {
    id: 'bq-hot-pork-steak-pepper',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Свиной стейк с перечным соусом',
    weight: '150/150/50 г',
    price: 850,
    description:
      'Сочный свиной стейк на гриле с румяными картофельными дольками и перечным соусом',
    nutrition: { kcal: 720, protein: 37, fat: 44, carbs: 42 },
  },
  {
    id: 'bq-hot-pork-medallion-mushroom',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Медальон из свинины с грибным соусом',
    weight: '140/90 г',
    price: 630,
    description: 'Сочная свиная вырезка под нежным сливочно-грибным соусом',
    nutrition: { kcal: 465, protein: 34, fat: 33, carbs: 8 },
  },
  {
    id: 'bq-hot-buzhenina-grill',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Буженина гриль',
    weight: '170 г',
    price: 640,
    description:
      'Ароматная пряная буженина собственного приготовления, обжаренная на гриле',
    nutrition: { kcal: 450, protein: 36, fat: 33, carbs: 2 },
  },
  {
    id: 'bq-hot-french-meat',
    categoryId: 'hot',
    subGroup: 'Мясные блюда',
    name: 'Мясо по-французски',
    weight: '250 г',
    price: 650,
    description:
      'Запечённая свиная корейка с томатами, шампиньонами и румяной сырной шапкой',
    nutrition: { kcal: 625, protein: 38, fat: 48, carbs: 10 },
  },
  // Блюда из птицы (3)
  {
    id: 'bq-hot-chicken-schnitzel',
    categoryId: 'hot',
    subGroup: 'Блюда из птицы',
    name: 'Куриный шницель в сухарях панко',
    weight: '190 г',
    price: 630,
    description: 'Сочное куриное филе в японских хрустящих сухарях панко',
    nutrition: { kcal: 470, protein: 36, fat: 24, carbs: 28 },
  },
  {
    id: 'bq-hot-chicken-pockets',
    categoryId: 'hot',
    subGroup: 'Блюда из птицы',
    name: 'Куриные кармашки с грибами и сыром',
    weight: '220 г',
    price: 580,
    description:
      'Запечённое куриное филе с начинкой из обжаренных шампиньонов, лука и тягучего сыра',
    nutrition: { kcal: 440, protein: 42, fat: 27, carbs: 7 },
  },
  {
    id: 'bq-hot-chicken-grill',
    categoryId: 'hot',
    subGroup: 'Блюда из птицы',
    name: 'Филе цыплёнка гриль',
    weight: '160 г',
    price: 510,
    description:
      'Нежная куриная грудка в ароматных травах, приготовленная на гриле',
    nutrition: { kcal: 255, protein: 38, fat: 11, carbs: 2 },
  },
  // Рыбные блюда (2)
  {
    id: 'bq-hot-pikeperch-spinach',
    categoryId: 'hot',
    subGroup: 'Рыбные блюда',
    name: 'Стейк судака со шпинатным соусом',
    weight: '150/90 г',
    price: 1170,
    description:
      'Филе судака на гриле под бархатистым сливочно-шпинатным соусом',
    nutrition: { kcal: 345, protein: 34, fat: 21, carbs: 6 },
  },
  {
    id: 'bq-hot-salmon-caviar',
    categoryId: 'hot',
    subGroup: 'Рыбные блюда',
    name: 'Стейк сёмги с икорным соусом',
    weight: '110/20 г',
    price: 970,
    description:
      'Сочный стейк норвежской сёмги с деликатным сливочно-икорным соусом',
    nutrition: { kcal: 325, protein: 24, fat: 24, carbs: 2 },
  },
  // Гарниры к горячему (8, порция 150 г)
  {
    id: 'bq-side-fries',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Картофель фри',
    weight: '150 г',
    price: 190,
    nutrition: { kcal: 435, protein: 5, fat: 22, carbs: 54 },
  },
  {
    id: 'bq-side-rice-veggies',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Рис длиннозёрный с овощами',
    weight: '150 г',
    price: 210,
    nutrition: { kcal: 210, protein: 5, fat: 5, carbs: 36 },
  },
  {
    id: 'bq-side-mashed-potato',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Картофельное пюре',
    weight: '150 г',
    price: 220,
    nutrition: { kcal: 195, protein: 4, fat: 9, carbs: 24 },
  },
  {
    id: 'bq-side-potato-wedges',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Картофельные дольки запечённые',
    weight: '150 г',
    price: 240,
    nutrition: { kcal: 255, protein: 4, fat: 11, carbs: 35 },
  },
  {
    id: 'bq-side-baby-potato',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Картофель бэби',
    weight: '150 г',
    price: 260,
    nutrition: { kcal: 225, protein: 4, fat: 9, carbs: 32 },
  },
  {
    id: 'bq-side-veggie-saute',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Овощное соте',
    weight: '150 г',
    price: 260,
    nutrition: { kcal: 155, protein: 3, fat: 10, carbs: 13 },
  },
  {
    id: 'bq-side-steamed-veggies',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Овощи на пару в сливочном соусе',
    weight: '150 г',
    price: 300,
    nutrition: { kcal: 170, protein: 4, fat: 12, carbs: 11 },
  },
  {
    id: 'bq-side-grilled-veggies',
    categoryId: 'hot',
    subGroup: 'Гарниры к горячему (150 г)',
    name: 'Овощи гриль (перец, шампиньоны, кабачки)',
    weight: '150 г',
    price: 320,
    nutrition: { kcal: 135, protein: 4, fat: 8, carbs: 11 },
  },

  // =========================================================================
  // 5. КАНАПЕ, ТАРТАЛЕТКИ, КРУАССАНЫ (17 шт.)
  // =========================================================================
  // Авторские канапе на шпажках (7)
  {
    id: 'bq-canape-shrimp-dorblu',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе с креветкой, Дор Блю и виноградом',
    weight: '35 г',
    price: 145,
    description:
      'Королевская креветка, благородный сыр с голубой плесенью и сладкий виноград',
    nutrition: { kcal: 72, protein: 5, fat: 4, carbs: 4 },
  },
  {
    id: 'bq-canape-shrimp-parmesan',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе с креветкой, огурцом и пармезаном',
    weight: '35 г',
    price: 140,
    description:
      'Королевская креветка, хрустящий свежий огурец и выдержанный пармезан',
    nutrition: { kcal: 68, protein: 6, fat: 4, carbs: 2 },
  },
  {
    id: 'bq-canape-caesar-quail',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе «Цезарь» с перепелиным яйцом',
    weight: '40 г',
    price: 120,
    description:
      'Куриное филе, пармезан, салат айсберг, томат черри и половинка перепелиного яйца',
    nutrition: { kcal: 82, protein: 6, fat: 5, carbs: 3 },
  },
  {
    id: 'bq-canape-country',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе «По-деревенски»',
    weight: '45 г',
    price: 115,
    description:
      'Печёный картофель Айдахо, баварская колбаска, айсберг и хрустящий корнишон',
    nutrition: { kcal: 105, protein: 4, fat: 7, carbs: 7 },
  },
  {
    id: 'bq-canape-caprese',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе «Капрезе» с моцареллой',
    weight: '40 г',
    price: 110,
    description:
      'Томат черри, шарик нежной моцареллы, айсберг и капля бальзамического соуса',
    nutrition: { kcal: 65, protein: 4, fat: 4, carbs: 3 },
  },
  {
    id: 'bq-canape-greek',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе «Греческое» с сыром фета',
    weight: '40 г',
    price: 105,
    description:
      'Сыр фета, сладкий болгарский перец, свежий огурец, черри и лист айсберга',
    nutrition: { kcal: 62, protein: 3, fat: 5, carbs: 2 },
  },
  {
    id: 'bq-canape-cherry-maasdam',
    categoryId: 'canapes',
    subGroup: 'Авторские канапе на шпажках (1 шт.)',
    name: 'Канапе с черри и сыром маасдам',
    weight: '35 г',
    price: 95,
    description:
      'Спелый томат черри, кубик сливочного сыра маасдам и свежий салат айсберг',
    nutrition: { kcal: 78, protein: 5, fat: 6, carbs: 1 },
  },
  // Хрустящие тарталетки с холодными салатами (4)
  {
    id: 'bq-tartlet-olivier',
    categoryId: 'canapes',
    subGroup: 'Тарталетки с холодными салатами (1 шт.)',
    name: 'Тарталетка с салатом «Оливье»',
    weight: '50 г',
    price: 110,
    description: 'Классический оливье в хрустящей песочной корзиночке',
    nutrition: { kcal: 138, protein: 4, fat: 9, carbs: 11 },
  },
  {
    id: 'bq-tartlet-stolichny',
    categoryId: 'canapes',
    subGroup: 'Тарталетки с холодными салатами (1 шт.)',
    name: 'Тарталетка с салатом «Столичный»',
    weight: '50 г',
    price: 115,
    description: 'Сытный салат с отварным куриным филе и овощами',
    nutrition: { kcal: 132, protein: 5, fat: 8, carbs: 10 },
  },
  {
    id: 'bq-tartlet-caesar-classic',
    categoryId: 'canapes',
    subGroup: 'Тарталетки с холодными салатами (1 шт.)',
    name: 'Тарталетка «Цезарь» классический',
    weight: '55 г',
    price: 125,
    description: 'Нежный цыплёнок, айсберг, пармезан и соус «Цезарь»',
    nutrition: { kcal: 145, protein: 6, fat: 9, carbs: 10 },
  },
  {
    id: 'bq-tartlet-caesar-shrimp',
    categoryId: 'canapes',
    subGroup: 'Тарталетки с холодными салатами (1 шт.)',
    name: 'Тарталетка «Цезарь» с креветками',
    weight: '55 г',
    price: 150,
    description: 'Королевская креветка, айсберг, черри, пармезан и фирменный соус',
    nutrition: { kcal: 140, protein: 6, fat: 8, carbs: 10 },
  },
  // Горячие запечённые тарталетки (2)
  {
    id: 'bq-tartlet-julienne',
    categoryId: 'canapes',
    subGroup: 'Горячие запечённые тарталетки (1 шт.)',
    name: 'Тарталетка запечённая с жюльеном',
    weight: '60 г',
    price: 145,
    description:
      'Куриное филе и обжаренные шампиньоны в сливочном соусе под румяной сырной корочкой',
    nutrition: { kcal: 178, protein: 7, fat: 12, carbs: 11 },
  },
  {
    id: 'bq-tartlet-chicken-pineapple',
    categoryId: 'canapes',
    subGroup: 'Горячие запечённые тарталетки (1 шт.)',
    name: 'Тарталетка запечённая с куриным филе и ананасом',
    weight: '60 г',
    price: 145,
    description:
      'Нежное куриное филе, сочные кусочки ананаса и запечённый тягучий сыр',
    nutrition: { kcal: 172, protein: 7, fat: 10, carbs: 13 },
  },
  // Французские мини-круассаны (4, порция 65 г)
  {
    id: 'bq-croissant-salmon',
    categoryId: 'canapes',
    subGroup: 'Французские мини-круассаны (65 г)',
    name: 'Мини-круассан с лососем слабой соли и крем-сыром',
    weight: '65 г',
    price: 195,
    description:
      'Слоёный круассан, слабосолёный лосось, свежий огурец, крем-сыр и лёгкий соус',
    nutrition: { kcal: 215, protein: 8, fat: 13, carbs: 16 },
  },
  {
    id: 'bq-croissant-tuna',
    categoryId: 'canapes',
    subGroup: 'Французские мини-круассаны (65 г)',
    name: 'Мини-круассан с тунцом холодного копчения',
    weight: '65 г',
    price: 190,
    description:
      'Копчёный тунец, крем-сыр с укропом, пикантный соус чипотле и хрустящий салат айсберг',
    nutrition: { kcal: 205, protein: 9, fat: 11, carbs: 17 },
  },
  {
    id: 'bq-croissant-chicken-caesar',
    categoryId: 'canapes',
    subGroup: 'Французские мини-круассаны (65 г)',
    name: 'Мини-круассан с куриным филе су-вид и соусом Цезарь',
    weight: '65 г',
    price: 175,
    description:
      'Сочное филе цыплёнка су-вид, свежий огурец, салат айсберг и фирменный соус Цезарь',
    nutrition: { kcal: 200, protein: 8, fat: 11, carbs: 17 },
  },
  {
    id: 'bq-croissant-ham-pickle',
    categoryId: 'canapes',
    subGroup: 'Французские мини-круассаны (65 г)',
    name: 'Мини-круассан с ветчиной и маринованным огурцом',
    weight: '65 г',
    price: 170,
    description:
      'Слайсы нежной ветчины, маринованные огурчики, салат айсберг и бургер-соус',
    nutrition: { kcal: 210, protein: 7, fat: 12, carbs: 18 },
  },

  // =========================================================================
  // 6. МИНИ-СЭНДВИЧИ И БРУСКЕТТЫ (14 шт.)
  // =========================================================================
  // Мини-сэндвичи на подпечённых тостах (4, по 2 мини-сэндвича в порции)
  {
    id: 'bq-sandwich-salmon-avocado',
    categoryId: 'sandwiches',
    subGroup: 'Мини-сэндвичи на тостах (2 шт. в порции)',
    name: 'Мини-сэндвичи с лососем слабой соли и авокадо',
    weight: '100 г',
    price: 270,
    tag: '2 мини-сэндвича',
    description:
      'Лосось слабого посола, спелое авокадо, крем-сыр, свежий огурец, хрустящий айсберг и лёгкий соус на подпечённых тостах.',
    nutrition: { kcal: 255, protein: 11, fat: 14, carbs: 21 },
  },
  {
    id: 'bq-sandwich-club-ham-egg',
    categoryId: 'sandwiches',
    subGroup: 'Мини-сэндвичи на тостах (2 шт. в порции)',
    name: 'Клаб-сэндвич с ветчиной и глазуньей',
    weight: '100 г',
    price: 235,
    tag: '2 мини-сэндвича • Для встречи гостей',
    description:
      '2 слайса ветчины, глазунья, сыр, айсберг, маринованные огурчики и бургер-соус. Прекрасно подходит для встречи гостей.',
    nutrition: { kcal: 265, protein: 12, fat: 14, carbs: 22 },
  },
  {
    id: 'bq-sandwich-buzhenina-bbq',
    categoryId: 'sandwiches',
    subGroup: 'Мини-сэндвичи на тостах (2 шт. в порции)',
    name: 'Мини-сэндвичи с бужениной и соусом барбекю',
    weight: '100 г',
    price: 230,
    tag: '2 мини-сэндвича',
    description:
      'Ароматная буженина, маринованный огурец, салат айсберг, свежие томаты и соус барбекю на подпечённых тостах.',
    nutrition: { kcal: 250, protein: 12, fat: 12, carbs: 23 },
  },
  {
    id: 'bq-sandwich-chicken-cheese',
    categoryId: 'sandwiches',
    subGroup: 'Мини-сэндвичи на тостах (2 шт. в порции)',
    name: 'Мини-сэндвичи с куриным филе су-вид и сыром',
    weight: '100 г',
    price: 225,
    tag: '2 мини-сэндвича',
    description:
      'Нежное филе цыплёнка су-вид, сыр, свежий огурец, салат айсберг и соус «Цезарь» на подпечённых тостах.',
    nutrition: { kcal: 245, protein: 13, fat: 12, carbs: 21 },
  },
  // Коллекция брускетт на хрустящем багете (10 авторских вкусов • 1 шт.)
  {
    id: 'bq-bruschetta-shrimp-avocado',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты с рыбой и креветкой (1 шт.)',
    name: 'Брускетта с креветками и авокадо',
    weight: '1 шт.',
    price: 195,
    description:
      'Королевские креветки, спелое авокадо, крем-сыр, капля лимона и кунжут',
    nutrition: { kcal: 148, protein: 7, fat: 8, carbs: 12 },
  },
  {
    id: 'bq-bruschetta-salmon-olive',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты с рыбой и креветкой (1 шт.)',
    name: 'Брускетта с лососем с/с и оливкой',
    weight: '1 шт.',
    price: 195,
    description:
      'Лосось слабой соли, нежный крем-сыр, оливка и мини-долька лимона',
    nutrition: { kcal: 152, protein: 7, fat: 8, carbs: 12 },
  },
  {
    id: 'bq-bruschetta-salmon-cucumber',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты с рыбой и креветкой (1 шт.)',
    name: 'Брускетта с лососем с/с и огурцом',
    weight: '1 шт.',
    price: 195,
    description:
      'Лосось слабой соли, свежий огурец, крем-сыр и ароматная зелень',
    nutrition: { kcal: 146, protein: 7, fat: 8, carbs: 12 },
  },
  {
    id: 'bq-bruschetta-buzhenina-bbq',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты мясные и с грибами (1 шт.)',
    name: 'Брускетта с бужениной и BBQ',
    weight: '1 шт.',
    price: 160,
    description:
      'Буженина, айсберг, маринованный огурец, соус барбекю и оливка',
    nutrition: { kcal: 158, protein: 7, fat: 8, carbs: 14 },
  },
  {
    id: 'bq-bruschetta-chicken',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты мясные и с грибами (1 шт.)',
    name: 'Брускетта с куриным филе',
    weight: '1 шт.',
    price: 160,
    description: 'Куриное филе, салат айсберг, сыр, свежий огурец и соус Цезарь',
    nutrition: { kcal: 150, protein: 8, fat: 7, carbs: 13 },
  },
  {
    id: 'bq-bruschetta-ham-chipotle',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты мясные и с грибами (1 шт.)',
    name: 'Брускетта с ветчиной и чипотле',
    weight: '1 шт.',
    price: 160,
    description:
      'Нежная ветчина, айсберг, пикантный соус чипотле и томат черри',
    nutrition: { kcal: 155, protein: 6, fat: 8, carbs: 14 },
  },
  {
    id: 'bq-bruschetta-mushrooms-bacon',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты мясные и с грибами (1 шт.)',
    name: 'Брускетта с шампиньонами и беконом',
    weight: '1 шт.',
    price: 160,
    description:
      'Жареные шампиньоны, хрустящий бекон и лёгкий соус с зеленью',
    nutrition: { kcal: 168, protein: 6, fat: 10, carbs: 13 },
  },
  {
    id: 'bq-bruschetta-baltic-herring',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты балтийские и с салями (1 шт.)',
    name: 'Брускетта с балтийской сельдью с/с',
    weight: '1 шт.',
    price: 180,
    description:
      'Сельдь слабой соли, печёный картофель, горчичный соус и красный лук',
    nutrition: { kcal: 162, protein: 6, fat: 9, carbs: 14 },
  },
  {
    id: 'bq-bruschetta-sprats-egg',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты балтийские и с салями (1 шт.)',
    name: 'Брускетта со шпротами и яйцом',
    weight: '1 шт.',
    price: 175,
    description: 'Копчёные шпроты, отварное яйцо, оливки и колечко красного лука',
    nutrition: { kcal: 172, protein: 7, fat: 10, carbs: 13 },
  },
  {
    id: 'bq-bruschetta-salami-cornichons',
    categoryId: 'sandwiches',
    subGroup: 'Брускетты балтийские и с салями (1 шт.)',
    name: 'Брускетта с салями и корнишонами',
    weight: '1 шт.',
    price: 155,
    description: 'Пряная салями, салат айсберг, корнишоны, бургер-соус и черри',
    nutrition: { kcal: 175, protein: 6, fat: 11, carbs: 13 },
  },
] as const;
