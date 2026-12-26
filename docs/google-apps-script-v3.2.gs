/**
 * ============================================================================
 * ВОЛНА ЛАУНДЖ — ЕДИНЫЙ БЭКЕНД, CRM, АФИША ИЗ ВК, ИИ-АНКЕТЫ И TELEGRAM-БОТ (v3.2)
 * ============================================================================
 * Полное обновление на базе v3.1 — 100% совместимо с сайтом волна-лаундж.рф,
 * двумя VK Mini App (Меню и Банкеты) и всеми листами Google Таблицы.
 *
 * ЧТО ДОБАВЛЕНО В v3.2 (поверх всего функционала v3.1):
 *  1) Приём подробной «Анкеты мероприятия» (25 вопросов) прямо с сайта (#brief):
 *     - Все 25 ответов заказчика записываются в новый 7-й лист «Анкеты мероприятий».
 *  2) ИИ-разбор «Операционный директор „Волны“» через Gemini API (gemini-2.5-flash):
 *     - Автоматически превращает сырые ответы клиента в 4 чётких блока:
 *       📋 КАРТОЧКА УПРАВЛЯЮЩЕГО (вкл. ⚠️ КРАСНЫЕ ФЛАГИ и финансы),
 *       ⏱ ЕДИНЫЙ ТАЙМИНГ («Время — Событие»),
 *       🍸 БРИФ ДЛЯ БАРА,
 *       💨 БРИФ ДЛЯ КАЛЬЯННОЙ, ЗАЛА И ТЕХНИКИ.
 *     - API-ключ хранится безопасно в Свойствах скрипта (GEMINI_API_KEY).
 *  3) Управляемый поток строго через ЛС управляющего (без автоспама в чат команды):
 *     - Полная карточка приходит только в ЛС управляющего (TG_CHAT_ID_BANQUETS).
 *     - После согласования с заказчиком управляющий жмёт кнопку:
 *       • «📋 Бриф для команды (в ЛС)» — бот присылает в ЛС чистое сообщение
 *         ТОЛЬКО с Таймингом, Баром и Кальянной/Залом/Техникой (без финансов
 *         и красных флагов), готовое к ручной пересылке сотрудникам.
 *       • «🔄 Обновить бриф из таблицы» — перегенерирует план через Gemini после
 *         правок в Google Таблице.
 *       • «📅 Добавить в календарь» — создаёт событие в Google Календаре
 *         (CALENDAR_ID из Свойств скрипта или основной календарь аккаунта).
 *       • «🔒 Закрыть дату на сайте» — мгновенно бронирует дату в «Занятые даты».
 *     - В пульте бота добавлена кнопка «📝 Анкеты мероприятий» и команда /briefs.
 *
 * ПОШАГОВОЕ ОБНОВЛЕНИЕ НА v3.2 (см. подробнее docs/EVENT_BRIEF_SETUP.md):
 *  1. Вставьте этот код целиком в Google Apps Script (Code.gs) и сохраните (Ctrl+S).
 *  2. Откройте «Настройки проекта» → «Свойства скрипта» и добавьте/проверьте:
 *       TG_BOT_TOKEN     = <токен Telegram-бота от @BotFather>
 *       VK_SERVICE_TOKEN = <сервисный ключ приложения ВК>
 *       GEMINI_API_KEY   = <ключ Gemini API из Google AI Studio>
 *       CALENDAR_ID      = <ID Google Календаря, опционально — если пусто, берётся основной>
 *  3. Нажмите «Начать развёртывание» → «Управление развёртываниями» →
 *     карандаш (Изменить) → Версия: «Новая версия» → «Развернуть».
 *  4. В Google Таблице обновите страницу и в меню «🌊 Волна Лаундж» нажмите:
 *     - «1. Создать и оформить листы (вкл. Анкеты мероприятий)»
 *     - «2. Перезапустить бота v3.2 (сброс очереди + Webhook)»
 * ============================================================================
 */

const CONFIG = {
  // Версия скрипта для автопроверки живого /exec
  SCRIPT_VERSION: '3.2',

  // URL активного развёртывания веб-приложения Google Apps Script
  WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbyrV6MYHmUSZLtbUy7gGN4cVyceD_-oQ7fkjv9FSyLe8L5r8NcUfaqVWIfQ1ICdQldx/exec',

  // Зафиксированный Telegram Chat ID управляющего (все анкеты и брифы идут строго в ЛС)
  TG_CHAT_ID_BANQUETS: '411217350',

  // Отдельный Chat ID для отзывов (если пусто — приходят в TG_CHAT_ID_BANQUETS)
  TG_CHAT_ID_REVIEWS: '',

  // Модель Gemini для анализа анкет мероприятий (ключ берётся из Script Properties: GEMINI_API_KEY)
  GEMINI_MODEL: 'gemini-2.5-flash',

  // false = дата закрывается по кнопке «🔒 Закрыть дату» / «💳 Предоплата»
  // true  = дата закрывается автоматически при отправке сметы с сайта
  AUTO_CLOSE_ON_SUBMIT: false,

  // Утренний дайджест: час отправки по МСК (11 = 11:00–12:00 МСК)
  DIGEST_HOUR_MSK: 11,

  // Горизонт напоминаний о ближайших банкетах в утреннем дайджесте (в днях)
  DIGEST_LOOKAHEAD_DAYS: 3,

  // false = присылать короткую сводку каждое утро, даже если событий нет
  // true  = молчать утром, если нет банкетов на 3 дня, открытых отзывов и стоп-листа
  DIGEST_SILENT_IF_EMPTY: false,

  // Интеграция с сообществом ВКонтакте (Афиша из ВК)
  VK_GROUP_DOMAIN: 'wave_lounge',
  VK_API_VERSION: '5.199',
  VK_POSTS_FETCH_COUNT: 25,
  AFISHA_HASHTAGS: ['#афиша', '#тусовка', '#мероприятие'],
  AFISHA_MAX_EVENTS_ON_SITE: 8,

  // Часовой пояс Череповца (МСК)
  TIMEZONE: 'Europe/Moscow',

  // Названия листов в вашей Google Таблице
  SHEETS: {
    LEADS: 'Заявки',
    BOOKED: 'Занятые даты',
    REVIEWS: 'Отзывы',
    STOPLIST: 'Стоп-лист',
    EVENTS: 'Афиша',
    SCHEDULE: 'Расписание недели',
    BRIEFS: 'Анкеты мероприятий'
  }
};

const REVIEW_STATUS_MAP = {
  work: 'В работе',
  call: 'Связались с гостем',
  gift: 'Выдан комплимент',
  done: 'Разобрано'
};

const LEAD_STATUS_MAP = {
  work: 'В работе',
  prep: 'Предоплата',
  conf: 'Подтверждено',
  canc: 'Отмена'
};

const BRIEF_STATUS_MAP = {
  new: 'Новая',
  neg: 'Согласование',
  ok: 'Согласовано',
  done: 'Проведено',
  canc: 'Отмена'
};

const EVENT_BRIEF_SYSTEM_PROMPT = [
  'Ты — операционный директор лаундж-бара «Волна Лаундж» (Череповец, ул. Социалистическая, 33).',
  'Твоя задача: проанализировать сырые ответы заказчика из анкеты мероприятия и составить предельно чёткий, структурированный план мероприятия для управляющего и персонала.',
  '',
  'БАЗА ЗНАНИЙ ПЛОЩАДКИ (КАНОНИЧЕСКИЕ ТАРИФЫ И ПРАВИЛА):',
  '• Возрастной ценз: площадка работает строго 18+ (дети и несовершеннолетние не принимаются).',
  '• Аренда 2-го этажа (до 35 чел. комфортно): 20 000 ₽ / 6 часов (предоплата 50% = 10 000 ₽). Тихая локация в центре города, своя парковка, мощная вентиляция, музыка, проектор. Важно: классическая VIP-комната и VIP с караоке изолированы от общего зала 2-го этажа и остаются доступны другим гостям заведения — аудитории не пересекаются.',
  '• Закрытие всего здания (до 50 чел. комфортно, 50+ фуршет): 30 000 ₽ / 6 часов (предоплата 50% = 15 000 ₽). Гостям доступны оба этажа, обе VIP-комнаты (классическая и с караоке) и игровые приставки. Летняя веранда работает только летом и ранней осенью.',
  '• Продление свыше 6 часов: 5 000 ₽ / час (до 12 часов).',
  '• Пробковый сбор (ориентир): 500 ₽ — крепкий алкоголь (от 20%), 400 ₽ — вино/игристое (до 20%). На Б/А напитки и пиво пробкового сбора нет.',
  '• Предзаказ напитков (ориентир): соки 2 л (ананас, яблоко, вишня, апельсин) — 500 ₽; газировка 2 л — 400 ₽.',
  '• Запрещены без согласования: караоке, доп. оборудование, хлопушки, конфетти, блёстки, пиротехника и крепление декора на скотч/гвозди к стенам.',
  '• Дедлайны: анкета, плейлист и медиаматериалы — минимум за 2–3 дня до даты. Счета и остаток оплаты контролируются строго до старта.',
  '',
  'ПРАВИЛА АНАЛИЗА:',
  '1. Переводи пожелания клиента в конкретные задачи для команды.',
  '2. Сам подсвечивай скрытые операционные риски:',
  '   - Если указан «свой алкоголь» и «привезём вместе с гостями» -> предупреди управляющего, что игристое не успеет охладиться, нужно договориться о доставке заранее.',
  '   - Если указаны «коктейли из алкоголя гостей» -> поставь бару задачу на доп. закупку льда, сиропов и гарниров.',
  '   - Обязательно зафиксируй в брифе бара правило по доп. заказам сверх бюджета (гости платят сами / в общий счёт / фиксированный лимит) и формат подачи бутылок.',
  '   - Если 35+ гостей и «велком с игристым» -> напомни подготовить нужное число фужеров заранее.',
  '   - Если указано «караоке» или «своё оборудование» -> вынеси это в критические задачи на техническую проверку за 2 дня.',
  '   - Если указаны подрядчики (ведущий, DJ, фотограф) -> проверь, нужно ли питание/место для них.',
  '   - Если не указаны время заезда, ЛПР, дедлайн по плейлисту или формат оплаты -> вынеси это в блок «⚠️ КРАСНЫЕ ФЛАГИ (Уточнить у заказчика)».',
  '3. Пиши лаконично, без воды, используя HTML-разметку для Telegram (<b>жирный</b>, <i>курсив</i>, списки через «•»). Не используй Markdown-звёздочки и не оборачивай ответ в ```html.',
  '',
  'ФОРМАТ ВЫВОДА (строго 4 блока):',
  '',
  '📋 <b>КАРТОЧКА УПРАВЛЯЮЩЕГО</b>',
  '• Мероприятие, дата, время, кол-во гостей (вход строго 18+).',
  '• ЛПР (ФИО, телефон, удобный канал связи).',
  '• Формат закрытия (2-й этаж с изолированными VIP или всё здание) и рассадка.',
  '• Финансы и счета (способ оплаты, правило доп. заказов на баре, что проконтролировать до старта).',
  '• Подрядчики, питание подрядчиков и дедлайны (плейлист, медиа, завоз алкоголя).',
  '• ⚠️ <b>КРАСНЫЕ ФЛАГИ:</b> (список пробелов и рисков, которые нужно закрыть до банкета).',
  '',
  '⏱ <b>ЕДИНЫЙ ТАЙМИНГ («Время — Событие»)</b>',
  '• Хронологический список от заезда/монтажа до финала (включая велком, официальную часть, подачу еды/торта и момент перехода на пластик).',
  '',
  '🍸 <b>БРИФ ДЛЯ БАРА</b>',
  '• Алкоголь (свой/наш, пробковый сбор, когда привезут, охлаждение, подача бутылок).',
  '• Доп. заказы гостей на баре (за свой счёт / общий счёт / лимит).',
  '• Коктейли и лёд (нужен ли доп. запас льда).',
  '• Предзаказ соков и газировки.',
  '• Посуда (стекло на старте, фужеры на велком, когда переходим на пластик).',
  '',
  '💨 <b>БРИФ ДЛЯ КАЛЬЯННОЙ, ЗАЛА И ТЕХНИКИ</b>',
  '• Кальяны (лимит в общий счёт или оплата гостями, некурящие зоны).',
  '• Зонирование (1-й и 2-й этаж, перестановка, декор).',
  '• Еда/кейтеринг/торт (формат подачи, холодильник, приборы, вынос).',
  '• Техника (проектор, микрофоны, плейлист, караоке).'
].join('\n');

const DEFAULT_WEEKLY_SCHEDULE_ROWS = [
  [1, 'Пн', 'Понедельник', '13:00–01:00', 'Спокойный старт недели', 'Дневной тариф на паровые коктейли 800 ₽ с 13:00 до 18:00, тихая посадка и настольные игры. Кухня принимает заказы с 18:00.', 'Кальян 800 ₽ до 18:00'],
  [2, 'Вт', 'Вторник', '13:00–01:00', 'Лаунж, чай и тёплая компания', '25 сортов листового и китайского чая, авторские крафтовые чайники и мягкий вечерний свет. Дневной кальян 800 ₽ до 18:00, кухня с 18:00.', '25 сортов чая'],
  [3, 'Ср', 'Среда', '13:00–01:00', 'Экватор недели и крафт', 'Середина недели с разливным и крафтовым пивом, закусками из фритюра и коктейлями. Дневной тариф 800 ₽ до 18:00, кухня с 18:00.', '18 сортов пива'],
  [4, 'Чт', 'Четверг', '13:00–01:00', 'Предуикенд и вечера в VIP-зале', 'Отличный вечер, чтобы собраться компанией без суеты выходных, поиграть в приставку или забронировать VIP-зал. Дневной кальян 800 ₽ до 18:00.', 'VIP и приставка'],
  [5, 'Пт', 'Пятница', '13:00–02:00', 'Пятничный вечер до 02:00', 'Работаем до 02:00, авторские коктейли, дымные миксы и вечеринки по афише из ВК. Дневной тариф на кальяны 800 ₽ действует до 18:00.', 'До 02:00'],
  [6, 'Сб', 'Суббота', '13:00–02:00', 'Главная ночь выходных', 'Встречи компаний, банкеты и тематические вечера. Рекомендуем бронировать столик заранее. Кухня с 18:00, бар и кальяны до 02:00.', 'До 02:00'],
  [7, 'Вс', 'Воскресенье', '13:00–01:00', 'Воскресный релакс перед неделей', 'Уютный лаунж, китайский чай, десерты и спокойный отдых перед рабочей неделей. Кухня работает с 18:00, бар и кальяны с 13:00.', 'Уютный лаунж']
];

function getBotToken() {
  const fromProps = PropertiesService.getScriptProperties().getProperty('TG_BOT_TOKEN');
  const token = String(fromProps || '').trim();
  if (!token) {
    throw new Error('Не задано свойство скрипта TG_BOT_TOKEN (Настройки проекта → Свойства скрипта)');
  }
  return token;
}

function getVkServiceToken() {
  const fromProps = PropertiesService.getScriptProperties().getProperty('VK_SERVICE_TOKEN');
  return String(fromProps || '').trim();
}

function getGeminiApiKey() {
  const fromProps = PropertiesService.getScriptProperties().getProperty('GEMINI_API_KEY');
  return String(fromProps || '').trim();
}

function getCalendarId() {
  const fromProps = PropertiesService.getScriptProperties().getProperty('CALENDAR_ID');
  return String(fromProps || '').trim();
}

// ==================== МЕНЮ В GOOGLE ТАБЛИЦЕ ====================

/**
 * Добавляет меню «🌊 Волна Лаундж» в верхнюю панель Google Таблицы
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🌊 Волна Лаундж')
    .addItem('1. Создать и оформить листы (вкл. Анкеты мероприятий)', 'setupSheets')
    .addItem('2. Перезапустить бота v3.2 (сброс очереди + Webhook)', 'setupTelegramWebhook')
    .addItem('3. Включить утренний дайджест (11:00 МСК)', 'setupMorningDigestTrigger')
    .addSeparator()
    .addItem('4. Синхронизировать афишу из ВК сейчас', 'syncVkAfishaManual')
    .addItem('5. Включить автообновление афиши из ВК (каждые 15 мин)', 'setupVkAfishaTrigger')
    .addSeparator()
    .addItem('6. Отправить утренний дайджест сейчас', 'sendMorningDigestManual')
    .addItem('7. Диагностика развёртывания и Webhook', 'checkDeploymentStatus')
    .addItem('8. Отправить тест-меню в Telegram', 'testTelegram')
    .addSeparator()
    .addItem('9. Отключить автообновление афиши из ВК', 'removeVkAfishaTrigger')
    .addItem('10. Отключить утренний дайджест', 'removeMorningDigestTrigger')
    .addItem('11. Отключить Webhook (стоп бота)', 'removeTelegramWebhook')
    .addItem('12. Узнать мой Telegram Chat ID', 'findMyChatId')
    .addToUi();
}

/**
 * Создаёт и оформляет 7 листов («Заявки», «Занятые даты», «Отзывы», «Стоп-лист», «Афиша», «Расписание недели», «Анкеты мероприятий»)
 * Существующие данные НЕ затрагиваются.
 */
function setupSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  const leadsSheet = getOrCreateSheet(ss, CONFIG.SHEETS.LEADS, [
    'Дата заявки',
    '№ Заявки',
    'Источник',
    'Дата банкета',
    'Начало',
    'Повод',
    'Площадка',
    'Гостей',
    'Часов',
    'Кухня',
    'Итого (₽)',
    'Имя гостя',
    'Телефон',
    'Где ответить',
    'Комментарий',
    'Полная смета / Корзина',
    'Статус'
  ]);
  applyStatusValidation(leadsSheet, 17, ['Новая', 'В работе', 'Предоплата', 'Подтверждено', 'Отмена']);

  const bookedSheet = getOrCreateSheet(ss, CONFIG.SHEETS.BOOKED, [
    'Дата (ДД.ММ.ГГГГ)',
    'Статус',
    'Мероприятие / Контакт',
    'Комментарий'
  ]);
  applyStatusValidation(bookedSheet, 2, ['Занято', 'Предбронь', 'Свободно']);
  bookedSheet.getRange('A2:A500').setNumberFormat('dd.mm.yyyy');

  const reviewsSheet = getOrCreateSheet(ss, CONFIG.SHEETS.REVIEWS, [
    'Дата',
    '№ Обращения',
    'Источник',
    'Оценка',
    'Критерии',
    'Комментарий гостя',
    'Контакт / Стол',
    'Статус'
  ]);
  applyStatusValidation(reviewsSheet, 8, ['Новое', 'В работе', 'Связались с гостем', 'Выдан комплимент', 'Разобрано']);

  const stopSheet = getOrCreateSheet(ss, CONFIG.SHEETS.STOPLIST, [
    'Дата добавления',
    'Позиция',
    'Комментарий',
    'Статус'
  ]);
  applyStatusValidation(stopSheet, 4, ['В стопе', 'В наличии']);

  const eventsSheet = getOrCreateSheet(ss, CONFIG.SHEETS.EVENTS, [
    'ID поста ВК',
    'Статус',
    'Закрепить',
    'Дата (ГГГГ-ММ-ДД)',
    'Подпись даты',
    'Тег',
    'Заголовок',
    'Краткий анонс',
    'Полный текст',
    'Фото URL',
    'Ссылка ВК',
    'Синхронизировано'
  ]);
  applyStatusValidation(eventsSheet, 2, ['Активно', 'Скрыто', 'Архив']);
  applyStatusValidation(eventsSheet, 3, ['Нет', 'Да']);
  eventsSheet.getRange('D2:D500').setNumberFormat('@');

  const scheduleSheet = getOrCreateSheet(ss, CONFIG.SHEETS.SCHEDULE, [
    'День (1–7)',
    'Кратко',
    'День недели',
    'Часы работы',
    'Формат дня',
    'Описание',
    'Бейдж'
  ]);
  if (scheduleSheet.getLastRow() < 2) {
    scheduleSheet.getRange(2, 1, DEFAULT_WEEKLY_SCHEDULE_ROWS.length, 7).setValues(DEFAULT_WEEKLY_SCHEDULE_ROWS);
  }

  const briefsSheet = getOrCreateEventBriefsSheet(ss);
  try {
    const statusRule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Новая', 'Согласование', 'Согласовано', 'Проведено', 'Отмена'], true)
      .setAllowInvalid(true)
      .build();
    briefsSheet.getRange(2, 3, 500, 1).setDataValidation(statusRule);
  } catch (e) {}

  Logger.log('✅ Все 7 листов (Заявки, Занятые даты, Отзывы, Стоп-лист, Афиша, Расписание недели, Анкеты мероприятий) готовы и оформлены.');
}

// ==================== УТРЕННИЙ ДАЙДЖЕСТ И ТРИГГЕР 11:00 МСК ====================

/**
 * Программно включает ежедневный триггер утреннего дайджеста в 11:00 МСК
 */
function setupMorningDigestTrigger() {
  removeMorningDigestTriggerSilent();
  ScriptApp.newTrigger('sendMorningDigest')
    .timeBased()
    .everyDays(1)
    .atHour(CONFIG.DIGEST_HOUR_MSK)
    .inTimezone(CONFIG.TIMEZONE)
    .create();

  const msg = `☀️ <b>Утренний дайджест включён!</b>\nБот будет присылать сводку по ближайшим банкетам, неразобранным отзывам 1–4★ и стоп-листу каждый день в <b>${CONFIG.DIGEST_HOUR_MSK}:00 МСК</b>.`;
  Logger.log(msg.replace(/<[^>]+>/g, ''));
  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, msg, getAdminMenuKeyboard());
  }
}

/**
 * Отключает ежедневный триггер утреннего дайджеста
 */
function removeMorningDigestTrigger() {
  const removed = removeMorningDigestTriggerSilent();
  const msg = removed > 0
    ? '🔕 Утренний дайджест отключён.'
    : 'ℹ️ Активного триггера утреннего дайджеста не найдено.';
  Logger.log(msg);
  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, msg, getAdminMenuKeyboard());
  }
}

function removeMorningDigestTriggerSilent() {
  const triggers = ScriptApp.getProjectTriggers();
  let count = 0;
  triggers.forEach(function (t) {
    if (t.getHandlerFunction() === 'sendMorningDigest') {
      ScriptApp.deleteTrigger(t);
      count++;
    }
  });
  return count;
}

function hasMorningDigestTrigger() {
  try {
    return ScriptApp.getProjectTriggers().some(function (t) {
      return t.getHandlerFunction() === 'sendMorningDigest';
    });
  } catch (e) {
    return false;
  }
}

/**
 * Автоматический запуск по триггеру в 11:00 МСК
 */
function sendMorningDigest() {
  if (!CONFIG.TG_CHAT_ID_BANQUETS) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = buildMorningDigestPayload(ss);
  if (CONFIG.DIGEST_SILENT_IF_EMPTY && payload.isEmpty) {
    return;
  }
  sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, payload.text, payload.keyboard);
}

/**
 * Ручная отправка дайджеста из меню таблицы (всегда отправляет, даже если пусто)
 */
function sendMorningDigestManual() {
  if (!CONFIG.TG_CHAT_ID_BANQUETS) return;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const payload = buildMorningDigestPayload(ss);
  sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, payload.text, payload.keyboard);
}

function buildMorningDigestPayload(ss) {
  const now = new Date();
  const todayStr = Utilities.formatDate(now, CONFIG.TIMEZONE, 'dd.MM.yyyy');
  const todayIso = Utilities.formatDate(now, CONFIG.TIMEZONE, 'yyyy-MM-dd');

  const lookaheadDays = Math.max(1, Number(CONFIG.DIGEST_LOOKAHEAD_DAYS || 3));
  const targetIsos = {};
  for (let d = 0; d <= lookaheadDays; d++) {
    const dt = new Date(now.getTime() + d * 24 * 60 * 60 * 1000);
    const iso = Utilities.formatDate(dt, CONFIG.TIMEZONE, 'yyyy-MM-dd');
    targetIsos[iso] = d;
  }

  // 1) Ближайшие банкеты (из Занятые даты + обогащение из Заявки)
  const bookedUpcoming = getUpcomingBookedDates(ss, targetIsos);
  const leadsByDate = getActiveLeadsByDateMap(ss);

  // 2) Неразобранные отзывы 1–4★
  const openReviews = getReviewsList(ss, true);

  // 3) Активный стоп-лист
  const activeStop = getActiveStopListItems(ss);

  const lines = [
    `☀️ <b>Сводка «Волна Лаундж» на ${todayStr}</b>`,
    ''
  ];

  if (bookedUpcoming.length > 0) {
    lines.push(`🎉 <b>Ближайшие банкеты (на ${lookaheadDays} дня):</b>`);
    bookedUpcoming.forEach(function (item) {
      const dayBadge = item.offset === 0
        ? 'СЕГОДНЯ'
        : (item.offset === 1 ? 'ЗАВТРА' : `через ${item.offset} дн.`);
      const lead = leadsByDate[item.iso];
      if (lead) {
        const start = lead.startTime && lead.startTime !== '—' ? ` в ${lead.startTime}` : '';
        const sumStr = lead.totalCost > 0 ? ` • ${formatRub(lead.totalCost)}` : '';
        lines.push(
          `• <b>${item.ru} (${dayBadge})</b>${escapeTgHtml(start)} — ${escapeTgHtml(lead.occasion)} ` +
          `(${escapeTgHtml(lead.venue)}, ${escapeTgHtml(lead.guests)} чел.${sumStr}) [${escapeTgHtml(lead.status)}]`
        );
      } else {
        lines.push(
          `• <b>${item.ru} (${dayBadge})</b> — ${escapeTgHtml(item.info || item.status)}`
        );
      }
    });
  } else {
    lines.push(`🎉 <b>Банкеты (ближайшие ${lookaheadDays} дня):</b> броней нет.`);
  }

  lines.push('');

  if (openReviews.length > 0) {
    lines.push(`⚠️ <b>Неразобранные отзывы 1–4★ (${openReviews.length}):</b>`);
    openReviews.slice(0, 5).forEach(function (r) {
      const snippet = r.comment && r.comment !== '—'
        ? ` — «${truncateText(r.comment, 55)}»`
        : '';
      lines.push(`• <b>${escapeTgHtml(r.code)}</b> (${escapeTgHtml(r.rating)}) [${escapeTgHtml(r.status)}]${escapeTgHtml(snippet)}`);
    });
    if (openReviews.length > 5) {
      lines.push(`<i>…и ещё ${openReviews.length - 5} обращ.</i>`);
    }
  } else {
    lines.push('✅ <b>Отзывы 1–4★:</b> все обращения разобраны!');
  }

  lines.push('');

  if (activeStop.length > 0) {
    lines.push(`🚫 <b>Стоп-лист (${activeStop.length} поз.):</b>`);
    lines.push(activeStop.slice(0, 10).map(function (s) {
      return `• ${escapeTgHtml(s.name)}` + (s.comment ? ` <i>(${escapeTgHtml(s.comment)})</i>` : '');
    }).join('\n'));
    if (activeStop.length > 10) {
      lines.push(`<i>…и ещё ${activeStop.length - 10} поз.</i>`);
    }
  } else {
    lines.push('✅ <b>Стоп-лист:</b> пуст, всё в наличии.');
  }

  const kbRows = [];
  const row1 = [];
  if (openReviews.length > 0) {
    row1.push({ text: `⚠️ Разобрать отзывы (${openReviews.length})`, callback_data: 'rev|open' });
  } else {
    row1.push({ text: '⚠️ Отзывы', callback_data: 'rev|open' });
  }
  row1.push({ text: '🗓 Календарь', callback_data: 'adm|cal' });
  kbRows.push(row1);

  kbRows.push([
    { text: activeStop.length ? `🚫 Стоп-лист (${activeStop.length})` : '🚫 Стоп-лист', callback_data: 'stp|list' },
    { text: '📋 Последние 5 смет', callback_data: 'adm|leads' }
  ]);
  kbRows.push([{ text: '◀ В главное меню', callback_data: 'adm|menu' }]);

  return {
    text: lines.join('\n'),
    keyboard: { inline_keyboard: kbRows },
    isEmpty: bookedUpcoming.length === 0 && openReviews.length === 0 && activeStop.length === 0,
    todayIso: todayIso
  };
}

// ==================== ЗАПУСК, СБРОС И ДИАГНОСТИКА БОТА ====================

/**
 * Проверяет, какая версия кода реально отвечает на CONFIG.WEBAPP_URL
 */
function getLiveEndpointVersion() {
  try {
    const res = UrlFetchApp.fetch(CONFIG.WEBAPP_URL, {
      method: 'get',
      followRedirects: true,
      muteHttpExceptions: true
    });
    const code = res.getResponseCode();
    const raw = res.getContentText() || '';
    if (code !== 200) {
      return { ok: false, version: 'http_' + code };
    }
    const json = JSON.parse(raw);
    return { ok: true, version: String(json.version || 'old_v1') };
  } catch (err) {
    return { ok: false, version: 'error', error: String(err) };
  }
}

/**
 * Получает текущее состояние Webhook напрямую от серверов Telegram
 */
function getTelegramWebhookInfo() {
  try {
    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/getWebhookInfo`, {
      muteHttpExceptions: true
    });
    const json = JSON.parse(res.getContentText() || '{}');
    return json.result || {};
  } catch (err) {
    return { last_error_message: String(err) };
  }
}

/**
 * Формирует текстовый отчёт о состоянии бота, CRM, стоп-листа и триггера
 */
function buildDiagnosticReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const live = getLiveEndpointVersion();
  const wh = getTelegramWebhookInfo();
  const closedCount = getClosedDatesDetails(ss).length;
  const openRevCount = getReviewsList(ss, true).length;
  const stopCount = getActiveStopListItems(ss).length;
  const eventsCount = getActiveEventsForSite(ss).length;
  const digestActive = hasMorningDigestTrigger();
  const vkSyncActive = hasVkAfishaTrigger();
  const vkTokenPresent = Boolean(getVkServiceToken());

  return [
    '⚙️ <b>Диагностика бота «Волна Лаундж»</b>',
    `• Версия в редакторе: <b>v${CONFIG.SCRIPT_VERSION}</b>`,
    `• Живая версия /exec: <b>v${escapeTgHtml(live.version)}</b>`,
    `• Закрытых дат в календаре: <b>${closedCount}</b>`,
    `• Неразобранных отзывов 1–4★: <b>${openRevCount}</b>`,
    `• Позиций в стоп-листе: <b>${stopCount}</b>`,
    `• Событий в Афише на сайте: <b>${eventsCount}</b>`,
    `• Ключ ВК (VK_SERVICE_TOKEN): <b>${vkTokenPresent ? 'задан ✅' : 'не задан ⚠️'}</b>`,
    `• Автосинхронизация ВК (15 мин): <b>${vkSyncActive ? 'включена ✅' : 'выключена'}</b>`,
    `• Утренний дайджест (${CONFIG.DIGEST_HOUR_MSK}:00 МСК): <b>${digestActive ? 'включён ✅' : 'выключен'}</b>`,
    `• Очередь Telegram (pending): <b>${wh.pending_update_count || 0}</b>`,
    wh.last_error_message
      ? `• Последняя ошибка TG: <code>${escapeTgHtml(wh.last_error_message)}</code>`
      : '• Ошибок доставки TG: <b>нет (HTTP 200 OK)</b>'
  ].join('\n');
}

/**
 * Отправляет диагностику в логи и в Telegram управляющему
 */
function checkDeploymentStatus() {
  const report = buildDiagnosticReport();
  Logger.log(report.replace(/<[^>]+>/g, ''));
  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, report, getAdminMenuKeyboard());
  }
}

/**
 * ГЛАВНАЯ ФУНКЦИЯ ПЕРЕЗАПУСКА БОТА:
 * 1) Проверяет, что на CONFIG.WEBAPP_URL реально крутится v3.0.
 * 2) Полностью сбрасывает старый Webhook и очищает зависшую очередь Telegram.
 * 3) Очищает кэш обработанных update_id.
 * 4) Подключает чистый Webhook v3.0, обновляет меню команд и присылает пульт.
 */
function setupTelegramWebhook() {
  if (!CONFIG.WEBAPP_URL) {
    Logger.log('⚠️ Не указан CONFIG.WEBAPP_URL.');
    return;
  }

  const live = getLiveEndpointVersion();
  if (!live.ok || live.version !== CONFIG.SCRIPT_VERSION) {
    removeTelegramWebhook();

    const warn = [
      `🛑 <b>СТОП! По адресу WEBAPP_URL всё ещё работает версия (${escapeTgHtml(live.version)}) вместо ${CONFIG.SCRIPT_VERSION}!</b>`,
      'Вебхук отключён, чтобы исключить повторы.',
      '',
      '<b>Проверьте 2 момента в Apps Script:</b>',
      '1. Если обновляли старое развёртывание: <b>Управление развёртываниями → карандаш → Версия: «Новая версия» → Развернуть</b>.',
      '2. Если нажимали <b>«Новое развёртывание»</b>: скопируйте новый URL <code>.../exec</code> в строку <code>WEBAPP_URL</code> внутри <code>CONFIG</code>, сохраните и обновите версию.',
      '3. После этого снова запустите <code>setupTelegramWebhook</code>.'
    ].join('\n');

    Logger.log(warn.replace(/<[^>]+>/g, ''));
    if (CONFIG.TG_CHAT_ID_BANQUETS) {
      sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, warn);
    }
    return;
  }

  removeTelegramWebhook();
  Utilities.sleep(500);

  try {
    PropertiesService.getScriptProperties().deleteProperty('PROCESSED_TG_UPDATES');
  } catch (e) {}

  const token = getBotToken();
  const setRes = UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({
      url: CONFIG.WEBAPP_URL,
      drop_pending_updates: true,
      allowed_updates: ['message', 'callback_query']
    }),
    muteHttpExceptions: true
  });
  Logger.log('setWebhook: ' + setRes.getContentText());

  try {
    UrlFetchApp.fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        commands: [
          { command: 'menu', description: 'Пульт управления и календарь' },
          { command: 'reviews', description: 'Неразобранные отзывы 1–4★' },
          { command: 'digest', description: 'Сводка дня: банкеты, отзывы, стоп' },
          { command: 'stoplist', description: 'Открыть стоп-лист' },
          { command: 'stop', description: 'В стоп: /stop Название — причина' },
          { command: 'unstop', description: 'Вернуть из стопа: /unstop Название' },
          { command: 'dates', description: 'Список закрытых дат' },
          { command: 'close', description: 'Закрыть дату: /close ДД.ММ.ГГГГ Повод' },
          { command: 'open', description: 'Открыть дату: /open ДД.ММ.ГГГГ' }
        ]
      }),
      muteHttpExceptions: true
    });
  } catch (e) {
    Logger.log('setMyCommands error: ' + e);
  }

  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(
      CONFIG.TG_CHAT_ID_BANQUETS,
      `✅ <b>Бот «Волна Лаундж» v${CONFIG.SCRIPT_VERSION} запущен начисто!</b>\n` +
      'Активны: CRM отзывов 1–4★, CRM статусы банкетов, календарь, утренний дайджест и стоп-лист.\n\n' +
      getAdminMenuText(),
      getAdminMenuKeyboard()
    );
  }
}

/**
 * Полностью отключает Webhook и сбрасывает очередь ожидающих обновлений
 */
function removeTelegramWebhook() {
  const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/deleteWebhook`, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ drop_pending_updates: true }),
    muteHttpExceptions: true
  });
  Logger.log('deleteWebhook: ' + res.getContentText());
}

/**
 * Отправляет тестовое меню в Telegram
 */
function testTelegram() {
  if (!CONFIG.TG_CHAT_ID_BANQUETS) {
    Logger.log('⚠️ Не указан TG_CHAT_ID_BANQUETS.');
    return;
  }
  sendTelegramMessage(
    CONFIG.TG_CHAT_ID_BANQUETS,
    `✅ <b>Тест связи v${CONFIG.SCRIPT_VERSION}</b>\n\n` + getAdminMenuText(),
    getAdminMenuKeyboard()
  );
}

/**
 * Помощник для получения Chat ID (работает при выключенном Webhook)
 */
function findMyChatId() {
  const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/getUpdates`, {
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText() || '{}');
  if (!json.ok || !json.result || !json.result.length) {
    Logger.log('⚠️ Новых сообщений нет (или активен Webhook).');
    return;
  }
  json.result.forEach(function (upd) {
    const msg = upd.message || upd.channel_post || upd.my_chat_member;
    if (msg && msg.chat && msg.chat.id) {
      Logger.log(`Chat ID: ${msg.chat.id}`);
    }
  });
}

// ==================== ВХОДЯЩИЕ HTTP-ЗАПРОСЫ (GET / POST) ====================

/**
 * GET: Отдаёт сайту и VK Mini App закрытые даты, стоп-лист, афишу из ВК и расписание недели в JSON
 */
function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const booked = getClosedDatesDetails(ss).map(function (item) { return item.iso; });
    const stopList = getActiveStopListItems(ss).map(function (item) { return item.name; });
    const events = getActiveEventsForSite(ss);
    const weeklySchedule = getWeeklyScheduleForSite(ss);
    return buildJsonResponse({
      ok: true,
      version: CONFIG.SCRIPT_VERSION,
      booked: booked,
      busyDates: booked,
      stopList: stopList,
      events: events,
      weeklySchedule: weeklySchedule,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    return buildJsonResponse({
      ok: false,
      version: CONFIG.SCRIPT_VERSION,
      booked: [],
      busyDates: [],
      stopList: [],
      events: [],
      weeklySchedule: [],
      error: String(err)
    });
  }
}

/**
 * POST: Единая точка входа для Telegram Webhook, банкетных смет и отзывов.
 * ВАЖНО: Всегда возвращает HtmlService.createHtmlOutput('OK') — прямой
 * HTTP 200 OK БЕЗ 302-редиректа, чтобы Telegram не зацикливал нажатия кнопок.
 */
function doPost(e) {
  try {
    const rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '';
    if (!rawBody) {
      return buildTelegramOkResponse();
    }

    const data = JSON.parse(rawBody);

    // --- 1. СОБЫТИЯ ОТ TELEGRAM WEBHOOK (КНОПКИ И КОМАНДЫ БОТА) ---
    if (
      typeof data.update_id !== 'undefined' ||
      data.callback_query ||
      data.message ||
      data.edited_message ||
      data.channel_post ||
      data.my_chat_member
    ) {
      if (typeof data.update_id !== 'undefined' && isDuplicateUpdate(data.update_id)) {
        return buildTelegramOkResponse();
      }
      handleTelegramUpdate(data);
      return buildTelegramOkResponse();
    }

    // --- 2. ОБРАТНАЯ СВЯЗЬ (ОТЗЫВ 1–4★ С САЙТА / VK MINI APP) ---
    if (data.type === 'review') {
      handleWebsiteReview(data);
      return buildTelegramOkResponse();
    }

    // --- 3. БАНКЕТНАЯ СМЕТА (С САЙТА / VK MINI APP) ---
    if (data.type === 'banquet') {
      handleWebsiteBanquet(data);
      return buildTelegramOkResponse();
    }

    // --- 4. ПОДРОБНАЯ АНКЕТА МЕРОПРИЯТИЯ (25 ВОПРОСОВ + GEMINI AI) ---
    if (data.type === 'event_brief') {
      handleWebsiteEventBrief(data);
      return buildTelegramOkResponse();
    }

    return buildTelegramOkResponse();
  } catch (err) {
    Logger.log('doPost error: ' + err);
    return buildTelegramOkResponse();
  }
}

/**
 * Потокобезопасная проверка дубликатов Telegram update_id
 */
function isDuplicateUpdate(updateId) {
  const key = String(updateId);
  const cache = CacheService.getScriptCache();

  if (cache.get('tg_upd_' + key)) {
    return true;
  }

  const lock = LockService.getScriptLock();
  const hasLock = lock.tryLock(3500);
  try {
    if (cache.get('tg_upd_' + key)) {
      return true;
    }

    const props = PropertiesService.getScriptProperties();
    const rawList = props.getProperty('PROCESSED_TG_UPDATES') || '[]';
    let seen = [];
    try {
      seen = JSON.parse(rawList);
      if (!Array.isArray(seen)) seen = [];
    } catch (e) {
      seen = [];
    }

    if (seen.indexOf(key) !== -1) {
      cache.put('tg_upd_' + key, '1', 21600);
      return true;
    }

    cache.put('tg_upd_' + key, '1', 21600);
    seen.push(key);
    if (seen.length > 80) {
      seen = seen.slice(seen.length - 80);
    }
    props.setProperty('PROCESSED_TG_UPDATES', JSON.stringify(seen));
    return false;
  } catch (err) {
    Logger.log('isDuplicateUpdate error: ' + err);
    return false;
  } finally {
    if (hasLock) lock.releaseLock();
  }
}

/**
 * Защита от повторной записи одной и той же заявки или отзыва в течение 5 минут
 */
function isDuplicateSubmission(uniqueKey) {
  if (!uniqueKey) return false;
  const cacheKey = 'sub_' + String(uniqueKey).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60);
  const cache = CacheService.getScriptCache();
  if (cache.get(cacheKey)) {
    return true;
  }
  cache.put(cacheKey, '1', 300);
  return false;
}

// ==================== ОБРАБОТКА ЗАЯВОК И ОТЗЫВОВ С САЙТА ====================

function resolveSourceLabel(data) {
  if (data.sourceLabel) return String(data.sourceLabel);
  if (data.source === 'vk-banquet') return 'VK Mini App (Банкеты)';
  if (data.source === 'vk-menu' || data.source === 'vk_mini_app') return 'VK Mini App (Меню)';
  return 'Сайт волна-лаундж.рф';
}

function handleWebsiteReview(data) {
  const ratingNum = Math.max(1, Math.min(5, Math.round(Number(data.rating) || 0)));
  // Перехватываем только отзывы 4★ и ниже (5★ уходят напрямую на карты)
  if (ratingNum > 4 || ratingNum < 1) {
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const nowStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');
  const moscowTime = String(data.moscowTime || (nowStr + ' МСК')).trim();
  const reviewId = String(
    data.reviewId || ('#RV-' + Math.floor(1000 + Math.random() * 9000))
  ).trim();

  if (isDuplicateSubmission('rev_' + reviewId + '_' + ratingNum + '_' + String(data.comment || '').slice(0, 20))) {
    return;
  }

  const sheet = ss.getSheetByName(CONFIG.SHEETS.REVIEWS) || getOrCreateSheet(ss, CONFIG.SHEETS.REVIEWS, [
    'Дата', '№ Обращения', 'Источник', 'Оценка', 'Критерии', 'Комментарий гостя', 'Контакт / Стол', 'Статус'
  ]);

  const criteriaList = Array.isArray(data.criteria) ? data.criteria.filter(Boolean) : [];
  const criteriaText = criteriaList.length > 0
    ? criteriaList.join(', ')
    : (String(data.criteria || '').trim() || 'Не отмечены');
  const sourceLabel = resolveSourceLabel(data);
  const ratingLabel = String(data.ratingLabel || '').trim();
  const commentText = String(data.comment || '').trim();
  const contactText = String(data.contact || '').trim();

  sheet.appendRow([
    nowStr,
    reviewId,
    sourceLabel,
    `${ratingNum}/5`,
    criteriaText,
    commentText || '—',
    contactText || 'не указан',
    'Новое'
  ]);
  const rowNum = sheet.getLastRow();

  const stars = '⭐'.repeat(ratingNum) + '☆'.repeat(5 - ratingNum);
  const badge = ratingNum <= 2
    ? '🚨 СРОЧНЫЙ ПЕРЕХВАТ ОТЗЫВА (не ушёл на карты)'
    : '⚠️ ПЕРЕХВАЧЕН ОТЗЫВ (не ушёл на карты)';

  const tgText = [
    `<b>${badge} ${escapeTgHtml(reviewId)}</b>`,
    `Оценка: <b>${ratingNum}/5</b> ${stars}` + (ratingLabel ? ` — ${escapeTgHtml(ratingLabel)}` : ''),
    `🕒 Время: ${escapeTgHtml(moscowTime)}`,
    `📍 Источник: ${escapeTgHtml(sourceLabel)}`,
    '',
    `🔎 <b>Что можно улучшить:</b> ${escapeTgHtml(criteriaText)}`,
    `💬 <b>Комментарий:</b> ${escapeTgHtml(commentText || 'не указан')}`,
    `🪑 <b>Стол / контакт:</b> ${formatContactHtml(contactText || 'не указан')}`
  ].join('\n');

  const reviewKeyboard = buildReviewCardKeyboard(rowNum, 'Новое', contactText, 'm');

  const reviewChat = CONFIG.TG_CHAT_ID_REVIEWS || CONFIG.TG_CHAT_ID_BANQUETS;
  if (reviewChat) {
    sendTelegramMessage(reviewChat, tgText, reviewKeyboard);
  }
}

function handleWebsiteBanquet(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const nowStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');

  const leadsSheet = ss.getSheetByName(CONFIG.SHEETS.LEADS) || getOrCreateSheet(ss, CONFIG.SHEETS.LEADS, [
    'Дата заявки', '№ Заявки', 'Источник', 'Дата банкета', 'Начало', 'Повод',
    'Площадка', 'Гостей', 'Часов', 'Кухня', 'Итого (₽)', 'Имя гостя',
    'Телефон', 'Где ответить', 'Комментарий', 'Полная смета / Корзина', 'Статус'
  ]);

  const rawCode = data.code || data.leadId || ('#WL-' + Math.floor(1000 + Math.random() * 9000));
  const cleanLeadCode = String(rawCode).replace(/[^A-Za-z0-9#-]/g, '').slice(0, 14) || '#WL';

  if (isDuplicateSubmission('bnq_' + cleanLeadCode)) {
    return;
  }

  const sourceLabel = resolveSourceLabel(data);
  const venueLabel = data.formatLabel
    ? String(data.formatLabel)
    : (data.format === 'full' ? 'Всё здание (2 этажа)' : 'Второй этаж');

  const kitchenLabel = data.kitchenSummary
    ? String(data.kitchenSummary)
    : (data.kitchenMode === 'custom'
      ? `Собранное меню (${Number(data.customItemsCount || 0)} порц.)`
      : `Тариф: ${mapTariffName(data.tariff)}`);

  const isoDate = normalizeDateToIso(data.dateIso || data.date);
  const ruDate = isoDate ? formatIsoToRu(isoDate) : (String(data.date || '').trim() || 'не выбрана');

  const guests = Number(data.guests || 0) || '—';
  const hours = Number(data.hours || 6);
  const startTime = String(data.startTime || '—');
  const occasion = String(data.occasion || '—');

  const rentCost = Number(data.rentCost || 0);
  const baseRent = Number(data.baseRent || 0);
  const extraHours = Number(data.extraHours || 0);
  const extraRent = Number(data.extraRent || 0);
  const kitchenCost = Number(data.kitchenCost || 0);
  const totalCost = Number(data.totalCost != null ? data.totalCost : (data.total || 0));
  const perGuestCost = Number(data.perGuestCost || (Number(guests) > 0 ? Math.round(totalCost / Number(guests)) : 0));
  const prepay = Number(data.prepay || Math.round(rentCost * 0.5));

  const guestName = String(data.name || data.guestName || '').trim();
  const guestContact = String(data.contact || data.phone || '').trim();
  const wishes = String(data.wishes || data.comment || '').trim();
  const channel = String(data.channel || (guestContact ? 'По указанному контакту' : 'Напишет сам (ТГ/ВК/Звонок)'));

  // Состав выбранных блюд
  let dishesLinesText = '';
  if (Array.isArray(data.items) && data.items.length > 0) {
    dishesLinesText = data.items
      .map(function (item, idx) {
        const w = item.weight ? ` (${item.weight})` : '';
        return `${idx + 1}. ${item.name}${w} × ${item.quantity} — ${formatRub(item.total)}`;
      })
      .join('\n');
  } else if (data.itemsText) {
    dishesLinesText = String(data.itemsText);
  }

  const fullEstimateForSheet = String(data.text || data.shortSummary || dishesLinesText || '').trim();

  let isAutoClosed = false;
  if (CONFIG.AUTO_CLOSE_ON_SUBMIT && isoDate) {
    upsertBookedDate(ss, isoDate, 'Занято', `${cleanLeadCode} • ${occasion}`, `Автобронь (${sourceLabel})`);
    isAutoClosed = true;
  }

  const initialStatus = isAutoClosed ? 'Подтверждено' : 'Новая';

  // Запись строго в 17 столбцов листа «Заявки»
  leadsSheet.appendRow([
    nowStr,
    cleanLeadCode,
    sourceLabel,
    ruDate,
    startTime,
    occasion,
    venueLabel,
    guests,
    hours,
    kitchenLabel,
    totalCost,
    guestName || 'Не указано',
    guestContact || '—',
    channel,
    wishes,
    fullEstimateForSheet,
    initialStatus
  ]);
  const leadRowNum = leadsSheet.getLastRow();

  const isQuickEstimate = String(data.funnel_mode || '').trim() === 'quick_estimate';
  const pendingList = Array.isArray(data.pending_clarification)
    ? data.pending_clarification
        .map(function (item) { return String(item || '').trim(); })
        .filter(Boolean)
    : [];

  const statusHeader = isQuickEstimate
    ? `⚡ <b>БЫСТРЫЙ ЗАПРОС (30 СЕК) ${escapeTgHtml(cleanLeadCode)}</b>`
    : (isAutoClosed
      ? `🔒 <b>ДАТА ${escapeTgHtml(ruDate)} ЗАКРЫТА • СМЕТА ${escapeTgHtml(cleanLeadCode)}</b>`
      : `🎉 <b>НОВАЯ СМЕТА ${escapeTgHtml(cleanLeadCode)}</b>`);

  const rentBreakdown = extraHours > 0
    ? `${formatRub(rentCost)} (база 6 ч: ${formatRub(baseRent)} + продление ${extraHours} ч: ${formatRub(extraRent)})`
    : `${formatRub(rentCost)} (${hours} ч)`;

  const tgLines = isQuickEstimate
    ? [
        statusHeader,
        `<i>Режим: Узнать стоимость и свободную дату (без PDF) · ${nowStr} МСК</i>`,
        `Источник: ${escapeTgHtml(sourceLabel)}`,
        '',
        `📅 <b>Дата:</b> ${escapeTgHtml(ruDate)}`,
        `👥 <b>Гостей:</b> ~${escapeTgHtml(guests)} чел. (${escapeTgHtml(String(data.guestsRangeLabel || '—'))})`,
        `🎈 <b>Повод:</b> ${escapeTgHtml(occasion)} (строго 18+)`,
        `🏛 <b>Ориентир площадки:</b> ${escapeTgHtml(venueLabel)} — от <b>${formatRub(rentCost)}</b> / 6 ч`,
        `💰 <b>Ориентир с кухней:</b> ~<b>${formatRub(totalCost)}</b> · Предоплата: <b>${formatRub(prepay)}</b>`
      ]
    : [
        statusHeader,
        `Источник: ${escapeTgHtml(sourceLabel)} • ${nowStr} МСК`,
        '',
        `📅 <b>Дата:</b> ${escapeTgHtml(ruDate)} (начало в ${escapeTgHtml(startTime)})`,
        `🎈 <b>Повод:</b> ${escapeTgHtml(occasion)}`,
        `🏛 <b>Площадка:</b> ${escapeTgHtml(venueLabel)} (${escapeTgHtml(hours)} ч)`,
        `👥 <b>Гостей:</b> ${escapeTgHtml(guests)} чел.`,
        '',
        `🔑 <b>Аренда:</b> ${escapeTgHtml(rentBreakdown)}`,
        `🍽 <b>Кухня (${escapeTgHtml(kitchenLabel)}):</b> ${formatRub(kitchenCost)}`,
        `💰 <b>ИТОГО ПО СМЕТЕ: ${formatRub(totalCost)}</b> (~${formatRub(perGuestCost)} / гость)`,
        `🔐 <b>Предоплата 50% от аренды:</b> ${formatRub(prepay)}`
      ];

  if (guestName || guestContact || wishes || channel) {
    tgLines.push('');
    if (guestName) tgLines.push(`👤 <b>Имя:</b> ${escapeTgHtml(guestName)}`);
    if (guestContact) tgLines.push(`📞 <b>Контакт:</b> ${formatContactHtml(guestContact)}`);
    if (channel && isQuickEstimate) tgLines.push(`💬 <b>Ответить в:</b> ${escapeTgHtml(channel)}`);
    if (wishes && !isQuickEstimate) tgLines.push(`📝 <b>Пожелания:</b> ${escapeTgHtml(wishes)}`);
  }

  if (pendingList.length > 0) {
    tgLines.push('');
    tgLines.push('⚠️ <b>ДОУТОЧНИТЬ У ЗАКАЗЧИКА:</b>');
    pendingList.slice(0, 8).forEach(function (item) {
      tgLines.push(`• ${escapeTgHtml(item)}`);
    });
  }

  if (dishesLinesText && !isQuickEstimate) {
    tgLines.push('');
    tgLines.push('<b>Состав меню:</b>');
    tgLines.push(`<pre>${escapeTgHtml(dishesLinesText)}</pre>`);
  }

  const leadKeyboard = buildLeadCardKeyboard({
    rowNum: leadRowNum,
    isoDate: isoDate,
    ruDate: ruDate,
    isDateClosed: isAutoClosed,
    status: initialStatus,
    contact: guestContact
  }, 'm');

  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendLongTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, tgLines.join('\n'), leadKeyboard);
  }
}

// ==================== ОБРАБОТКА КОМАНД И КНОПОК TELEGRAM ====================

function handleTelegramUpdate(update) {
  const allowedChat = String(CONFIG.TG_CHAT_ID_BANQUETS || '').trim();

  if (update.callback_query) {
    handleCallbackQuery(update.callback_query, allowedChat);
    return;
  }

  if (update.message && update.message.text) {
    const msgAgeSec = Math.floor(Date.now() / 1000) - Number(update.message.date || 0);
    if (update.message.date && msgAgeSec > 180) {
      return;
    }
    handleTextMessage(update.message, allowedChat);
  }
}

function handleCallbackQuery(cb, allowedChat) {
  const chatId = String(cb.message && cb.message.chat ? cb.message.chat.id : '');
  const msgId = cb.message ? cb.message.message_id : null;

  if (allowedChat && chatId !== allowedChat) {
    answerCallbackQuery(cb.id, 'Нет прав на управление.');
    return;
  }

  const parts = String(cb.data || '').split('|');
  const action = parts[0];

  if (action === 'adm' && parts[1] === 'noop') {
    answerCallbackQuery(cb.id, '');
    return;
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // --- 1. ПУЛЬТ УПРАВЛЕНИЯ И КАЛЕНДАРЬ (adm|...) ---
  if (action === 'adm') {
    const sub = parts[1];

    if (sub === 'menu') {
      answerCallbackQuery(cb.id, '');
      updateOrSendMessage(chatId, msgId, getAdminMenuText(), getAdminMenuKeyboard(ss));
      return;
    }

    if (sub === 'cal' || sub === 'cal_new') {
      const now = new Date();
      let year = now.getFullYear();
      let month = now.getMonth();
      if (parts[2] && /^\d{4}-\d{2}$/.test(parts[2])) {
        const ym = parts[2].split('-');
        year = Number(ym[0]);
        month = Number(ym[1]) - 1;
      }
      answerCallbackQuery(cb.id, '');
      const closedSet = getClosedDatesSet(ss);
      const calText = getCalendarHeaderText();
      const calKb = buildTelegramCalendarKeyboard(closedSet, year, month);

      if (sub === 'cal_new') {
        sendTelegramMessage(chatId, calText, calKb);
      } else {
        updateOrSendMessage(chatId, msgId, calText, calKb);
      }
      return;
    }

    if (sub === 'tgl') {
      const isoDate = normalizeDateToIso(parts[2]);
      const ym = parts[3] || '';
      if (!isoDate) {
        answerCallbackQuery(cb.id, 'Некорректная дата');
        return;
      }

      const closedSet = getClosedDatesSet(ss);
      const ruDate = formatIsoToRu(isoDate);

      if (closedSet.has(isoDate)) {
        upsertBookedDate(ss, isoDate, 'Свободно', '', 'Открыто из календаря ТГ');
        closedSet.delete(isoDate);
        answerCallbackQuery(cb.id, `🔓 ${ruDate} — дата ОТКРЫТА`);
      } else {
        upsertBookedDate(ss, isoDate, 'Занято', 'Закрыто вручную (мероприятие)', 'Закрыто из календаря ТГ');
        closedSet.add(isoDate);
        answerCallbackQuery(cb.id, `🔒 ${ruDate} — дата ЗАКРЫТА`);
      }

      const ymParts = (ym || isoDate.slice(0, 7)).split('-');
      editTelegramMessageMarkup(
        chatId,
        msgId,
        buildTelegramCalendarKeyboard(closedSet, Number(ymParts[0]), Number(ymParts[1]) - 1)
      );
      return;
    }

    if (sub === 'list') {
      answerCallbackQuery(cb.id, '');
      const rows = getClosedDatesDetails(ss);
      const text = rows.length
        ? `🔒 <b>Закрытые даты (${rows.length}):</b>\n\n` +
          rows.map(function (r) { return `• <b>${r.ru}</b> — ${escapeTgHtml(r.info || 'Занято')}`; }).join('\n')
        : '✅ Сейчас все даты свободны — закрытых окон нет.';
      updateOrSendMessage(chatId, msgId, text, {
        inline_keyboard: [
          [{ text: '🗓 Изменить в календаре', callback_data: 'adm|cal' }],
          [{ text: '◀ В главное меню', callback_data: 'adm|menu' }]
        ]
      });
      return;
    }

    if (sub === 'leads') {
      answerCallbackQuery(cb.id, '');
      renderRecentLeadsScreen(ss, chatId, msgId);
      return;
    }

    if (sub === 'briefs') {
      answerCallbackQuery(cb.id, '');
      renderEventBriefsListScreen(ss, chatId, msgId);
      return;
    }

    if (sub === 'digest') {
      answerCallbackQuery(cb.id, '');
      const digest = buildMorningDigestPayload(ss);
      updateOrSendMessage(chatId, msgId, digest.text, digest.keyboard);
      return;
    }

    if (sub === 'status') {
      answerCallbackQuery(cb.id, '');
      updateOrSendMessage(chatId, msgId, buildDiagnosticReport(), {
        inline_keyboard: [
          [{ text: '🔄 Обновить статус', callback_data: 'adm|status' }],
          [{ text: '◀ В главное меню', callback_data: 'adm|menu' }]
        ]
      });
      return;
    }

    answerCallbackQuery(cb.id, '');
    return;
  }

  // --- 1.5. АНКЕТЫ МЕРОПРИЯТИЙ, ИИ-БРИФ И КАЛЕНДАРЬ (brief|...) ---
  if (action === 'brief') {
    handleEventBriefCallback(cb, ss, chatId, msgId, parts);
    return;
  }

  // --- 2. CRM ОТЗЫВОВ 1–4★ (rev|...) ---
  if (action === 'rev') {
    const sub = parts[1];

    if (sub === 'open' || sub === 'all') {
      answerCallbackQuery(cb.id, '');
      renderReviewsListScreen(ss, chatId, msgId, sub === 'open');
      return;
    }

    if (sub === 'view') {
      const rowNum = Number(parts[2] || 0);
      const rev = getReviewByRow(ss, rowNum);
      if (!rev) {
        answerCallbackQuery(cb.id, 'Отзыв не найден в таблице.');
        return;
      }
      answerCallbackQuery(cb.id, '');
      updateOrSendMessage(
        chatId,
        msgId,
        formatReviewCardText(rev),
        buildReviewCardKeyboard(rev.rowNum, rev.status, rev.contact, 'l')
      );
      return;
    }

    if (sub === 'st') {
      const rowNum = Number(parts[2] || 0);
      const stKey = parts[3] || '';
      const ctx = parts[4] || 'm';
      const newStatus = REVIEW_STATUS_MAP[stKey];
      if (!rowNum || !newStatus) {
        answerCallbackQuery(cb.id, 'Неизвестный статус.');
        return;
      }

      const rev = updateReviewStatusByRow(ss, rowNum, newStatus);
      if (!rev) {
        answerCallbackQuery(cb.id, 'Не удалось найти строку отзыва.');
        return;
      }

      answerCallbackQuery(cb.id, `Статус: ${newStatus}`);
      const updatedKb = buildReviewCardKeyboard(rev.rowNum, newStatus, rev.contact, ctx);
      if (ctx === 'l') {
        updateOrSendMessage(chatId, msgId, formatReviewCardText(rev), updatedKb);
      } else {
        editTelegramMessageMarkup(chatId, msgId, updatedKb);
      }
      return;
    }

    answerCallbackQuery(cb.id, '');
    return;
  }

  // --- 3. CRM БАНКЕТНЫХ ЗАЯВОК (lead|...) ---
  if (action === 'lead') {
    const sub = parts[1];

    if (sub === 'view') {
      const rowNum = Number(parts[2] || 0);
      const lead = getLeadByRow(ss, rowNum);
      if (!lead) {
        answerCallbackQuery(cb.id, 'Заявка не найдена в таблице.');
        return;
      }
      answerCallbackQuery(cb.id, '');
      const closedSet = getClosedDatesSet(ss);
      const isDateClosed = Boolean(lead.isoDate && closedSet.has(lead.isoDate));
      updateOrSendMessage(
        chatId,
        msgId,
        formatLeadCardText(lead, isDateClosed),
        buildLeadCardKeyboard({
          rowNum: lead.rowNum,
          isoDate: lead.isoDate,
          ruDate: lead.ruDate,
          isDateClosed: isDateClosed,
          status: lead.status,
          contact: lead.contact
        }, 'l')
      );
      return;
    }

    if (sub === 'st') {
      const rowNum = Number(parts[2] || 0);
      const stKey = parts[3] || '';
      const ctx = parts[4] || 'm';
      const newStatus = LEAD_STATUS_MAP[stKey];
      if (!rowNum || !newStatus) {
        answerCallbackQuery(cb.id, 'Неизвестный статус.');
        return;
      }

      const lead = updateLeadStatusByRow(ss, rowNum, newStatus);
      if (!lead) {
        answerCallbackQuery(cb.id, 'Заявка не найдена.');
        return;
      }

      // При нажатии «💳 Предоплата» автоматически закрываем дату в календаре, чтобы избежать двойной брони
      let extraToast = '';
      if (stKey === 'prep' && lead.isoDate) {
        upsertBookedDate(
          ss,
          lead.isoDate,
          'Занято',
          `Предоплата ${lead.code} • ${lead.occasion}`,
          'Статус «Предоплата» из Telegram'
        );
        extraToast = ` • дата ${lead.ruDate} закрыта`;
      }

      const closedSet = getClosedDatesSet(ss);
      const isDateClosed = Boolean(lead.isoDate && closedSet.has(lead.isoDate));

      answerCallbackQuery(cb.id, `Статус: ${newStatus}${extraToast}`);
      const updatedKb = buildLeadCardKeyboard({
        rowNum: lead.rowNum,
        isoDate: lead.isoDate,
        ruDate: lead.ruDate,
        isDateClosed: isDateClosed,
        status: newStatus,
        contact: lead.contact
      }, ctx);

      if (ctx === 'l') {
        updateOrSendMessage(chatId, msgId, formatLeadCardText(lead, isDateClosed), updatedKb);
      } else {
        editTelegramMessageMarkup(chatId, msgId, updatedKb);
      }
      return;
    }

    if (sub === 'tgl') {
      const rowNum = Number(parts[2] || 0);
      const ctx = parts[3] || 'm';
      const lead = getLeadByRow(ss, rowNum);
      if (!lead || !lead.isoDate) {
        answerCallbackQuery(cb.id, 'У заявки не указана дата.');
        return;
      }

      const closedSet = getClosedDatesSet(ss);
      const currentlyClosed = closedSet.has(lead.isoDate);
      let nextClosed = false;
      let nextStatus = lead.status;

      if (currentlyClosed) {
        upsertBookedDate(ss, lead.isoDate, 'Свободно', `Снято ${lead.code}`, 'Открыто из карточки заявки ТГ');
        nextClosed = false;
        if (lead.status === 'Подтверждено') {
          updateLeadStatusByRow(ss, rowNum, 'Отмена');
          nextStatus = 'Отмена';
        }
        answerCallbackQuery(cb.id, `🔓 Дата ${lead.ruDate} открыта!`);
      } else {
        upsertBookedDate(ss, lead.isoDate, 'Занято', `${lead.code} • ${lead.occasion}`, 'Закрыто из карточки заявки ТГ');
        nextClosed = true;
        if (lead.status === 'Новая' || lead.status === 'В работе' || lead.status === 'Отмена') {
          updateLeadStatusByRow(ss, rowNum, 'Подтверждено');
          nextStatus = 'Подтверждено';
        }
        answerCallbackQuery(cb.id, `🔒 Дата ${lead.ruDate} закрыта!`);
      }

      lead.status = nextStatus;
      const updatedKb = buildLeadCardKeyboard({
        rowNum: lead.rowNum,
        isoDate: lead.isoDate,
        ruDate: lead.ruDate,
        isDateClosed: nextClosed,
        status: nextStatus,
        contact: lead.contact
      }, ctx);

      if (ctx === 'l') {
        updateOrSendMessage(chatId, msgId, formatLeadCardText(lead, nextClosed), updatedKb);
      } else {
        editTelegramMessageMarkup(chatId, msgId, updatedKb);
      }
      return;
    }

    answerCallbackQuery(cb.id, '');
    return;
  }

  // --- 4. СТОП-ЛИСТ (stp|...) ---
  if (action === 'stp') {
    const sub = parts[1];

    if (sub === 'list') {
      answerCallbackQuery(cb.id, '');
      renderStopListScreen(ss, chatId, msgId, false);
      return;
    }

    if (sub === 'rm') {
      const rowNum = Number(parts[2] || 0);
      const removedName = removeStopItemByRow(ss, rowNum);
      answerCallbackQuery(cb.id, removedName ? `✅ Возвращено: ${removedName}` : 'Позиция уже снята');
      renderStopListScreen(ss, chatId, msgId, false);
      return;
    }

    if (sub === 'clr') {
      answerCallbackQuery(cb.id, 'Подтвердите очистку');
      renderStopListScreen(ss, chatId, msgId, true);
      return;
    }

    if (sub === 'clr_ok') {
      const clearedCount = clearAllStopList(ss);
      answerCallbackQuery(cb.id, `🧹 Стоп-лист очищен (${clearedCount} поз.)`);
      renderStopListScreen(ss, chatId, msgId, false);
      return;
    }

    answerCallbackQuery(cb.id, '');
    return;
  }

  // --- 4.5. АФИША ИЗ ВК И ТЕКСТЫ ДЛЯ КАРТ (afi|...) ---
  if (action === 'afi') {
    const sub = parts[1];

    if (sub === 'list') {
      answerCallbackQuery(cb.id, '');
      renderAfishaScreen(ss, chatId, msgId);
      return;
    }

    if (sub === 'sync') {
      answerCallbackQuery(cb.id, '🔄 Загружаю посты из ВК...');
      const syncRes = syncVkAfisha({ notifyNew: false });
      const notice = syncRes.ok
        ? `✅ ВК проверен: всего в афише ${syncRes.activeCount}, новых ${syncRes.addedCount}.`
        : `⚠️ Ошибка ВК: ${syncRes.error}`;
      renderAfishaScreen(ss, chatId, msgId, notice);
      return;
    }

    if (sub === 'maps') {
      const rowNum = Number(parts[2] || 0);
      const ev = getEventByRow(ss, rowNum);
      if (!ev) {
        answerCallbackQuery(cb.id, 'Событие не найдено в таблице.');
        return;
      }
      answerCallbackQuery(cb.id, '📍 Готовый текст для Карт отправлен');
      sendTelegramMessage(
        chatId,
        buildMapsSnippetHtml(ev),
        {
          inline_keyboard: [
            [{ text: '↗ Открыть пост в ВК', url: ev.vkPostUrl }],
            [{ text: '🎉 К списку афиши', callback_data: 'afi|list' }]
          ]
        }
      );
      return;
    }

    if (sub === 'hide') {
      const rowNum = Number(parts[2] || 0);
      const hiddenTitle = setEventStatusByRow(ss, rowNum, 'Скрыто');
      answerCallbackQuery(cb.id, hiddenTitle ? `🙈 Скрыто: ${truncateText(hiddenTitle, 32)}` : 'Событие не найдено');
      renderAfishaScreen(ss, chatId, msgId);
      return;
    }

    answerCallbackQuery(cb.id, '');
    return;
  }

  // --- 5. ОБРАТНАЯ СОВМЕСТИМОСТЬ СО СТАРЫМИ КАРТОЧКАМИ v2.5/v2.8 (close| / open|) ---
  const isoDate = normalizeDateToIso(parts[1]);
  const leadCode = parts[2] || '';
  const ruDate = formatIsoToRu(isoDate);
  if (!isoDate) {
    answerCallbackQuery(cb.id, 'Некорректная дата.');
    return;
  }

  if (action === 'close') {
    upsertBookedDate(ss, isoDate, 'Занято', leadCode ? `Заявка ${leadCode}` : 'Банкет', 'Закрыто из Telegram');
    if (leadCode) updateLeadStatusByCode(ss, leadCode, 'Подтверждено');
    answerCallbackQuery(cb.id, `🔒 Дата ${ruDate} закрыта!`);
    editTelegramMessageMarkup(chatId, msgId, {
      inline_keyboard: [
        [{ text: `🔓 Освободить дату ${ruDate}`, callback_data: `open|${isoDate}|${leadCode}` }],
        [{ text: '🗓 Открыть календарь управления', callback_data: 'adm|cal_new' }]
      ]
    });
  } else if (action === 'open') {
    upsertBookedDate(ss, isoDate, 'Свободно', leadCode ? `Снято ${leadCode}` : '', 'Открыто из Telegram');
    if (leadCode) updateLeadStatusByCode(ss, leadCode, 'Отмена');
    answerCallbackQuery(cb.id, `🔓 Дата ${ruDate} снова открыта!`);
    editTelegramMessageMarkup(chatId, msgId, {
      inline_keyboard: [
        [{ text: `🔒 Закрыть дату ${ruDate}`, callback_data: `close|${isoDate}|${leadCode}` }],
        [{ text: '🗓 Открыть календарь управления', callback_data: 'adm|cal_new' }]
      ]
    });
  } else {
    answerCallbackQuery(cb.id, '');
  }
}

function handleTextMessage(msg, allowedChat) {
  const chatId = String(msg.chat.id);
  if (allowedChat && chatId !== allowedChat) return;

  const text = String(msg.text || '').trim();
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  if (/^\/(start|menu)\b/i.test(text)) {
    sendTelegramMessage(chatId, getAdminMenuText(), getAdminMenuKeyboard(ss));
    return;
  }

  if (/^\/reviews\b/i.test(text)) {
    renderReviewsListScreen(ss, chatId, null, true);
    return;
  }

  if (/^\/digest\b/i.test(text)) {
    const digest = buildMorningDigestPayload(ss);
    sendTelegramMessage(chatId, digest.text, digest.keyboard);
    return;
  }

  if (/^\/stoplist\b/i.test(text)) {
    renderStopListScreen(ss, chatId, null, false);
    return;
  }

  if (/^\/afisha\b/i.test(text)) {
    renderAfishaScreen(ss, chatId, null);
    return;
  }

  if (/^\/briefs\b/i.test(text)) {
    renderEventBriefsListScreen(ss, chatId, null);
    return;
  }

  if (/^\/sync_vk\b/i.test(text)) {
    const syncRes = syncVkAfisha({ notifyNew: false });
    const notice = syncRes.ok
      ? `✅ Синхронизация с ВК завершена: активных событий — <b>${syncRes.activeCount}</b>, новых — <b>${syncRes.addedCount}</b>.`
      : `⚠️ Не удалось загрузить посты из ВК: <code>${escapeTgHtml(syncRes.error)}</code>`;
    renderAfishaScreen(ss, chatId, null, notice);
    return;
  }

  if (/^\/stop\b/i.test(text)) {
    const rawArg = text.replace(/^\/stop(?:@\S+)?\s*/i, '').trim();
    if (!rawArg) {
      sendTelegramMessage(
        chatId,
        'Укажите позицию, которую нужно поставить в стоп:\n' +
        '• <code>/stop Том ям</code>\n' +
        '• <code>/stop Малиновый микс — закончился табак</code>',
        { inline_keyboard: [[{ text: '🚫 Открыть стоп-лист', callback_data: 'stp|list' }]] }
      );
      return;
    }

    let itemName = rawArg;
    let itemComment = '';
    const sepMatch = rawArg.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    if (sepMatch) {
      itemName = sepMatch[1].trim();
      itemComment = sepMatch[2].trim();
    }

    addStopListItem(ss, itemName, itemComment);
    sendTelegramMessage(
      chatId,
      `🚫 <b>Добавлено в стоп-лист:</b> ${escapeTgHtml(itemName)}` +
      (itemComment ? `\nКомментарий: <i>${escapeTgHtml(itemComment)}</i>` : ''),
      {
        inline_keyboard: [
          [{ text: '🚫 Открыть весь стоп-лист', callback_data: 'stp|list' }],
          [{ text: '◀ В главное меню', callback_data: 'adm|menu' }]
        ]
      }
    );
    return;
  }

  if (/^\/unstop\b/i.test(text)) {
    const rawArg = text.replace(/^\/unstop(?:@\S+)?\s*/i, '').trim();
    if (!rawArg) {
      sendTelegramMessage(
        chatId,
        'Укажите название позиции для возврата в наличие:\n<code>/unstop Том ям</code>',
        { inline_keyboard: [[{ text: '🚫 Открыть стоп-лист', callback_data: 'stp|list' }]] }
      );
      return;
    }

    const removed = removeStopItemByName(ss, rawArg);
    if (removed) {
      sendTelegramMessage(
        chatId,
        `✅ <b>Возвращено в наличие:</b> ${escapeTgHtml(removed)}`,
        {
          inline_keyboard: [
            [{ text: '🚫 Открыть стоп-лист', callback_data: 'stp|list' }],
            [{ text: '◀ В главное меню', callback_data: 'adm|menu' }]
          ]
        }
      );
    } else {
      sendTelegramMessage(
        chatId,
        `ℹ️ Позиция «${escapeTgHtml(rawArg)}» не найдена в активном стоп-листе.`,
        { inline_keyboard: [[{ text: '🚫 Посмотреть стоп-лист', callback_data: 'stp|list' }]] }
      );
    }
    return;
  }

  if (/^\/close\b/i.test(text)) {
    const rest = text.replace(/^\/close(?:@\S+)?\s*/i, '').trim();
    const m = rest.match(/^(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})(?:\s+(.*))?$/);
    if (!m) {
      sendTelegramMessage(
        chatId,
        'Укажите дату и повод:\n<code>/close 18.12.2026 Тусовка / ДР</code>',
        getAdminMenuKeyboard(ss)
      );
      return;
    }
    const iso = normalizeDateToIso(m[1]);
    const note = (m[2] || 'Ручная бронь').trim();
    upsertBookedDate(ss, iso, 'Занято', note, 'Команда /close');
    sendTelegramMessage(
      chatId,
      `🔒 <b>Дата ${formatIsoToRu(iso)} закрыта!</b>\nПометка: ${escapeTgHtml(note)}`,
      getAdminMenuKeyboard(ss)
    );
    return;
  }

  if (/^\/open\b/i.test(text)) {
    const arg = text.replace(/^\/open(?:@\S+)?\s*/i, '').trim();
    const iso = normalizeDateToIso(arg);
    if (!iso) {
      sendTelegramMessage(
        chatId,
        'Укажите дату:\n<code>/open 18.12.2026</code>',
        getAdminMenuKeyboard(ss)
      );
      return;
    }
    upsertBookedDate(ss, iso, 'Свободно', '', 'Команда /open');
    sendTelegramMessage(
      chatId,
      `🔓 <b>Дата ${formatIsoToRu(iso)} снова открыта</b> для бронирования.`,
      getAdminMenuKeyboard(ss)
    );
    return;
  }

  if (/^\/dates\b/i.test(text)) {
    const rows = getClosedDatesDetails(ss);
    const out = rows.length
      ? `🔒 <b>Закрытые даты (${rows.length}):</b>\n\n` +
        rows.map(function (r) { return `• <b>${r.ru}</b> — ${escapeTgHtml(r.info || 'Занято')}`; }).join('\n')
      : '✅ Закрытых дат сейчас нет.';
    sendTelegramMessage(chatId, out, getAdminMenuKeyboard(ss));
    return;
  }

  sendTelegramMessage(chatId, getAdminMenuText(), getAdminMenuKeyboard(ss));
}

// ==================== ЭКРАНЫ И КЛАВИАТУРЫ TELEGRAM ====================

function getAdminMenuText() {
  return [
    `🌊 <b>Пульт управления «Волна Лаундж» (v${CONFIG.SCRIPT_VERSION})</b>`,
    '',
    'Выберите раздел кнопками ниже или используйте быстрые команды:',
    '• <code>/briefs</code> — анкеты мероприятий и ИИ-брифы для команды',
    '• <code>/afisha</code> • <code>/sync_vk</code> — афиша из ВК и тексты для Карт',
    '• <code>/stop Том ям</code> — добавить позицию в стоп-лист',
    '• <code>/unstop Том ям</code> — вернуть в наличие',
    '• <code>/close 18.12.2026 ДР</code> — закрыть дату с пометкой',
    '• <code>/reviews</code> • <code>/digest</code> • <code>/dates</code>'
  ].join('\n');
}

function getAdminMenuKeyboard(ssInput) {
  let openRevCount = 0;
  let stopCount = 0;
  let afishaCount = 0;
  let openBriefsCount = 0;
  try {
    const ss = ssInput || SpreadsheetApp.getActiveSpreadsheet();
    openRevCount = getReviewsList(ss, true).length;
    stopCount = getActiveStopListItems(ss).length;
    afishaCount = getActiveEventsForSite(ss).length;
    openBriefsCount = getEventBriefsList(ss, true).length;
  } catch (e) {}

  const revBtnText = openRevCount > 0 ? `⚠️ Отзывы (${openRevCount} нов.)` : '⚠️ Отзывы 1–4★';
  const stopBtnText = stopCount > 0 ? `🚫 Стоп-лист (${stopCount})` : '🚫 Стоп-лист';
  const afishaBtnText = afishaCount > 0 ? `🎉 Афиша из ВК (${afishaCount})` : '🎉 Афиша из ВК';
  const briefsBtnText = openBriefsCount > 0 ? `📝 Анкеты мероприятий (${openBriefsCount})` : '📝 Анкеты мероприятий';

  return {
    inline_keyboard: [
      [{ text: '🗓 Календарь (закрыть / открыть дату)', callback_data: 'adm|cal' }],
      [{ text: briefsBtnText, callback_data: 'adm|briefs' }],
      [
        { text: revBtnText, callback_data: 'rev|open' },
        { text: stopBtnText, callback_data: 'stp|list' }
      ],
      [
        { text: afishaBtnText, callback_data: 'afi|list' },
        { text: '📋 Последние 5 смет', callback_data: 'adm|leads' }
      ],
      [
        { text: '🔒 Закрытые даты', callback_data: 'adm|list' },
        { text: '☀️ Сводка дня', callback_data: 'adm|digest' }
      ],
      [
        { text: '⚙️ Статус бота', callback_data: 'adm|status' }
      ]
    ]
  };
}

function renderReviewsListScreen(ss, chatId, msgId, onlyOpen) {
  const list = getReviewsList(ss, onlyOpen);
  const shown = onlyOpen ? list.slice(0, 8) : list.slice(0, 5);

  const title = onlyOpen
    ? `⚠️ <b>Неразобранные отзывы 1–4★ (${list.length}):</b>`
    : `📋 <b>Последние 5 перехваченных отзывов:</b>`;

  const lines = [title, ''];
  if (shown.length === 0) {
    lines.push(onlyOpen
      ? '✅ Все обращения 1–4★ уже разобраны — висящих жалоб нет!'
      : 'Отзывов в таблице пока нет.');
  } else {
    shown.forEach(function (r) {
      const snippet = r.comment && r.comment !== '—'
        ? `\n   <i>«${escapeTgHtml(truncateText(r.comment, 80))}»</i>`
        : '';
      lines.push(
        `• <b>${escapeTgHtml(r.code)}</b> | ⭐ ${escapeTgHtml(r.rating)} | ${escapeTgHtml(r.date)} | <b>[${escapeTgHtml(r.status)}]</b>` +
        snippet
      );
    });
    lines.push('');
    lines.push('Нажмите на обращение ниже, чтобы открыть карточку и сменить статус:');
  }

  const kbRows = [];
  // Кнопки быстрого открытия карточек по 2 в ряд
  for (let i = 0; i < shown.length; i += 2) {
    const row = [];
    for (let j = i; j < Math.min(i + 2, shown.length); j++) {
      const item = shown[j];
      row.push({
        text: `${item.code} (${item.rating})`,
        callback_data: `rev|view|${item.rowNum}`
      });
    }
    kbRows.push(row);
  }

  kbRows.push([
    onlyOpen
      ? { text: '📋 Все последние 5 отзывов', callback_data: 'rev|all' }
      : { text: '⚠️ Только неразобранные', callback_data: 'rev|open' }
  ]);
  kbRows.push([{ text: '◀ В главное меню', callback_data: 'adm|menu' }]);

  updateOrSendMessage(chatId, msgId, lines.join('\n'), { inline_keyboard: kbRows });
}

function formatReviewCardText(rev) {
  return [
    `⚠️ <b>Обращение ${escapeTgHtml(rev.code)}</b>`,
    `• Статус: <b>${escapeTgHtml(rev.status)}</b>`,
    `• Оценка: <b>${escapeTgHtml(rev.rating)}</b>`,
    `• Дата: ${escapeTgHtml(rev.date)}`,
    `• Источник: ${escapeTgHtml(rev.source)}`,
    '',
    `🔎 <b>Критерии:</b> ${escapeTgHtml(rev.criteria)}`,
    `💬 <b>Комментарий:</b> ${escapeTgHtml(rev.comment)}`,
    `🪑 <b>Стол / контакт:</b> ${formatContactHtml(rev.contact)}`
  ].join('\n');
}

function buildReviewCardKeyboard(rowNum, currentStatus, contact, ctx) {
  const mark = function (st) { return currentStatus === st ? '✓ ' : ''; };
  const rows = [
    [
      { text: `${mark('Связались с гостем')}📞 Связались`, callback_data: `rev|st|${rowNum}|call|${ctx}` },
      { text: `${mark('Выдан комплимент')}🎁 Комплимент`, callback_data: `rev|st|${rowNum}|gift|${ctx}` }
    ],
    [
      { text: `${mark('Разобрано')}✅ Решено`, callback_data: `rev|st|${rowNum}|done|${ctx}` }
    ]
  ];

  const contactBtn = buildContactQuickButton(contact);
  if (contactBtn) {
    rows.push([contactBtn]);
  }

  if (ctx === 'l') {
    rows.push([
      { text: '◀ К списку отзывов', callback_data: 'rev|open' },
      { text: '🏠 Меню', callback_data: 'adm|menu' }
    ]);
  } else {
    rows.push([{ text: '⚠️ Все неразобранные отзывы', callback_data: 'rev|open' }]);
  }

  return { inline_keyboard: rows };
}

function renderRecentLeadsScreen(ss, chatId, msgId) {
  const leads = getRecentLeads(ss, 5);
  const lines = [];

  if (leads.length === 0) {
    lines.push('📋 <b>Банкетных заявок пока нет.</b>');
  } else {
    lines.push('📋 <b>Последние 5 банкетных смет:</b>');
    lines.push('');
    leads.forEach(function (l) {
      lines.push(
        `• <b>${escapeTgHtml(l.code)}</b> | 📅 ${escapeTgHtml(l.ruDate)} | ` +
        `👥 ${escapeTgHtml(l.guests)} чел. | 💰 ${formatRub(l.totalCost)} <b>[${escapeTgHtml(l.status)}]</b>`
      );
    });
    lines.push('');
    lines.push('Нажмите на смету, чтобы открыть карточку, сменить статус или закрыть дату:');
  }

  const kbRows = [];
  for (let i = 0; i < leads.length; i += 2) {
    const row = [];
    for (let j = i; j < Math.min(i + 2, leads.length); j++) {
      const item = leads[j];
      row.push({
        text: `${item.code} (${item.ruDate.slice(0, 5)})`,
        callback_data: `lead|view|${item.rowNum}`
      });
    }
    kbRows.push(row);
  }

  kbRows.push([
    { text: '🗓 Календарь', callback_data: 'adm|cal' },
    { text: '◀ В главное меню', callback_data: 'adm|menu' }
  ]);

  updateOrSendMessage(chatId, msgId, lines.join('\n'), { inline_keyboard: kbRows });
}

function formatLeadCardText(lead, isDateClosed) {
  const lines = [
    `🎉 <b>Банкетная смета ${escapeTgHtml(lead.code)}</b>`,
    `• CRM-статус: <b>${escapeTgHtml(lead.status)}</b>`,
    `• Календарь: <b>${isDateClosed ? '🔒 Дата закрыта' : '🟢 Дата открыта'}</b>`,
    `• Источник: ${escapeTgHtml(lead.source)} (${escapeTgHtml(lead.createdAt)})`,
    '',
    `📅 <b>Дата:</b> ${escapeTgHtml(lead.ruDate)} (начало: ${escapeTgHtml(lead.startTime)})`,
    `🎈 <b>Повод:</b> ${escapeTgHtml(lead.occasion)}`,
    `🏛 <b>Площадка:</b> ${escapeTgHtml(lead.venue)} (${escapeTgHtml(lead.hours)} ч)`,
    `👥 <b>Гостей:</b> ${escapeTgHtml(lead.guests)} чел.`,
    `🍽 <b>Кухня:</b> ${escapeTgHtml(lead.kitchen)}`,
    `💰 <b>Итого:</b> ${formatRub(lead.totalCost)}`
  ];

  if (lead.guestName && lead.guestName !== 'Не указано') {
    lines.push(`👤 <b>Гость:</b> ${escapeTgHtml(lead.guestName)}`);
  }
  if (lead.contact && lead.contact !== '—') {
    lines.push(`📞 <b>Контакт:</b> ${formatContactHtml(lead.contact)}`);
  }
  if (lead.wishes) {
    lines.push(`📝 <b>Пожелания:</b> ${escapeTgHtml(truncateText(lead.wishes, 250))}`);
  }

  return lines.join('\n');
}

function buildLeadCardKeyboard(info, ctx) {
  const mark = function (st) { return info.status === st ? '✓ ' : ''; };
  const rows = [];

  if (info.isoDate) {
    const dateBtnText = info.isDateClosed
      ? `🔓 Освободить дату ${info.ruDate}`
      : `🔒 Закрыть дату ${info.ruDate} в календаре`;
    rows.push([{ text: dateBtnText, callback_data: `lead|tgl|${info.rowNum}|${ctx}` }]);
  }

  rows.push([
    { text: `${mark('В работе')}💬 В работе`, callback_data: `lead|st|${info.rowNum}|work|${ctx}` },
    { text: `${mark('Предоплата')}💳 Предоплата`, callback_data: `lead|st|${info.rowNum}|prep|${ctx}` },
    { text: `${mark('Отмена')}❌ Отмена`, callback_data: `lead|st|${info.rowNum}|canc|${ctx}` }
  ]);

  const contactBtn = buildContactQuickButton(info.contact);
  if (contactBtn) {
    rows.push([contactBtn]);
  }

  if (ctx === 'l') {
    rows.push([
      { text: '◀ К списку смет', callback_data: 'adm|leads' },
      { text: '🗓 Календарь', callback_data: 'adm|cal' }
    ]);
  } else {
    rows.push([{ text: '🗓 Открыть календарь управления', callback_data: 'adm|cal_new' }]);
  }

  return { inline_keyboard: rows };
}

function renderStopListScreen(ss, chatId, msgId, askConfirmClear) {
  const items = getActiveStopListItems(ss);
  const lines = [
    `🚫 <b>Стоп-лист «Волна Лаундж» (${items.length})</b>`,
    ''
  ];

  if (items.length === 0) {
    lines.push('✅ Стоп-лист пуст — все позиции в наличии.');
  } else {
    items.forEach(function (item, idx) {
      lines.push(
        `${idx + 1}. <b>${escapeTgHtml(item.name)}</b>` +
        (item.comment ? ` — <i>${escapeTgHtml(item.comment)}</i>` : '') +
        (item.addedAt ? ` (${escapeTgHtml(item.addedAt)})` : '')
      );
    });
    lines.push('');
    lines.push('Нажмите на позицию ниже, чтобы вернуть её в наличие:');
  }

  lines.push('');
  lines.push('Добавить в стоп: <code>/stop Название — причина</code>');

  const kbRows = [];
  items.slice(0, 15).forEach(function (item) {
    kbRows.push([{
      text: `✅ Вернуть: ${truncateText(item.name, 34)}`,
      callback_data: `stp|rm|${item.rowNum}`
    }]);
  });

  if (items.length > 0) {
    if (askConfirmClear) {
      kbRows.push([
        { text: '⚠️ Да, очистить весь стоп-лист', callback_data: 'stp|clr_ok' },
        { text: 'Отмена', callback_data: 'stp|list' }
      ]);
    } else {
      kbRows.push([{ text: '🧹 Очистить весь стоп-лист', callback_data: 'stp|clr' }]);
    }
  }

  kbRows.push([{ text: '◀ В главное меню', callback_data: 'adm|menu' }]);

  updateOrSendMessage(chatId, msgId, lines.join('\n'), { inline_keyboard: kbRows });
}

function getCalendarHeaderText() {
  return [
    '🗓 <b>Календарь «Волна Лаундж»</b>',
    'Нажмите на любое число, чтобы закрыть (❌) или открыть дату.',
    'Изменения сразу применяются на сайте и в VK Mini App:'
  ].join('\n');
}

function buildTelegramCalendarKeyboard(closedSet, year, month) {
  const months = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'
  ];
  const ym = `${year}-${String(month + 1).padStart(2, '0')}`;

  const prevDate = new Date(year, month - 1, 1);
  const nextDate = new Date(year, month + 1, 1);
  const prevYm = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
  const nextYm = `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`;

  const kb = [
    [
      { text: '◀', callback_data: `adm|cal|${prevYm}` },
      { text: `${months[month]} ${year}`, callback_data: 'adm|noop' },
      { text: '▶', callback_data: `adm|cal|${nextYm}` }
    ],
    ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(function (d) { return { text: d, callback_data: 'adm|noop' }; })
  ];

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7;

  let row = [];
  for (let i = 0; i < startOffset; i++) {
    row.push({ text: '·', callback_data: 'adm|noop' });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const isClosed = closedSet.has(iso);
    row.push({
      text: isClosed ? `❌${d}` : String(d),
      callback_data: `adm|tgl|${iso}|${ym}`
    });
    if (row.length === 7) {
      kb.push(row);
      row = [];
    }
  }

  if (row.length > 0) {
    while (row.length < 7) row.push({ text: '·', callback_data: 'adm|noop' });
    kb.push(row);
  }

  kb.push([
    { text: '◀ В меню', callback_data: 'adm|menu' },
    { text: '🔒 Список закрытых', callback_data: 'adm|list' }
  ]);

  return { inline_keyboard: kb };
}

// ==================== РАБОТА С GOOGLE ТАБЛИЦЕЙ ====================

function getClosedDatesSet(ss) {
  const set = new Set();
  getClosedDatesDetails(ss).forEach(function (r) { set.add(r.iso); });
  return set;
}

function getClosedDatesDetails(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.BOOKED);
  const res = [];
  const seen = new Set();

  if (!sheet || sheet.getLastRow() < 2) return res;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();

  rows.forEach(function (r) {
    const rawDate = r[0];
    const rawStatus = r[1];
    const info = r[2];
    const s = String(rawStatus || '').trim().toLowerCase();
    const isClosed = s === 'занято' || s === 'подтверждено' || s === 'закрыто' || s === 'booked';
    if (!isClosed || !rawDate) return;

    const iso = normalizeDateToIso(rawDate);
    if (iso && !seen.has(iso)) {
      seen.add(iso);
      res.push({ iso: iso, ru: formatIsoToRu(iso), info: String(info || ''), status: String(rawStatus || '') });
    }
  });

  res.sort(function (a, b) { return a.iso.localeCompare(b.iso); });
  return res;
}

function getUpcomingBookedDates(ss, targetIsosMap) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.BOOKED);
  const res = [];
  const seen = new Set();
  if (!sheet || sheet.getLastRow() < 2) return res;

  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  rows.forEach(function (r) {
    const s = String(r[1] || '').trim().toLowerCase();
    const isBusy = s === 'занято' || s === 'подтверждено' || s === 'закрыто' || s === 'предбронь' || s === 'booked';
    if (!isBusy || !r[0]) return;

    const iso = normalizeDateToIso(r[0]);
    if (iso && typeof targetIsosMap[iso] === 'number' && !seen.has(iso)) {
      seen.add(iso);
      res.push({
        iso: iso,
        ru: formatIsoToRu(iso),
        offset: targetIsosMap[iso],
        status: String(r[1] || ''),
        info: String(r[2] || '')
      });
    }
  });

  res.sort(function (a, b) { return a.iso.localeCompare(b.iso); });
  return res;
}

function upsertBookedDate(ss, isoDate, status, title, comment) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.BOOKED) || getOrCreateSheet(ss, CONFIG.SHEETS.BOOKED, [
    'Дата (ДД.ММ.ГГГГ)', 'Статус', 'Мероприятие / Контакт', 'Комментарий'
  ]);
  const ruDate = formatIsoToRu(isoDate);

  if (sheet.getLastRow() >= 2) {
    const dates = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < dates.length; i++) {
      if (normalizeDateToIso(dates[i][0]) === isoDate) {
        const rowNum = i + 2;
        sheet.getRange(rowNum, 2).setValue(status);
        if (title !== undefined) sheet.getRange(rowNum, 3).setValue(title);
        if (comment !== undefined) sheet.getRange(rowNum, 4).setValue(comment);
        return;
      }
    }
  }
  sheet.appendRow([ruDate, status, title || '', comment || '']);
}

// --- ЗАЯВКИ (CRM) ---

function parseLeadRow(r, rowNum) {
  const isoDate = normalizeDateToIso(r[3]);
  const ruDate = isoDate ? formatIsoToRu(isoDate) : (r[3] ? String(r[3]) : 'не указана');
  const createdAt = r[0] instanceof Date
    ? Utilities.formatDate(r[0], CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm')
    : String(r[0] || '');
  return {
    rowNum: rowNum,
    createdAt: createdAt,
    code: String(r[1] || `#WL-R${rowNum}`).trim(),
    source: String(r[2] || 'Сайт').trim(),
    isoDate: isoDate,
    ruDate: ruDate,
    startTime: String(r[4] || '—').trim(),
    occasion: String(r[5] || 'Банкет').trim(),
    venue: String(r[6] || '—').trim(),
    guests: String(r[7] || '—').trim(),
    hours: String(r[8] || '6').trim(),
    kitchen: String(r[9] || '—').trim(),
    totalCost: Number(r[10] || 0),
    guestName: String(r[11] || '').trim(),
    contact: String(r[12] || '').trim(),
    channel: String(r[13] || '').trim(),
    wishes: String(r[14] || '').trim(),
    status: String(r[16] || 'Новая').trim()
  };
}

function getRecentLeads(ss, limit) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const last = sheet.getLastRow();
  const start = Math.max(2, last - (limit || 5) + 1);
  const vals = sheet.getRange(start, 1, last - start + 1, 17).getValues();
  const out = [];
  for (let i = vals.length - 1; i >= 0; i--) {
    out.push(parseLeadRow(vals[i], start + i));
  }
  return out;
}

function getActiveLeadsByDateMap(ss) {
  const map = {};
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
  if (!sheet || sheet.getLastRow() < 2) return map;
  const last = sheet.getLastRow();
  const start = Math.max(2, last - 80);
  const vals = sheet.getRange(start, 1, last - start + 1, 17).getValues();
  for (let i = 0; i < vals.length; i++) {
    const lead = parseLeadRow(vals[i], start + i);
    if (lead.isoDate && lead.status.toLowerCase() !== 'отмена') {
      map[lead.isoDate] = lead;
    }
  }
  return map;
}

function getLeadByRow(ss, rowNum) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return null;
  const row = sheet.getRange(rowNum, 1, 1, 17).getValues()[0];
  return parseLeadRow(row, rowNum);
}

function updateLeadStatusByRow(ss, rowNum, newStatus) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return null;
  sheet.getRange(rowNum, 17).setValue(newStatus);
  return getLeadByRow(ss, rowNum);
}

function updateLeadStatusByCode(ss, leadCode, newStatus) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
  if (!sheet || sheet.getLastRow() < 2) return;
  const codes = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues();
  for (let i = codes.length - 1; i >= 0; i--) {
    if (String(codes[i][0]).trim() === String(leadCode).trim()) {
      sheet.getRange(i + 2, 17).setValue(newStatus);
      return;
    }
  }
}

// --- ОТЗЫВЫ 1–4★ (CRM) ---

function parseReviewRow(r, rowNum) {
  const dateStr = r[0] instanceof Date
    ? Utilities.formatDate(r[0], CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm')
    : String(r[0] || '').trim();
  const code = String(r[1] || '').trim() || `#RV-R${rowNum}`;
  return {
    rowNum: rowNum,
    date: dateStr || '—',
    code: code,
    source: String(r[2] || 'Сайт').trim(),
    rating: String(r[3] || '—').trim(),
    criteria: String(r[4] || 'Не отмечены').trim(),
    comment: String(r[5] || '—').trim(),
    contact: String(r[6] || 'не указан').trim(),
    status: String(r[7] || 'Новое').trim()
  };
}

function getReviewsList(ss, onlyOpen) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.REVIEWS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const last = sheet.getLastRow();
  const vals = sheet.getRange(2, 1, last - 1, 8).getValues();
  const out = [];
  for (let i = vals.length - 1; i >= 0; i--) {
    const rev = parseReviewRow(vals[i], i + 2);
    if (!onlyOpen) {
      out.push(rev);
    } else {
      const st = rev.status.toLowerCase();
      if (st === '' || st === 'новое' || st === 'в работе') {
        out.push(rev);
      }
    }
  }
  return out;
}

function getReviewByRow(ss, rowNum) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.REVIEWS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return null;
  const row = sheet.getRange(rowNum, 1, 1, 8).getValues()[0];
  return parseReviewRow(row, rowNum);
}

function updateReviewStatusByRow(ss, rowNum, newStatus) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.REVIEWS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return null;
  sheet.getRange(rowNum, 8).setValue(newStatus);
  return getReviewByRow(ss, rowNum);
}

// --- СТОП-ЛИСТ ---

function getActiveStopListItems(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.STOPLIST);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  const out = [];
  for (let i = 0; i < vals.length; i++) {
    const name = String(vals[i][1] || '').trim();
    const status = String(vals[i][3] || '').trim().toLowerCase();
    if (!name || status !== 'в стопе') continue;
    const addedAt = vals[i][0] instanceof Date
      ? Utilities.formatDate(vals[i][0], CONFIG.TIMEZONE, 'dd.MM HH:mm')
      : String(vals[i][0] || '').trim();
    out.push({
      rowNum: i + 2,
      addedAt: addedAt,
      name: name,
      comment: String(vals[i][2] || '').trim()
    });
  }
  return out;
}

function addStopListItem(ss, itemName, comment) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.STOPLIST) || getOrCreateSheet(ss, CONFIG.SHEETS.STOPLIST, [
    'Дата добавления', 'Позиция', 'Комментарий', 'Статус'
  ]);
  const nowStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');
  const normTarget = String(itemName || '').trim().toLowerCase();

  if (sheet.getLastRow() >= 2) {
    const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
    for (let i = vals.length - 1; i >= 0; i--) {
      if (String(vals[i][1] || '').trim().toLowerCase() === normTarget) {
        const rowNum = i + 2;
        sheet.getRange(rowNum, 1).setValue(nowStr);
        if (comment) sheet.getRange(rowNum, 3).setValue(comment);
        sheet.getRange(rowNum, 4).setValue('В стопе');
        return;
      }
    }
  }
  sheet.appendRow([nowStr, String(itemName).trim(), String(comment || '').trim(), 'В стопе']);
}

function removeStopItemByRow(ss, rowNum) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.STOPLIST);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return '';
  const name = String(sheet.getRange(rowNum, 2).getValue() || '').trim();
  sheet.getRange(rowNum, 4).setValue('В наличии');
  return name;
}

function removeStopItemByName(ss, query) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.STOPLIST);
  if (!sheet || sheet.getLastRow() < 2) return '';
  const q = String(query || '').trim().toLowerCase();
  if (!q) return '';

  const vals = sheet.getRange(2, 1, sheet.getLastRow() - 1, 4).getValues();
  // Сначала точное совпадение, затем по подстроке среди активных
  for (let pass = 0; pass < 2; pass++) {
    for (let i = vals.length - 1; i >= 0; i--) {
      const status = String(vals[i][3] || '').trim().toLowerCase();
      if (status !== 'в стопе') continue;
      const name = String(vals[i][1] || '').trim();
      const lower = name.toLowerCase();
      const matched = pass === 0 ? lower === q : lower.indexOf(q) !== -1;
      if (matched) {
        sheet.getRange(i + 2, 4).setValue('В наличии');
        return name;
      }
    }
  }
  return '';
}

function clearAllStopList(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.STOPLIST);
  if (!sheet || sheet.getLastRow() < 2) return 0;
  const range = sheet.getRange(2, 4, sheet.getLastRow() - 1, 1);
  const vals = range.getValues();
  let count = 0;
  for (let i = 0; i < vals.length; i++) {
    if (String(vals[i][0] || '').trim().toLowerCase() === 'в стопе') {
      vals[i][0] = 'В наличии';
      count++;
    }
  }
  if (count > 0) {
    range.setValues(vals);
  }
  return count;
}

// --- ОФОРМЛЕНИЕ ЛИСТОВ ---

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) sheet = ss.insertSheet(name);
  if (sheet.getLastRow() === 0 && headers && headers.length) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length)
      .setBackground('#122540')
      .setFontColor('#F3E1B9')
      .setFontWeight('bold')
      .setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, headers.length);
  }
  return sheet;
}

function applyStatusValidation(sheet, colIndex, options) {
  const rule = SpreadsheetApp.newDataValidation()
    .requireValueInList(options, true)
    .setAllowInvalid(true)
    .build();
  sheet.getRange(2, colIndex, 500, 1).setDataValidation(rule);
}

// ==================== КНОПКИ БЫСТРОЙ СВЯЗИ И ФОРМАТИРОВАНИЕ ====================

/**
 * Распознаёт @username, t.me/..., vk.com/... или российский номер телефона
 * и возвращает валидную HTTPS-кнопку для Telegram InlineKeyboard (или null).
 */
function buildContactQuickButton(rawContact) {
  const text = String(rawContact || '').trim();
  if (!text || text === '—' || text.toLowerCase() === 'не указан') return null;

  // 1. Telegram @username или ссылка t.me/...
  const tgUrlMatch = text.match(/(?:https?:\/\/)?(?:t\.me|telegram\.me)\/([A-Za-z][A-Za-z0-9_]{3,31})/i);
  if (tgUrlMatch) {
    const user = tgUrlMatch[1];
    return { text: `💬 Написать в TG (@${user})`, url: `https://t.me/${user}` };
  }
  const atMatch = text.match(/@([A-Za-z][A-Za-z0-9_]{3,31})/);
  if (atMatch) {
    const user = atMatch[1];
    return { text: `💬 Написать в TG (@${user})`, url: `https://t.me/${user}` };
  }

  // 2. Профиль VK
  const vkMatch = text.match(/(?:https?:\/\/)?(?:m\.)?(?:vk\.com|vk\.ru)\/([A-Za-z0-9_.]+)/i);
  if (vkMatch) {
    return { text: '💬 Открыть профиль VK', url: `https://vk.com/${vkMatch[1]}` };
  }

  // 3. Российский номер телефона (+7 / 8 / 10 цифр) -> валидная ссылка https://t.me/+7...
  const phone = extractRuPhoneDigits(text);
  if (phone) {
    return { text: `💬 Написать в TG (+${phone})`, url: `https://t.me/+${phone}` };
  }

  return null;
}

function extractRuPhoneDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 11 && (digits[0] === '7' || digits[0] === '8')) {
    return '7' + digits.slice(1);
  }
  if (digits.length === 10 && digits[0] === '9') {
    return '7' + digits;
  }
  return '';
}

/**
 * Если в контакте телефон — выводит кликабельный +7... (Telegram сам превращает в звонок),
 * иначе безопасно экранирует в <code>...</code>.
 */
function formatContactHtml(rawContact) {
  const text = String(rawContact || '').trim();
  const phone = extractRuPhoneDigits(text);
  if (phone && text.replace(/[\d\s()+-]/g, '').length <= 3) {
    return `+${phone}`;
  }
  return `<code>${escapeTgHtml(text || 'не указан')}</code>`;
}

function truncateText(str, maxLen) {
  const s = String(str || '').trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, Math.max(1, maxLen - 1)).trim() + '…';
}

// ==================== TELEGRAM API И УТИЛИТЫ ====================

function sendTelegramMessage(chatId, htmlText, replyMarkup) {
  try {
    const body = {
      chat_id: String(chatId),
      text: htmlText,
      parse_mode: 'HTML',
      disable_web_page_preview: true
    };
    if (replyMarkup) body.reply_markup = replyMarkup;

    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/sendMessage`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(body),
      muteHttpExceptions: true
    });
    const parsed = JSON.parse(res.getContentText() || '{}');
    if (!parsed.ok) Logger.log('sendMessage error: ' + res.getContentText());
    return !!parsed.ok;
  } catch (err) {
    Logger.log('sendMessage fetch error: ' + err);
    return false;
  }
}

/**
 * Отправка файла (например, PDF-сметы банкета) в Telegram через sendDocument (multipart/form-data).
 */
function sendTelegramDocument(chatId, fileBlob, captionHtml) {
  try {
    const payload = {
      chat_id: String(chatId),
      document: fileBlob,
      parse_mode: 'HTML'
    };
    if (captionHtml) {
      payload.caption = String(captionHtml).slice(0, 1020);
    }

    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/sendDocument`, {
      method: 'post',
      payload: payload,
      muteHttpExceptions: true
    });
    const parsed = JSON.parse(res.getContentText() || '{}');
    if (!parsed.ok) {
      Logger.log('sendDocument error: ' + res.getContentText());
    }
    return !!parsed.ok;
  } catch (err) {
    Logger.log('sendDocument fetch error: ' + err);
    return false;
  }
}

function escapePdfHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatPdfRub(value) {
  const num = Math.max(0, Math.round(Number(value) || 0));
  return String(num).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

/**
 * Генерирует аккуратный PDF-документ формата A4 со сметой банкета «Волна Лаундж».
 * Включает аренду площадки и либо таблицу выбранных блюд, либо выбранный ориентир кухни
 * (без вставки ИИ-списка блюд, чтобы смета оставалась чистым финансовым документом).
 */
function buildBanquetEstimatePdfBlob(params) {
  const briefId = String(params.briefId || '#BR-0000').trim();
  const eventName = String(params.eventName || 'Банкет').trim();
  const eventDateRu = String(params.eventDateRu || 'Не указана').trim();
  const eventTimeRange = String(params.eventTimeRange || 'Не указано').trim();
  const guestsCount = String(params.guestsCount || 'Не указано').trim();
  const decisionMaker = String(params.decisionMaker || 'Не указано').trim();
  const est = params.estimate || {};

  const formatLabel = String(est.formatLabel || 'Площадка').trim();
  const hours = Math.max(1, Math.round(Number(est.hours) || 6));
  const guestsNum = Math.max(1, Math.round(Number(est.guests) || 0));
  const baseRent = Math.max(0, Math.round(Number(est.baseRent) || 0));
  const extraHours = Math.max(0, Math.round(Number(est.extraHours) || 0));
  const extraRent = Math.max(0, Math.round(Number(est.extraRent) || 0));
  const rentCost = Math.max(0, Math.round(Number(est.rentCost) || 0));
  const kitchenSummary = String(est.kitchenSummary || 'Кухня').trim();
  const kitchenCost = Math.max(0, Math.round(Number(est.kitchenCost) || 0));
  const totalCost = Math.max(0, Math.round(Number(est.totalCost) || (rentCost + kitchenCost)));
  const perGuestCost = Math.max(
    0,
    Math.round(Number(est.perGuestCost) || (guestsNum > 0 ? totalCost / guestsNum : 0))
  );
  const prepay = Math.max(0, Math.round(Number(est.prepay) || Math.round(rentCost * 0.5)));

  const items = Array.isArray(est.selectedItems) ? est.selectedItems : [];
  const selectedItemsText = String(est.selectedItemsText || '').trim();

  let rentDetailsText = `${formatLabel} (${hours} ч)`;
  if (extraHours > 0 && baseRent > 0) {
    rentDetailsText = `${formatLabel} — база 6 ч (${formatPdfRub(baseRent)}) + продление ${extraHours} ч (${formatPdfRub(extraRent)})`;
  }

  let kitchenSectionHtml = '';
  if (items.length > 0) {
    const dishRows = items
      .map(function (item, idx) {
        const name = escapePdfHtml(item && item.name ? item.name : 'Позиция меню');
        const weight = escapePdfHtml(item && item.weight ? item.weight : '—');
        const price = formatPdfRub(item && item.price);
        const qty = Math.max(1, Math.round(Number(item && item.quantity) || 1));
        const lineTotal = formatPdfRub(item && item.lineTotal);
        return (
          '<tr>' +
          `<td class="num">${idx + 1}</td>` +
          `<td>${name}</td>` +
          `<td class="muted">${weight}</td>` +
          `<td class="right">${price}</td>` +
          `<td class="center">${qty}</td>` +
          `<td class="right bold">${lineTotal}</td>` +
          '</tr>'
        );
      })
      .join('');

    kitchenSectionHtml =
      '<h2>2. Банкетное меню (выбранные блюда)</h2>' +
      '<table>' +
      '<thead><tr>' +
      '<th class="num">№</th>' +
      '<th>Блюдо</th>' +
      '<th>Выход</th>' +
      '<th class="right">Цена</th>' +
      '<th class="center">Кол-во</th>' +
      '<th class="right">Сумма</th>' +
      '</tr></thead>' +
      '<tbody>' +
      dishRows +
      '<tr class="subtotal-row">' +
      `<td colspan="5" class="bold">Итого по кухне (${escapePdfHtml(kitchenSummary)})</td>` +
      `<td class="right bold">${formatPdfRub(kitchenCost)}</td>` +
      '</tr>' +
      '</tbody></table>';
  } else if (selectedItemsText) {
    const fallbackLines = selectedItemsText
      .split('\n')
      .map(function (line) { return line.trim(); })
      .filter(Boolean);
    const fallbackRows = fallbackLines
      .map(function (line, idx) {
        return `<tr><td class="num">${idx + 1}</td><td>${escapePdfHtml(line.replace(/^\d+\.\s*/, ''))}</td></tr>`;
      })
      .join('');

    kitchenSectionHtml =
      '<h2>2. Банкетное меню (выбранные блюда)</h2>' +
      '<table>' +
      '<thead><tr><th class="num">№</th><th>Позиция и стоимость</th></tr></thead>' +
      '<tbody>' +
      fallbackRows +
      `<tr class="subtotal-row"><td colspan="2" class="right bold">Итого по кухне: ${formatPdfRub(kitchenCost)}</td></tr>` +
      '</tbody></table>';
  } else {
    kitchenSectionHtml =
      '<h2>2. Кухня (ориентир по меню)</h2>' +
      '<table>' +
      '<thead><tr><th>Формат кухни</th><th class="right">Сумма</th></tr></thead>' +
      '<tbody><tr>' +
      `<td>${escapePdfHtml(kitchenSummary)}${guestsNum > 0 ? ' · расчёт на ' + guestsNum + ' чел.' : ''}</td>` +
      `<td class="right bold">${formatPdfRub(kitchenCost)}</td>` +
      '</tr></tbody></table>';
  }

  const createdStamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');

  const html =
    '<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8">' +
    '<style>' +
    '@page { size: A4; margin: 14mm; }' +
    'body { font-family: "DejaVu Sans", Arial, sans-serif; color: #1a1d24; font-size: 11px; line-height: 1.45; margin: 0; }' +
    '.header { border-bottom: 2px solid #c5a059; padding-bottom: 10px; margin-bottom: 14px; }' +
    '.brand { font-size: 18px; font-weight: 700; color: #111317; letter-spacing: 0.4px; }' +
    '.subbrand { font-size: 10px; color: #5c6370; margin-top: 2px; }' +
    '.doc-title { font-size: 14px; font-weight: 700; color: #8c6b2a; margin-top: 8px; }' +
    '.meta-grid { width: 100%; border-collapse: collapse; margin-bottom: 14px; background: #faf8f3; border: 1px solid #e7decb; }' +
    '.meta-grid td { padding: 6px 9px; border: 1px solid #e7decb; vertical-align: top; }' +
    '.meta-label { color: #6c727f; font-size: 9.5px; display: block; text-transform: uppercase; }' +
    '.meta-val { font-size: 11px; font-weight: 700; color: #111317; }' +
    'h2 { font-size: 12px; font-weight: 700; color: #111317; margin: 14px 0 6px; padding-left: 7px; border-left: 3px solid #c5a059; }' +
    'table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }' +
    'th { background: #1c212b; color: #f3e1b9; font-weight: 700; text-align: left; padding: 6px 8px; font-size: 10px; border: 1px solid #1c212b; }' +
    'td { padding: 6px 8px; border: 1px solid #dcdfe6; vertical-align: top; }' +
    '.num { width: 28px; text-align: center; color: #6c727f; }' +
    '.center { text-align: center; }' +
    '.right { text-align: right; white-space: nowrap; }' +
    '.bold { font-weight: 700; }' +
    '.muted { color: #5c6370; font-size: 10px; }' +
    '.subtotal-row td { background: #f5f2eb; }' +
    '.totals-box { margin-top: 12px; border: 1.5px solid #c5a059; background: #fcfaf4; padding: 10px 12px; }' +
    '.totals-table { width: 100%; border-collapse: collapse; margin: 0; }' +
    '.totals-table td { border: none; padding: 3px 0; }' +
    '.grand-total { font-size: 14px; font-weight: 700; color: #111317; border-top: 1px solid #e0d3b6; padding-top: 6px !important; }' +
    '.prepay-row { font-size: 11.5px; font-weight: 700; color: #8c6b2a; }' +
    '.notes { margin-top: 14px; padding-top: 8px; border-top: 1px solid #e2e5ec; font-size: 9.5px; color: #5c6370; }' +
    '</style></head><body>' +
    '<div class="header">' +
    '<div class="brand">ВОЛНА ЛАУНДЖ (18+)</div>' +
    '<div class="subbrand">г. Череповец, ул. Социалистическая, 33 · волна-лаундж.рф</div>' +
    `<div class="doc-title">Предварительная смета банкета ${escapePdfHtml(briefId)}</div>` +
    '</div>' +
    '<table class="meta-grid"><tbody>' +
    '<tr>' +
    `<td><span class="meta-label">Мероприятие</span><span class="meta-val">${escapePdfHtml(eventName)}</span></td>` +
    `<td><span class="meta-label">Дата и время банкета</span><span class="meta-val">${escapePdfHtml(eventDateRu)} · ${escapePdfHtml(eventTimeRange)}</span></td>` +
    '</tr><tr>' +
    `<td><span class="meta-label">Гости и формат</span><span class="meta-val">${escapePdfHtml(guestsCount)} · ${escapePdfHtml(formatLabel)}</span></td>` +
    `<td><span class="meta-label">Ответственное лицо (ЛПР)</span><span class="meta-val">${escapePdfHtml(decisionMaker)}</span></td>` +
    '</tr></tbody></table>' +
    '<h2>1. Аренда площадки</h2>' +
    '<table><thead><tr><th>Услуга</th><th class="right">Стоимость</th></tr></thead><tbody>' +
    `<tr><td>${escapePdfHtml(rentDetailsText)}</td><td class="right bold">${formatPdfRub(rentCost)}</td></tr>` +
    '</tbody></table>' +
    kitchenSectionHtml +
    '<div class="totals-box"><table class="totals-table"><tbody>' +
    `<tr><td>Аренда площадки:</td><td class="right">${formatPdfRub(rentCost)}</td></tr>` +
    `<tr><td>Кухня:</td><td class="right">${formatPdfRub(kitchenCost)}</td></tr>` +
    `<tr><td class="grand-total">ИТОГО ПО СМЕТЕ:</td><td class="right grand-total">${formatPdfRub(totalCost)}</td></tr>` +
    (perGuestCost > 0
      ? `<tr><td class="muted">Ориентир на 1 гостя:</td><td class="right muted">${formatPdfRub(perGuestCost)} / чел.</td></tr>`
      : '') +
    `<tr><td class="prepay-row">Предоплата 50% от аренды для фиксации даты:</td><td class="right prepay-row">${formatPdfRub(prepay)}</td></tr>` +
    '</tbody></table></div>' +
    '<div class="notes">' +
    '<strong>Условия площадки:</strong> вход строго 18+. Пробковый сбор при своём алкоголе: вино/игристое до 20% — 400 ₽/бут., крепкий алкоголь от 20% — 500 ₽/бут. На безалкогольные напитки и пиво пробкового сбора нет. Смета предварительная и уточняется с управляющим.<br>' +
    `Сформировано автоматически ${escapePdfHtml(createdStamp)} МСК.` +
    '</div>' +
    '</body></html>';

  const safeId = briefId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeDate = eventDateRu.replace(/[^0-9.-]/g, '').replace(/\./g, '-');
  const baseFileName = `Смета_Волна_${safeId || 'BR'}${safeDate ? '_' + safeDate : ''}`;

  const htmlBlob = Utilities.newBlob(html, 'text/html', baseFileName + '.html');
  return htmlBlob.getAs('application/pdf').setName(baseFileName + '.pdf');
}

/**
 * Отправка длинных смет с безопасной разбивкой под лимит Telegram (4096 символов)
 * и прикреплением клавиатуры управления к последнему сообщению.
 */
function sendLongTelegramMessage(chatId, htmlText, replyMarkup) {
  if (htmlText.length <= 3900) {
    return sendTelegramMessage(chatId, htmlText, replyMarkup);
  }

  const preStart = htmlText.indexOf('<pre>');
  if (preStart !== -1) {
    const headerPart = htmlText.slice(0, preStart).trim();
    const rawPreContent = htmlText
      .slice(preStart + 5)
      .replace(/<\/pre>\s*$/, '');
    sendTelegramMessage(chatId, headerPart);

    const chunks = [];
    let rest = rawPreContent;
    while (rest.length > 3700) {
      let cut = rest.lastIndexOf('\n', 3700);
      if (cut < 1000) cut = 3700;
      chunks.push(rest.slice(0, cut));
      rest = rest.slice(cut).replace(/^\n+/, '');
    }
    if (rest) chunks.push(rest);

    chunks.forEach(function (chunk, index) {
      const isLast = index === chunks.length - 1;
      sendTelegramMessage(
        chatId,
        `<pre>${chunk}</pre>`,
        isLast ? replyMarkup : undefined
      );
    });
    return true;
  }

  return sendTelegramMessage(chatId, htmlText.slice(0, 3900), replyMarkup);
}

function updateOrSendMessage(chatId, messageId, htmlText, replyMarkup) {
  if (!messageId) {
    sendTelegramMessage(chatId, htmlText, replyMarkup);
    return;
  }
  const ok = editTelegramMessage(chatId, messageId, htmlText, replyMarkup);
  if (!ok) {
    sendTelegramMessage(chatId, htmlText, replyMarkup);
  }
}

function answerCallbackQuery(callbackQueryId, text) {
  try {
    UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/answerCallbackQuery`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        callback_query_id: callbackQueryId,
        text: text || '',
        show_alert: false
      }),
      muteHttpExceptions: true
    });
  } catch (e) {}
}

function editTelegramMessage(chatId, messageId, htmlText, replyMarkup) {
  try {
    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/editMessageText`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: String(chatId),
        message_id: messageId,
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
        reply_markup: replyMarkup
      }),
      muteHttpExceptions: true
    });
    const parsed = JSON.parse(res.getContentText() || '{}');
    if (!parsed.ok && String(parsed.description || '').toLowerCase().indexOf('message is not modified') !== -1) {
      return true;
    }
    if (!parsed.ok) Logger.log('editMessageText error: ' + res.getContentText());
    return !!parsed.ok;
  } catch (e) {
    Logger.log('editMessageText fetch error: ' + e);
    return false;
  }
}

function editTelegramMessageMarkup(chatId, messageId, replyMarkup) {
  try {
    const res = UrlFetchApp.fetch(`https://api.telegram.org/bot${getBotToken()}/editMessageReplyMarkup`, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: String(chatId),
        message_id: messageId,
        reply_markup: replyMarkup
      }),
      muteHttpExceptions: true
    });
    const parsed = JSON.parse(res.getContentText() || '{}');
    if (!parsed.ok && String(parsed.description || '').toLowerCase().indexOf('message is not modified') === -1) {
      Logger.log('editMessageReplyMarkup error: ' + res.getContentText());
    }
  } catch (e) {}
}

function normalizeDateToIso(val) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, CONFIG.TIMEZONE, 'yyyy-MM-dd');
  }
  const str = String(val || '').trim();
  const ruMatch = str.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (ruMatch) return `${ruMatch[3]}-${ruMatch[2]}-${ruMatch[1]}`;
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  return '';
}

function formatIsoToRu(iso) {
  const s = String(iso || '').trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : (s || 'не выбрана');
}

function formatRub(val) {
  const n = Math.round(Number(val) || 0);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function mapTariffName(key) {
  const map = {
    basic: 'Базовый фуршет',
    buffet: 'Базовый фуршет',
    medium: 'Средний банкет',
    lux: 'Максимальный • Люкс'
  };
  return map[key] || key || '—';
}

function escapeTgHtml(text) {
  return String(text == null ? '' : text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Прямой ответ HTTP 200 OK для Telegram Webhook (БЕЗ 302-редиректа Google!)
 */
function buildTelegramOkResponse() {
  return HtmlService.createHtmlOutput('OK');
}

/**
 * JSON-ответ для doGet (календарь сайта, стоп-лист, афиша, расписание и версия)
 */
function buildJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ==================== АФИША ИЗ ВК (wall.get) И РАСПИСАНИЕ НЕДЕЛИ (v3.1) ====================

/**
 * Включает автоматическую синхронизацию афиши из ВК каждые 15 минут
 */
function setupVkAfishaTrigger() {
  removeVkAfishaTriggerSilent();
  ScriptApp.newTrigger('syncVkAfishaScheduled')
    .timeBased()
    .everyMinutes(15)
    .create();

  const msg = '🎉 <b>Автообновление афиши из ВК включено!</b>\nКаждые 15 минут скрипт будет проверять посты сообщества <b>@' +
    escapeTgHtml(CONFIG.VK_GROUP_DOMAIN) + '</b> с хэштегом <code>#афиша</code> (<code>#тусовка</code>, <code>#мероприятие</code>) и обновлять сайт.';
  Logger.log(msg.replace(/<[^>]+>/g, ''));
  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, msg, getAdminMenuKeyboard());
  }
}

function removeVkAfishaTrigger() {
  const removed = removeVkAfishaTriggerSilent();
  const msg = removed > 0
    ? '🔕 Автообновление афиши из ВК отключено.'
    : 'ℹ️ Автообновление афиши из ВК уже было выключено.';
  Logger.log(msg);
  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, msg, getAdminMenuKeyboard());
  }
}

function removeVkAfishaTriggerSilent() {
  const triggers = ScriptApp.getProjectTriggers();
  let count = 0;
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncVkAfishaScheduled') {
      ScriptApp.deleteTrigger(triggers[i]);
      count++;
    }
  }
  return count;
}

function hasVkAfishaTrigger() {
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === 'syncVkAfishaScheduled') {
      return true;
    }
  }
  return false;
}

/**
 * Вызывается триггером каждые 15 минут
 */
function syncVkAfishaScheduled() {
  syncVkAfisha({ notifyNew: true });
}

/**
 * Ручной запуск из меню таблицы «🌊 Волна Лаундж»
 */
function syncVkAfishaManual() {
  const res = syncVkAfisha({ notifyNew: true });
  if (res.ok) {
    const msg = `🎉 <b>Афиша из ВК обновлена!</b>\n• Проверено постов: <b>${res.checkedCount}</b>\n• Новых событий добавлено: <b>${res.addedCount}</b>\n• Всего активно на сайте: <b>${res.activeCount}</b>`;
    Logger.log(msg.replace(/<[^>]+>/g, ''));
    if (CONFIG.TG_CHAT_ID_BANQUETS) {
      sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, msg, getAdminMenuKeyboard());
    }
  } else {
    const errMsg = `⚠️ <b>Ошибка синхронизации афиши из ВК:</b>\n<code>${escapeTgHtml(res.error)}</code>`;
    Logger.log(errMsg.replace(/<[^>]+>/g, ''));
    if (CONFIG.TG_CHAT_ID_BANQUETS) {
      sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, errMsg, getAdminMenuKeyboard());
    }
  }
}

/**
 * Загружает последние посты сообщества @wave_lounge через VK API v5.199 (wall.get),
 * отбирает записи с хэштегами #афиша / #тусовка / #мероприятие и синхронизирует лист «Афиша».
 */
function syncVkAfisha(options) {
  const opts = options || {};
  const notifyNew = opts.notifyNew !== false;

  const vkToken = getVkServiceToken();
  if (!vkToken) {
    return {
      ok: false,
      checkedCount: 0,
      addedCount: 0,
      activeCount: 0,
      error: 'Не задано свойство скрипта VK_SERVICE_TOKEN (Настройки проекта → Свойства скрипта)'
    };
  }

  try {
    const url = 'https://api.vk.com/method/wall.get' +
      '?domain=' + encodeURIComponent(CONFIG.VK_GROUP_DOMAIN) +
      '&count=' + encodeURIComponent(String(CONFIG.VK_POSTS_FETCH_COUNT || 25)) +
      '&filter=owner' +
      '&v=' + encodeURIComponent(CONFIG.VK_API_VERSION || '5.199') +
      '&access_token=' + encodeURIComponent(vkToken);

    const response = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    const parsed = JSON.parse(response.getContentText() || '{}');

    if (parsed.error) {
      return {
        ok: false,
        checkedCount: 0,
        addedCount: 0,
        activeCount: 0,
        error: `VK API #${parsed.error.error_code}: ${parsed.error.error_msg}`
      };
    }

    const items = (parsed.response && Array.isArray(parsed.response.items)) ? parsed.response.items : [];
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = getOrCreateSheet(ss, CONFIG.SHEETS.EVENTS, [
      'ID поста ВК',
      'Статус',
      'Закрепить',
      'Дата (ГГГГ-ММ-ДД)',
      'Подпись даты',
      'Тег',
      'Заголовок',
      'Краткий анонс',
      'Полный текст',
      'Фото URL',
      'Ссылка ВК',
      'Синхронизировано'
    ]);

    const existingRows = sheet.getLastRow() >= 2
      ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 12).getValues()
      : [];
    const existingById = {};
    for (let i = 0; i < existingRows.length; i++) {
      const existingId = String(existingRows[i][0] || '').trim();
      if (existingId) {
        existingById[existingId] = {
          rowNum: i + 2,
          status: String(existingRows[i][1] || 'Активно').trim(),
          pinned: String(existingRows[i][2] || 'Нет').trim()
        };
      }
    }

    const nowStamp = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');
    const newlyAddedEvents = [];

    for (let i = 0; i < items.length; i++) {
      const post = items[i];
      if (!post || !post.id || !post.owner_id) continue;

      const rawText = String(post.text || '').trim();
      if (!rawText) continue;

      const matchedTag = detectAfishaHashtag(rawText);
      if (!matchedTag) continue;

      const postId = `vk_${post.owner_id}_${post.id}`;
      const vkPostUrl = `https://vk.com/wall${post.owner_id}_${post.id}`;
      const photoUrl = extractBestVkPhotoUrl(post);
      const parsedText = parseVkPostToEventFields(rawText, matchedTag, post.date);

      const existing = existingById[postId];
      if (existing) {
        // Сохраняем ручной Статус (col 2) и Закрепить (col 3), обновляем текст/фото при правке поста в ВК
        sheet.getRange(existing.rowNum, 4, 1, 9).setValues([[
          parsedText.isoDate,
          parsedText.dateLabel,
          parsedText.tag,
          parsedText.title,
          parsedText.summary,
          parsedText.fullText,
          photoUrl,
          vkPostUrl,
          nowStamp
        ]]);
      } else {
        const newRow = [
          postId,
          'Активно',
          'Нет',
          parsedText.isoDate,
          parsedText.dateLabel,
          parsedText.tag,
          parsedText.title,
          parsedText.summary,
          parsedText.fullText,
          photoUrl,
          vkPostUrl,
          nowStamp
        ];
        sheet.appendRow(newRow);
        const addedRowNum = sheet.getLastRow();
        newlyAddedEvents.push({
          rowNum: addedRowNum,
          id: postId,
          title: parsedText.title,
          dateLabel: parsedText.dateLabel,
          isoDate: parsedText.isoDate,
          summary: parsedText.summary,
          fullText: parsedText.fullText,
          imageUrl: photoUrl,
          vkPostUrl: vkPostUrl,
          tag: parsedText.tag,
          pinned: false
        });
      }
    }

    if (notifyNew && newlyAddedEvents.length > 0 && CONFIG.TG_CHAT_ID_BANQUETS) {
      for (let j = 0; j < newlyAddedEvents.length; j++) {
        const ev = newlyAddedEvents[j];
        const notificationText = [
          '🎉 <b>Новый анонс из ВК уже на сайте!</b>',
          `<b>${escapeTgHtml(ev.title)}</b> (${escapeTgHtml(ev.dateLabel)})`,
          '',
          buildMapsSnippetHtml(ev)
        ].join('\n');

        sendTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, notificationText, {
          inline_keyboard: [
            [{ text: '↗ Открыть пост в ВК', url: ev.vkPostUrl }],
            [
              { text: '🙈 Скрыть с сайта', callback_data: `afi|hide|${ev.rowNum}` },
              { text: '🎉 Вся афиша', callback_data: 'afi|list' }
            ]
          ]
        });
      }
    }

    const activeCount = getActiveEventsForSite(ss).length;
    return {
      ok: true,
      checkedCount: items.length,
      addedCount: newlyAddedEvents.length,
      activeCount: activeCount,
      error: ''
    };
  } catch (err) {
    return {
      ok: false,
      checkedCount: 0,
      addedCount: 0,
      activeCount: 0,
      error: String(err)
    };
  }
}

function detectAfishaHashtag(text) {
  const lower = String(text || '').toLowerCase();
  const tags = CONFIG.AFISHA_HASHTAGS || ['#афиша', '#тусовка', '#мероприятие'];
  for (let i = 0; i < tags.length; i++) {
    const tag = String(tags[i]).toLowerCase();
    if (lower.indexOf(tag) !== -1) {
      return tag;
    }
  }
  return '';
}

function extractBestVkPhotoUrl(post) {
  const attachments = Array.isArray(post.attachments) ? post.attachments : [];
  for (let i = 0; i < attachments.length; i++) {
    const att = attachments[i];
    if (att && att.type === 'photo' && att.photo && Array.isArray(att.photo.sizes) && att.photo.sizes.length) {
      const sorted = att.photo.sizes.slice().sort(function (a, b) {
        return ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0));
      });
      if (sorted[0] && sorted[0].url) {
        return String(sorted[0].url);
      }
    }
  }
  for (let j = 0; j < attachments.length; j++) {
    const att = attachments[j];
    if (att && att.type === 'video' && att.video && Array.isArray(att.video.image) && att.video.image.length) {
      const imgs = att.video.image.slice().sort(function (a, b) {
        return ((b.width || 0) * (b.height || 0)) - ((a.width || 0) * (a.height || 0));
      });
      if (imgs[0] && imgs[0].url) {
        return String(imgs[0].url);
      }
    }
  }
  return '';
}

function parseVkPostToEventFields(rawText, matchedTag, postUnixSec) {
  const cleanedFull = String(rawText || '')
    .replace(/#(афиша|тусовка|мероприятие|волна_лаундж|волналаундж|череповец)\b/gi, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const lines = cleanedFull
    .split('\n')
    .map(function (line) { return line.trim(); })
    .filter(function (line) { return line.length > 0; });

  const title = truncateText(lines[0] || 'Событие в «Волна Лаундж»', 90);
  const bodyLines = lines.length > 1 ? lines.slice(1) : lines;
  const summary = truncateText(bodyLines.join(' '), 180);

  const dateInfo = extractEventDateFromText(cleanedFull, postUnixSec);
  let tag = 'Афиша';
  if (matchedTag === '#тусовка') tag = 'Вечеринка';
  if (matchedTag === '#мероприятие') tag = 'Мероприятие';

  return {
    title: title,
    summary: summary || title,
    fullText: cleanedFull || title,
    isoDate: dateInfo.isoDate,
    dateLabel: dateInfo.dateLabel,
    tag: tag
  };
}

function extractEventDateFromText(text, postUnixSec) {
  const baseDate = postUnixSec ? new Date(postUnixSec * 1000) : new Date();
  const baseYear = Number(Utilities.formatDate(baseDate, CONFIG.TIMEZONE, 'yyyy'));
  const baseMonth = Number(Utilities.formatDate(baseDate, CONFIG.TIMEZONE, 'MM'));

  // 1) ДД.ММ.ГГГГ или ДД.ММ
  const dotMatch = text.match(/\b(\d{1,2})\.(\d{1,2})(?:\.(\d{2,4}))?\b/);
  if (dotMatch) {
    const day = Number(dotMatch[1]);
    const month = Number(dotMatch[2]);
    let year = dotMatch[3] ? Number(dotMatch[3]) : baseYear;
    if (year < 100) year += 2000;
    if (!dotMatch[3] && month < baseMonth - 1) year += 1;
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate: iso, dateLabel: formatRuEventDateLabel(iso) };
    }
  }

  // 2) "15 мая", "28 ноября"
  const monthsMap = {
    'январ': 1, 'феврал': 2, 'март': 3, 'апрел': 4, 'ма': 5, 'июн': 6,
    'июл': 7, 'август': 8, 'сентябр': 9, 'октябр': 10, 'ноябр': 11, 'декабр': 12
  };
  const wordMatch = text.toLowerCase().match(/\b(\d{1,2})\s+(январ[яь]|феврал[яь]|март[а]?|апрел[яь]|ма[яй]|июн[яь]|июл[яь]|август[а]?|сентябр[яь]|октябр[яь]|ноябр[яь]|декабр[яь])\b/);
  if (wordMatch) {
    const day = Number(wordMatch[1]);
    const monthToken = wordMatch[2];
    let month = 0;
    for (const prefix in monthsMap) {
      if (monthToken.indexOf(prefix) === 0) {
        month = monthsMap[prefix];
        break;
      }
    }
    if (day >= 1 && day <= 31 && month >= 1 && month <= 12) {
      let year = baseYear;
      if (month < baseMonth - 1) year += 1;
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      return { isoDate: iso, dateLabel: formatRuEventDateLabel(iso) };
    }
  }

  return { isoDate: '', dateLabel: 'Скоро в «Волне»' };
}

function formatRuEventDateLabel(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return 'Скоро в «Волне»';
  const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  const weekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  return `${weekdays[dt.getDay()]}, ${Number(m[3])} ${months[Number(m[2]) - 1]}`;
}

/**
 * Возвращает активные события листа «Афиша» для сайта (doGet) и Telegram-бота
 */
function getActiveEventsForSite(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.EVENTS);
  if (!sheet || sheet.getLastRow() < 2) return [];

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 12).getValues();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const cutoffIso = Utilities.formatDate(yesterday, CONFIG.TIMEZONE, 'yyyy-MM-dd');

  const events = [];
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const id = String(r[0] || '').trim();
    const status = String(r[1] || 'Активно').trim().toLowerCase();
    if (!id || status !== 'активно') continue;

    const pinned = String(r[2] || '').trim().toLowerCase() === 'да';
    const isoDate = normalizeDateToIso(r[3]);
    if (isoDate && isoDate < cutoffIso && !pinned) {
      continue;
    }

    const title = String(r[6] || '').trim();
    const summary = String(r[7] || '').trim();
    const fullText = String(r[8] || '').trim();
    if (!title && !summary) continue;

    events.push({
      rowNum: i + 2,
      id: id,
      title: title || 'Событие в «Волна Лаундж»',
      dateLabel: String(r[4] || '').trim() || (isoDate ? formatRuEventDateLabel(isoDate) : 'Скоро в «Волне»'),
      isoDate: isoDate || undefined,
      tag: String(r[5] || '').trim() || 'Афиша',
      summary: summary || title,
      fullText: fullText || summary || title,
      imageUrl: String(r[9] || '').trim() || undefined,
      vkPostUrl: String(r[10] || '').trim() || `https://vk.com/${CONFIG.VK_GROUP_DOMAIN}`,
      pinned: pinned
    });
  }

  events.sort(function (a, b) {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (a.isoDate && b.isoDate && a.isoDate !== b.isoDate) {
      return a.isoDate < b.isoDate ? -1 : 1;
    }
    if (a.isoDate && !b.isoDate) return -1;
    if (!a.isoDate && b.isoDate) return 1;
    return b.rowNum - a.rowNum;
  });

  const limit = CONFIG.AFISHA_MAX_EVENTS_ON_SITE || 8;
  return events.slice(0, limit).map(function (ev) {
    return {
      id: ev.id,
      title: ev.title,
      dateLabel: ev.dateLabel,
      isoDate: ev.isoDate,
      summary: ev.summary,
      fullText: ev.fullText,
      imageUrl: ev.imageUrl,
      vkPostUrl: ev.vkPostUrl,
      tag: ev.tag,
      pinned: ev.pinned
    };
  });
}

function getActiveEventsWithRowNums(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.EVENTS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 12).getValues();
  const list = [];
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    if (String(r[1] || '').trim().toLowerCase() !== 'активно') continue;
    const isoDate = normalizeDateToIso(r[3]);
    list.push({
      rowNum: i + 2,
      id: String(r[0] || '').trim(),
      pinned: String(r[2] || '').trim().toLowerCase() === 'да',
      isoDate: isoDate,
      dateLabel: String(r[4] || '').trim() || (isoDate ? formatRuEventDateLabel(isoDate) : 'Скоро в «Волне»'),
      tag: String(r[5] || '').trim() || 'Афиша',
      title: String(r[6] || '').trim() || 'Событие в «Волна Лаундж»',
      summary: String(r[7] || '').trim(),
      fullText: String(r[8] || '').trim(),
      imageUrl: String(r[9] || '').trim(),
      vkPostUrl: String(r[10] || '').trim() || `https://vk.com/${CONFIG.VK_GROUP_DOMAIN}`
    });
  }
  return list.reverse().slice(0, 6);
}

function getEventByRow(ss, rowNum) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.EVENTS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return null;
  const r = sheet.getRange(rowNum, 1, 1, 12).getValues()[0];
  const isoDate = normalizeDateToIso(r[3]);
  return {
    rowNum: rowNum,
    id: String(r[0] || '').trim(),
    status: String(r[1] || '').trim(),
    pinned: String(r[2] || '').trim().toLowerCase() === 'да',
    isoDate: isoDate,
    dateLabel: String(r[4] || '').trim() || (isoDate ? formatRuEventDateLabel(isoDate) : 'Скоро в «Волне»'),
    tag: String(r[5] || '').trim() || 'Афиша',
    title: String(r[6] || '').trim() || 'Событие в «Волна Лаундж»',
    summary: String(r[7] || '').trim(),
    fullText: String(r[8] || '').trim(),
    imageUrl: String(r[9] || '').trim(),
    vkPostUrl: String(r[10] || '').trim() || `https://vk.com/${CONFIG.VK_GROUP_DOMAIN}`
  };
}

function setEventStatusByRow(ss, rowNum, newStatus) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.EVENTS);
  if (!sheet || rowNum < 2 || rowNum > sheet.getLastRow()) return '';
  const title = String(sheet.getRange(rowNum, 7).getValue() || '').trim();
  sheet.getRange(rowNum, 2).setValue(newStatus);
  return title || 'Событие';
}

/**
 * Возвращает расписание недели из листа «Расписание недели» для doGet()
 */
function getWeeklyScheduleForSite(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.SCHEDULE);
  if (!sheet || sheet.getLastRow() < 2) return [];

  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 7).getValues();
  const result = [];
  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const dayIndex = Number(r[0]);
    if (!Number.isInteger(dayIndex) || dayIndex < 1 || dayIndex > 7) continue;
    const title = String(r[4] || '').trim();
    const description = String(r[5] || '').trim();
    if (!title && !description) continue;
    result.push({
      dayIndex: dayIndex,
      shortDay: String(r[1] || '').trim(),
      dayLabel: String(r[2] || '').trim(),
      hours: String(r[3] || '').trim(),
      title: title,
      description: description,
      accentTag: String(r[6] || '').trim() || undefined
    });
  }

  return result.sort(function (a, b) { return a.dayIndex - b.dayIndex; });
}

/**
 * Формирует чистый готовый текст для копирования в «Яндекс Бизнес → Новости» и «2ГИС»
 */
function buildMapsSnippetHtml(ev) {
  const plainSnippet = [
    `${ev.title} — ${ev.dateLabel}`,
    '',
    truncateText(ev.fullText || ev.summary || ev.title, 480),
    '',
    '📍 Волна Лаундж • Череповец, ул. Социалистическая, 33 (18+)',
    '🌐 Меню и бронь: https://волна-лаундж.рф'
  ].join('\n');

  return [
    '📍 <b>Готовый текст для Яндекс Бизнеса (Новости) и 2ГИС</b>',
    '<i>Нажмите на блок ниже, чтобы скопировать в 1 тап, и вставьте в публикацию на картах:</i>',
    '',
    `<code>${escapeTgHtml(plainSnippet)}</code>`
  ].join('\n');
}

/**
 * Экран управления Афишей в Telegram-боте
 */
function renderAfishaScreen(ss, chatId, msgId, noticeHtml) {
  const events = getActiveEventsWithRowNums(ss);
  const vkTokenSet = Boolean(getVkServiceToken());
  const lines = ['🎉 <b>Афиша из ВКонтакте (@' + escapeTgHtml(CONFIG.VK_GROUP_DOMAIN) + ')</b>'];

  if (noticeHtml) {
    lines.push('', noticeHtml);
  }

  if (!vkTokenSet) {
    lines.push('', '⚠️ Не задан <code>VK_SERVICE_TOKEN</code> в Свойствах скрипта Google Apps Script.');
  }

  if (events.length === 0) {
    lines.push(
      '',
      'Активных анонсов пока нет.',
      'Опубликуйте пост в ВК с хэштегом <code>#афиша</code> (или <code>#тусовка</code>) и нажмите кнопку обновления ниже — событие сразу появится на сайте.'
    );
  } else {
    lines.push('', `Сейчас на сайте показано событий: <b>${events.length}</b>`, '');
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      const pinMark = ev.pinned ? '📌 ' : '';
      lines.push(`${i + 1}. ${pinMark}<b>${escapeTgHtml(ev.dateLabel)}</b> — ${escapeTgHtml(truncateText(ev.title, 65))}`);
    }
    lines.push('', 'Нажмите кнопку с 📍, чтобы получить готовый текст для Яндекс Карт и 2ГИС:');
  }

  const keyboardRows = [
    [{ text: '🔄 Подтянуть свежие посты из ВК', callback_data: 'afi|sync' }]
  ];

  for (let j = 0; j < events.length; j++) {
    const ev = events[j];
    keyboardRows.push([
      { text: `📍 Для Карт: ${truncateText(ev.title, 22)}`, callback_data: `afi|maps|${ev.rowNum}` },
      { text: '🙈 Скрыть', callback_data: `afi|hide|${ev.rowNum}` }
    ]);
  }

  keyboardRows.push([{ text: '◀ В главное меню', callback_data: 'adm|menu' }]);

  updateOrSendMessage(chatId, msgId, lines.join('\n'), { inline_keyboard: keyboardRows });
}

// ============================================================================
// МОДУЛЬ v3.2: АНКЕТЫ МЕРОПРИЯТИЙ (25 ВОПРОСОВ), GEMINI AI И GOOGLE КАЛЕНДАРЬ
// ============================================================================

const EVENT_BRIEF_HEADERS = [
  'Дата заполнения',                // 1 (A)
  '№ Анкеты',                       // 2 (B)
  'Статус',                         // 3 (C)
  'Источник',                       // 4 (D)
  '1. Мероприятие / компания',      // 5 (E)
  '2. Дата мероприятия',            // 6 (F)
  '3. Время (гости)',               // 7 (G)
  '4. Заезд подрядчиков',           // 8 (H)
  '5. Кол-во гостей',               // 9 (I)
  '6. ЛПР (ФИО и телефон)',         // 10 (J)
  '7. Формат закрытия',             // 11 (K)
  '8. Рассадка и этажи',            // 12 (L)
  '9. Декор и фотозона',            // 13 (M)
  '10. Велком-дринк',               // 14 (N)
  '11. Программа и тайминг',        // 15 (O)
  '12. Алкоголь',                   // 16 (P)
  '13. Завоз алкоголя',             // 17 (Q)
  '14. Коктейли из алкоголя',       // 18 (R)
  '15. Предзаказ соков/газировки',  // 19 (S)
  '16. Посуда (стекло/пластик)',    // 20 (T)
  '17. Еда, кейтеринг, торт',       // 21 (U)
  '18. Кальяны (формат)',           // 22 (V)
  '19. Лимит кальянов / зоны',      // 23 (W)
  '20. Подрядчики',                 // 24 (X)
  '21. Оборудование и музыка',      // 25 (Y)
  '22. Караоке / доп. активности',  // 26 (Z)
  '23. Дедлайн плейлиста/медиа',    // 27 (AA)
  '24. Оплата и реквизиты',         // 28 (AB)
  '25. Правила (18+) и ЛПР подтв.', // 29 (AC)
  'Полный ИИ-план (управляющий)',   // 30 (AD)
  'Чистый бриф для команды',        // 31 (AE)
  'ID события Google Календаря'     // 32 (AF)
];

const BRIEF_COL = {
  CREATED: 1,
  ID: 2,
  STATUS: 3,
  SOURCE: 4,
  EVENT_NAME: 5,
  EVENT_DATE: 6,
  EVENT_TIME: 7,
  SETUP_TIME: 8,
  GUESTS: 9,
  LPR: 10,
  CLOSURE: 11,
  SEATING: 12,
  DECOR: 13,
  WELCOME: 14,
  TIMELINE: 15,
  ALCOHOL: 16,
  ALCOHOL_DELIVERY: 17,
  COCKTAILS: 18,
  DRINKS_PREORDER: 19,
  GLASSWARE: 20,
  FOOD_CAKE: 21,
  HOOKAH: 22,
  HOOKAH_LIMIT: 23,
  CONTRACTORS: 24,
  EQUIPMENT: 25,
  KARAOKE: 26,
  MEDIA_DEADLINE: 27,
  PAYMENT: 28,
  RULES_OK: 29,
  AI_FULL_PLAN: 30,
  TEAM_BRIEF: 31,
  CALENDAR_EVENT_ID: 32
};

function getOrCreateEventBriefsSheet(ss) {
  return getOrCreateSheet(ss, CONFIG.SHEETS.BRIEFS, EVENT_BRIEF_HEADERS);
}

/**
 * Приём 25-вопросной анкеты мероприятия с сайта (POST type === 'event_brief')
 */
function handleWebsiteEventBrief(data) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = getOrCreateEventBriefsSheet(ss);

  const briefId = String(data.briefId || ('#BR-' + Math.floor(1000 + Math.random() * 9000))).trim();
  const eventName = String(data.eventName || 'Мероприятие без названия').trim();
  const eventDateIso = normalizeDateToIso(data.eventDate || '') || String(data.eventDate || '').trim();
  const eventDateRu = eventDateIso && /^\d{4}-\d{2}-\d{2}$/.test(eventDateIso)
    ? formatIsoToRu(eventDateIso)
    : String(data.eventDateFormatted || data.eventDate || 'Не указана').trim();

  if (isDuplicateSubmission('brief_' + briefId + '_' + eventDateIso + '_' + eventName.slice(0, 20))) {
    return;
  }

  const nowStr = Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm');
  const sourceLabel = resolveSourceLabel(data);

  const rowValues = [
    nowStr,
    briefId,
    'Новая',
    sourceLabel,
    eventName,
    eventDateRu,
    String(data.eventTimeRange || 'Не указано').trim(),
    String(data.setupArrivalTime || 'Не указано').trim(),
    String(data.guestsCount || 'Не указано').trim(),
    String(data.decisionMaker || 'Не указано').trim(),
    String(data.closureFormat || 'Не указано').trim(),
    String(data.seatingWishes || 'Не указано').trim(),
    String(data.decorAndPhotozone || 'Не указано').trim(),
    String(data.welcomeDrink || 'Не указано').trim(),
    String(data.programTimeline || 'Не указано').trim(),
    String(data.alcoholFormat || 'Не указано').trim(),
    String(data.alcoholDeliveryTiming || 'Не указано').trim(),
    String(data.guestAlcoholCocktails || 'Не указано').trim(),
    String(data.drinksPreorder || 'Не указано').trim(),
    String(data.glasswareFormat || 'Не указано').trim(),
    String(data.foodCateringCake || 'Не указано').trim(),
    String(data.hookahFormat || 'Не указано').trim(),
    String(data.hookahLimitAndZones || 'Не указано').trim(),
    String(data.contractors || 'Не указано').trim(),
    String(data.equipmentNeeds || 'Не указано').trim(),
    String(data.karaokeOrExtra || 'Нет').trim(),
    String(data.playlistDeadline || 'Не указано').trim(),
    String(data.paymentAndRequisites || 'Не указано').trim(),
    data.rulesConfirmed ? 'Да' : 'Нет',
    '',
    '',
    ''
  ];

  sheet.appendRow(rowValues);
  const rowNum = sheet.getLastRow();
  const siteAiPlanSummary = String(data.aiPlanSummary || '').trim();

  // Предварительная смета из калькулятора (единая воронка: Калькулятор → Опросник → Бронь)
  const est = data.estimate && typeof data.estimate === 'object' ? data.estimate : null;
  const hasEstimateData = !!(est && (Number(est.totalCost) > 0 || Number(est.rentCost) > 0));
  let estimatePlainBlock = '';
  let estimateHtmlBlock = '';
  let estimateCaptionHtml = '';

  if (hasEstimateData) {
    const formatLabel = String(est.formatLabel || 'Площадка').trim();
    const hours = Number(est.hours || 6);
    const rentCost = formatPdfRub(est.rentCost);
    const kitchenSummary = String(est.kitchenSummary || 'Кухня').trim();
    const kitchenCost = formatPdfRub(est.kitchenCost);
    const totalCost = formatPdfRub(est.totalCost);
    const prepay = formatPdfRub(est.prepay);
    const selectedItemsText = String(est.selectedItemsText || '').trim();

    estimatePlainBlock =
      '\n\nПРЕДВАРИТЕЛЬНАЯ СМЕТА ИЗ КАЛЬКУЛЯТОРА:\n' +
      `Площадка: ${formatLabel} (${hours} ч) — аренда ${rentCost}\n` +
      `Кухня (${kitchenSummary}): ${kitchenCost}\n` +
      `Итого по смете: ${totalCost} · Предоплата 50% аренды: ${prepay}` +
      (selectedItemsText ? '\nВыбранные блюда:\n' + selectedItemsText.slice(0, 1200) : '');

    estimateHtmlBlock =
      '💰 <b>СМЕТА ИЗ КАЛЬКУЛЯТОРА</b>\n' +
      `• Площадка: ${escapeTgHtml(formatLabel)} (${hours} ч) — <b>${rentCost}</b>\n` +
      `• Кухня (${escapeTgHtml(kitchenSummary)}): <b>${kitchenCost}</b>\n` +
      `• <b>Итого: ${totalCost}</b> · Предоплата 50% аренды: <b>${prepay}</b>\n` +
      (selectedItemsText
        ? `\n🍽 <i>Выбранные блюда:</i>\n${escapeTgHtml(selectedItemsText.slice(0, 900))}\n`
        : '') +
      '\n';

    estimateCaptionHtml = [
      `📄 <b>Смета банкета ${escapeTgHtml(briefId)}</b>`,
      `📅 Дата банкета: <b>${escapeTgHtml(eventDateRu)}</b> (${escapeTgHtml(rowValues[BRIEF_COL.TIME_RANGE - 1])})`,
      `🎉 ${escapeTgHtml(eventName)} · ${escapeTgHtml(rowValues[BRIEF_COL.GUESTS - 1])}`,
      `🏛 ${escapeTgHtml(formatLabel)} (${hours} ч): <b>${rentCost}</b>`,
      `🍽 Кухня (${escapeTgHtml(kitchenSummary)}): <b>${kitchenCost}</b>`,
      `💰 <b>Итого: ${totalCost}</b> · Предоплата 50% аренды: <b>${prepay}</b>`,
    ].join('\n');
  }

  const pendingClarifications = Array.isArray(data.pending_clarification)
    ? data.pending_clarification
        .map(function (item) { return String(item || '').trim(); })
        .filter(Boolean)
    : [];
  const leadIntentLabel = String(data.lead_intent || '') === 'price_inquiry'
    ? 'Приценивается / дата в выборе'
    : 'Готов к бронированию';
  const vipNotes = String(data.vipOrAllergies || '').trim();
  const preferredChannel = String(data.preferredContactChannel || '').trim();
  const foodServingStyle = String(data.foodServingStyle || '').trim();
  const alcoholBottleServing = String(data.alcoholBottleServing || '').trim();
  const extraBarOrdersPolicy = String(data.extraBarOrdersPolicy || '').trim();
  const contractorHospitality = String(data.contractorHospitality || '').trim();
  const additionalWishes = String(data.additionalWishes || '').trim();

  const pendingPlainBlock = pendingClarifications.length > 0
    ? '\n\nПУНКТЫ ДЛЯ УТОЧНЕНИЯ У ЗАКАЗЧИКА (отмечены как «Пока не решили / Нужен совет»):\n' +
      pendingClarifications.map(function (item) { return '- ' + item; }).join('\n')
    : '';

  const extraDetailsPlainLines = [
    vipNotes && vipNotes !== 'Нет' ? 'ОСОБЫЕ ГОСТИ / VIP / АЛЛЕРГИИ: ' + vipNotes : '',
    foodServingStyle ? 'ФОРМАТ ПОДАЧИ ЕДЫ: ' + foodServingStyle : '',
    alcoholBottleServing ? 'ПОДАЧА БУТЫЛОК АЛКОГОЛЯ: ' + alcoholBottleServing : '',
    extraBarOrdersPolicy ? 'ДОП. ЗАКАЗЫ НА БАРЕ СВЕРХ БЮДЖЕТА: ' + extraBarOrdersPolicy : '',
    contractorHospitality ? 'ПИТАНИЕ И МЕСТО ДЛЯ ПОДРЯДЧИКОВ: ' + contractorHospitality : '',
    additionalWishes ? 'ДОП. ПОЖЕЛАНИЯ ЗАКАЗЧИКА: ' + additionalWishes : ''
  ].filter(Boolean);

  const extraDetailsPlainBlock = extraDetailsPlainLines.length > 0
    ? '\n\nДОПОЛНИТЕЛЬНЫЕ УТОЧНЕНИЯ ПО ОРГАНИЗАЦИИ:\n' + extraDetailsPlainLines.join('\n')
    : '';

  const pendingHtmlBlock = pendingClarifications.length > 0
    ? '⚠️ <b>ДОУТОЧНИТЬ У ЗАКАЗЧИКА (выбрано «пока не решили»):</b>\n' +
      pendingClarifications.map(function (item) { return '• ' + escapeTgHtml(item); }).join('\n') +
      '\n\n'
    : '';

  const rawPromptText =
    buildRawBriefTextFromRow(rowValues) +
    extraDetailsPlainBlock +
    pendingPlainBlock +
    estimatePlainBlock +
    (siteAiPlanSummary
      ? '\n\nРЕКОМЕНДАЦИИ ПО МЕНЮ И ТАЙМИНГУ (уже показаны заказчику на сайте):\n' +
        siteAiPlanSummary
      : '');
  const aiResult = generateEventBriefWithGemini(rawPromptText);

  let briefBodyHtml = '';
  let teamBriefHtml = '';

  if (aiResult.ok && aiResult.html) {
    briefBodyHtml = aiResult.html;
    if (siteAiPlanSummary) {
      briefBodyHtml +=
        '\n\n🍽 <b>РЕКОМЕНДАЦИИ МЕНЮ ДЛЯ ЗАКАЗЧИКА (с сайта)</b>\n' +
        escapeTgHtml(siteAiPlanSummary.slice(0, 1800));
    }
    teamBriefHtml = extractTeamBriefFromAiHtml(aiResult.html, rowValues);
  } else {
    briefBodyHtml = buildFallbackManagerCardHtml(rowValues, aiResult.error);
    if (siteAiPlanSummary) {
      briefBodyHtml +=
        '\n\n🍽 <b>РЕКОМЕНДАЦИИ МЕНЮ И ТАЙМИНГА (Gemini с сайта)</b>\n' +
        escapeTgHtml(siteAiPlanSummary.slice(0, 2200));
    }
    teamBriefHtml = buildFallbackTeamBriefHtml(rowValues);
  }

  const fullStoredPlanHtml = estimateHtmlBlock + pendingHtmlBlock + briefBodyHtml;
  sheet.getRange(rowNum, BRIEF_COL.AI_FULL_PLAN).setValue(fullStoredPlanHtml);
  sheet.getRange(rowNum, BRIEF_COL.TEAM_BRIEF).setValue(teamBriefHtml);

  const chatId = CONFIG.TG_CHAT_ID_BANQUETS;
  if (!chatId) return;

  // === СООБЩЕНИЕ №1: PDF-документ со сметой (блюда или ориентир кухни — без ИИ-списка) ===
  let pdfSent = false;
  if (hasEstimateData) {
    try {
      const pdfBlob = buildBanquetEstimatePdfBlob({
        briefId: briefId,
        eventName: eventName,
        eventDateRu: eventDateRu,
        eventTimeRange: rowValues[BRIEF_COL.TIME_RANGE - 1],
        guestsCount: rowValues[BRIEF_COL.GUESTS - 1],
        decisionMaker: rowValues[BRIEF_COL.LPR - 1],
        estimate: est
      });
      pdfSent = sendTelegramDocument(chatId, pdfBlob, estimateCaptionHtml);
    } catch (pdfErr) {
      Logger.log('buildBanquetEstimatePdfBlob error: ' + pdfErr);
      pdfSent = false;
    }
  }

  // === СООБЩЕНИЕ №2: Отдельное сообщение с анкетой, датой и списком «Доуточнить» + кнопки управления ===
  const briefHeaderLines = [
    `📝 <b>Анкета банкета ${escapeTgHtml(briefId)}</b> (${escapeTgHtml(leadIntentLabel)})`,
    `📅 <b>Дата банкета: ${escapeTgHtml(eventDateRu)}</b> · ${escapeTgHtml(rowValues[BRIEF_COL.TIME_RANGE - 1])}`,
    `🎉 ${escapeTgHtml(eventName)} · ${escapeTgHtml(rowValues[BRIEF_COL.GUESTS - 1])}`,
    `👤 Контакт: ${escapeTgHtml(rowValues[BRIEF_COL.LPR - 1])}${preferredChannel ? ' · Ответить в ' + escapeTgHtml(preferredChannel) : ''}`,
    extraBarOrdersPolicy ? `🍸 Доп. заказы на баре: ${escapeTgHtml(extraBarOrdersPolicy)}` : '',
    alcoholBottleServing ? `🍾 Подача бутылок: ${escapeTgHtml(alcoholBottleServing)}` : '',
    foodServingStyle ? `🍽 Подача еды: ${escapeTgHtml(foodServingStyle)}` : '',
    contractorHospitality ? `🎤 Подрядчики (питание/место): ${escapeTgHtml(contractorHospitality)}` : '',
    vipNotes && vipNotes !== 'Нет' ? `⭐ Особые пожелания / аллергии: ${escapeTgHtml(vipNotes)}` : '',
    additionalWishes ? `💬 Доп. пожелания: ${escapeTgHtml(additionalWishes)}` : '',
    pdfSent
      ? `<i>Источник: ${escapeTgHtml(sourceLabel)} · PDF-смета отправлена документом выше 👆</i>`
      : `<i>Источник: ${escapeTgHtml(sourceLabel)}</i>`,
  ].filter(Boolean);

  // Если PDF не удалось сформировать — прикрепляем текстовую смету в резервном режиме
  const message2Body = (pdfSent ? '' : estimateHtmlBlock) + pendingHtmlBlock + briefBodyHtml;

  sendLongTelegramHtml(
    chatId,
    briefHeaderLines.join('\n') + '\n\n' + message2Body,
    buildEventBriefKeyboard(rowNum, rowValues)
  );
}

function buildRawBriefTextFromRow(row) {
  const lines = [];
  for (let i = BRIEF_COL.EVENT_NAME; i <= BRIEF_COL.RULES_OK; i++) {
    const label = EVENT_BRIEF_HEADERS[i - 1] || ('Вопрос ' + i);
    const val = String(row[i - 1] || 'Не указано').trim() || 'Не указано';
    lines.push(label + ': ' + val);
  }
  return lines.join('\n');
}

/**
 * Вызов Gemini API (gemini-2.5-flash) с системным промптом «Операционный директор „Волны“»
 */
function generateEventBriefWithGemini(rawAnswersText) {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    return {
      ok: false,
      error: 'Не задано свойство скрипта GEMINI_API_KEY (Настройки проекта → Свойства скрипта).'
    };
  }

  const endpoint =
    'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(CONFIG.GEMINI_MODEL) +
    ':generateContent?key=' +
    encodeURIComponent(apiKey);

  const payload = {
    systemInstruction: {
      parts: [{ text: EVENT_BRIEF_SYSTEM_PROMPT }]
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text:
              'Ниже ответы заказчика из анкеты мероприятия «Волна Лаундж». Сформируй план строго в 4 блоках (HTML для Telegram, без Markdown):\n\n' +
              rawAnswersText
          }
        ]
      }
    ],
    generationConfig: {
      temperature: 0.25,
      maxOutputTokens: 2048
    }
  };

  try {
    const response = UrlFetchApp.fetch(endpoint, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true
    });

    const statusCode = response.getResponseCode();
    const bodyText = response.getContentText() || '';
    if (statusCode < 200 || statusCode >= 300) {
      Logger.log('Gemini HTTP ' + statusCode + ': ' + bodyText.slice(0, 400));
      return {
        ok: false,
        error: 'Gemini API вернул HTTP ' + statusCode + '.'
      };
    }

    const parsed = JSON.parse(bodyText);
    const candidate = parsed && parsed.candidates && parsed.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    let rawOut = '';
    if (Array.isArray(parts)) {
      rawOut = parts.map(function (p) { return String(p.text || ''); }).join('\n').trim();
    }
    if (!rawOut) {
      return { ok: false, error: 'Gemini API вернул пустой ответ.' };
    }

    return {
      ok: true,
      html: sanitizeTelegramHtmlFromAi(rawOut)
    };
  } catch (err) {
    Logger.log('Gemini call error: ' + err);
    return {
      ok: false,
      error: 'Ошибка запроса к Gemini API: ' + String(err)
    };
  }
}

/**
 * Очищает HTML от неподдерживаемых тегов Telegram и случайных markdown-обёрток
 */
function sanitizeTelegramHtmlFromAi(raw) {
  let text = String(raw || '').trim();
  text = text.replace(/^```(?:html)?\s*/i, '').replace(/\s*```$/i, '').trim();
  // Заменяем случайные **жирный** на <b>жирный</b>
  text = text.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  // Убираем неподдерживаемые HTML-теги, оставляя только <b>, <i>, <u>, <code>
  text = text.replace(/<\/?(?!b\b|i\b|u\b|code\b)[a-z][a-z0-9]*(?:\s[^>]*)?>/gi, '');
  return text.trim();
}

/**
 * Вырезает блок управляющего (финансы, ЛПР, красные флаги) и оставляет
 * чистый рабочий бриф для персонала: Тайминг + Бар + Кальянная/Зал/Техника.
 */
function extractTeamBriefFromAiHtml(fullAiHtml, row) {
  const title = String(row[BRIEF_COL.EVENT_NAME - 1] || 'Мероприятие').trim();
  const dateStr = String(row[BRIEF_COL.EVENT_DATE - 1] || '').trim();
  const timeStr = String(row[BRIEF_COL.EVENT_TIME - 1] || '').trim();
  const guestsStr = String(row[BRIEF_COL.GUESTS - 1] || '').trim();
  const closureStr = String(row[BRIEF_COL.CLOSURE - 1] || '').trim();

  const header = [
    `🌊 <b>БРИФ ДЛЯ КОМАНДЫ «ВОЛНА ЛАУНДЖ»</b>`,
    `📌 <b>${escapeTgHtml(title)}</b>`,
    `📅 ${escapeTgHtml(dateStr)} · 🕒 ${escapeTgHtml(timeStr)} · 👥 ${escapeTgHtml(guestsStr)}`,
    `🏠 ${escapeTgHtml(closureStr)}`,
    ''
  ].join('\n');

  const source = String(fullAiHtml || '');
  const idxTiming = source.indexOf('⏱');
  const idxBar = source.indexOf('🍸');
  const idxHookah = source.indexOf('💨');

  const startPositions = [idxTiming, idxBar, idxHookah].filter(function (i) { return i >= 0; });
  if (startPositions.length > 0) {
    const startIdx = Math.min.apply(null, startPositions);
    const body = source.slice(startIdx).trim();
    if (body.length > 40) {
      return header + body;
    }
  }

  return buildFallbackTeamBriefHtml(row);
}

function buildFallbackManagerCardHtml(row, aiError) {
  const errNote = aiError
    ? `⚠️ <i>ИИ-разбор временно не выполнен (${escapeTgHtml(aiError)}). Ниже структурированные ответы заказчика:</i>\n\n`
    : '';
  return (
    errNote +
    '📋 <b>КАРТОЧКА УПРАВЛЯЮЩЕГО</b>\n' +
    `• <b>Мероприятие:</b> ${escapeTgHtml(row[BRIEF_COL.EVENT_NAME - 1])}\n` +
    `• <b>Дата и время:</b> ${escapeTgHtml(row[BRIEF_COL.EVENT_DATE - 1])} · ${escapeTgHtml(row[BRIEF_COL.EVENT_TIME - 1])}\n` +
    `• <b>Заезд подрядчиков:</b> ${escapeTgHtml(row[BRIEF_COL.SETUP_TIME - 1])}\n` +
    `• <b>Гости:</b> ${escapeTgHtml(row[BRIEF_COL.GUESTS - 1])} (вход строго 18+)\n` +
    `• <b>ЛПР:</b> ${escapeTgHtml(row[BRIEF_COL.LPR - 1])}\n` +
    `• <b>Формат:</b> ${escapeTgHtml(row[BRIEF_COL.CLOSURE - 1])}\n` +
    `• <b>Оплата и реквизиты:</b> ${escapeTgHtml(row[BRIEF_COL.PAYMENT - 1])}\n\n` +
    buildFallbackTeamBriefBody(row)
  );
}

function buildFallbackTeamBriefHtml(row) {
  return [
    `🌊 <b>БРИФ ДЛЯ КОМАНДЫ «ВОЛНА ЛАУНДЖ»</b>`,
    `📌 <b>${escapeTgHtml(row[BRIEF_COL.EVENT_NAME - 1])}</b>`,
    `📅 ${escapeTgHtml(row[BRIEF_COL.EVENT_DATE - 1])} · 🕒 ${escapeTgHtml(row[BRIEF_COL.EVENT_TIME - 1])} · 👥 ${escapeTgHtml(row[BRIEF_COL.GUESTS - 1])}`,
    `🏠 ${escapeTgHtml(row[BRIEF_COL.CLOSURE - 1])}`,
    '',
    buildFallbackTeamBriefBody(row)
  ].join('\n');
}

function buildFallbackTeamBriefBody(row) {
  return [
    '⏱ <b>ЕДИНЫЙ ТАЙМИНГ</b>',
    `• Заезд на подготовку: ${escapeTgHtml(row[BRIEF_COL.SETUP_TIME - 1])}`,
    `• Велком: ${escapeTgHtml(row[BRIEF_COL.WELCOME - 1])}`,
    `• Программа: ${escapeTgHtml(row[BRIEF_COL.TIMELINE - 1])}`,
    '',
    '🍸 <b>БРИФ ДЛЯ БАРА</b>',
    `• Алкоголь: ${escapeTgHtml(row[BRIEF_COL.ALCOHOL - 1])} (завоз: ${escapeTgHtml(row[BRIEF_COL.ALCOHOL_DELIVERY - 1])})`,
    `• Коктейли: ${escapeTgHtml(row[BRIEF_COL.COCKTAILS - 1])}`,
    `• Соки/газировка: ${escapeTgHtml(row[BRIEF_COL.DRINKS_PREORDER - 1])}`,
    `• Посуда: ${escapeTgHtml(row[BRIEF_COL.GLASSWARE - 1])}`,
    '',
    '💨 <b>БРИФ ДЛЯ КАЛЬЯННОЙ, ЗАЛА И ТЕХНИКИ</b>',
    `• Кальяны: ${escapeTgHtml(row[BRIEF_COL.HOOKAH - 1])} (${escapeTgHtml(row[BRIEF_COL.HOOKAH_LIMIT - 1])})`,
    `• Рассадка: ${escapeTgHtml(row[BRIEF_COL.SEATING - 1])}`,
    `• Декор: ${escapeTgHtml(row[BRIEF_COL.DECOR - 1])}`,
    `• Еда / кейтеринг / торт: ${escapeTgHtml(row[BRIEF_COL.FOOD_CAKE - 1])}`,
    `• Подрядчики: ${escapeTgHtml(row[BRIEF_COL.CONTRACTORS - 1])}`,
    `• Техника и музыка: ${escapeTgHtml(row[BRIEF_COL.EQUIPMENT - 1])} · Караоке: ${escapeTgHtml(row[BRIEF_COL.KARAOKE - 1])}`,
    `• Плейлист / медиа: ${escapeTgHtml(row[BRIEF_COL.MEDIA_DEADLINE - 1])}`
  ].join('\n');
}

function buildEventBriefKeyboard(rowNum, row) {
  const status = String(row[BRIEF_COL.STATUS - 1] || 'Новая').trim();
  const hasCal = Boolean(String(row[BRIEF_COL.CALENDAR_EVENT_ID - 1] || '').trim());
  return {
    inline_keyboard: [
      [{ text: '📋 Сформировать бриф для команды (в ЛС)', callback_data: `brief|team|${rowNum}` }],
      [
        { text: '🔄 Обновить бриф из таблицы', callback_data: `brief|regen|${rowNum}` },
        { text: hasCal ? '✅ В календаре (обновить)' : '📅 Добавить в календарь', callback_data: `brief|cal|${rowNum}` }
      ],
      [
        { text: '🔒 Закрыть дату на сайте', callback_data: `brief|close|${rowNum}` },
        { text: status === 'Согласовано' ? '✅ Согласовано' : '✅ Отметить согласованным', callback_data: `brief|st|ok|${rowNum}` }
      ],
      [{ text: '📝 Все анкеты мероприятий', callback_data: 'adm|briefs' }]
    ]
  };
}

/**
 * Безопасная отправка длинного HTML-сообщения в Telegram (режет на части до 3900 символов)
 */
function sendLongTelegramHtml(chatId, htmlText, keyboard) {
  const text = String(htmlText || '').trim();
  if (text.length <= 3900) {
    sendTelegramMessage(chatId, text, keyboard);
    return;
  }

  const chunks = [];
  let remaining = text;
  while (remaining.length > 3900) {
    let splitAt = remaining.lastIndexOf('\n\n', 3900);
    if (splitAt < 1000) splitAt = remaining.lastIndexOf('\n', 3900);
    if (splitAt < 1000) splitAt = 3900;
    chunks.push(remaining.slice(0, splitAt).trim());
    remaining = remaining.slice(splitAt).trim();
  }
  if (remaining) chunks.push(remaining);

  for (let i = 0; i < chunks.length; i++) {
    const isLast = i === chunks.length - 1;
    sendTelegramMessage(chatId, chunks[i], isLast ? keyboard : undefined);
  }
}

function getEventBriefsList(ss, onlyOpen) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.BRIEFS);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, EVENT_BRIEF_HEADERS.length).getValues();
  const list = [];
  for (let i = data.length - 1; i >= 0; i--) {
    const r = data[i];
    const id = String(r[BRIEF_COL.ID - 1] || '').trim();
    const name = String(r[BRIEF_COL.EVENT_NAME - 1] || '').trim();
    if (!id && !name) continue;
    const status = String(r[BRIEF_COL.STATUS - 1] || 'Новая').trim();
    if (onlyOpen && (status === 'Проведено' || status === 'Отмена')) {
      continue;
    }
    list.push({
      rowNum: i + 2,
      id: id || ('#' + (i + 2)),
      status: status,
      name: name || 'Без названия',
      date: String(r[BRIEF_COL.EVENT_DATE - 1] || '').trim(),
      guests: String(r[BRIEF_COL.GUESTS - 1] || '').trim()
    });
  }
  return list;
}

function renderEventBriefsListScreen(ss, chatId, msgId) {
  const list = getEventBriefsList(ss, false).slice(0, 8);
  const lines = ['📝 <b>Анкеты мероприятий (последние 8)</b>'];

  if (list.length === 0) {
    lines.push(
      '',
      'Анкет пока нет. Отправьте заказчику прямую ссылку:',
      '<code>https://волна-лаундж.рф/#brief</code>'
    );
  } else {
    lines.push('', 'Нажмите на анкету, чтобы открыть ИИ-план или сформировать бриф для команды:', '');
    list.forEach(function (item, idx) {
      lines.push(
        `${idx + 1}. <b>${escapeTgHtml(item.date)}</b> — ${escapeTgHtml(truncateText(item.name, 42))} (${escapeTgHtml(item.guests)}) · <i>${escapeTgHtml(item.status)}</i>`
      );
    });
  }

  const keyboardRows = list.map(function (item) {
    return [
      {
        text: `📝 ${item.date} · ${truncateText(item.name, 26)}`,
        callback_data: `brief|open|${item.rowNum}`
      }
    ];
  });
  keyboardRows.push([{ text: '◀ В главное меню', callback_data: 'adm|menu' }]);

  updateOrSendMessage(chatId, msgId, lines.join('\n'), { inline_keyboard: keyboardRows });
}

function handleEventBriefCallback(cb, ss, chatId, msgId, parts) {
  const sub = parts[1];
  const sheet = getOrCreateEventBriefsSheet(ss);

  if (sub === 'st') {
    const stKey = parts[2];
    const rowNum = Number(parts[3]);
    const nextStatus = BRIEF_STATUS_MAP[stKey];
    if (!nextStatus || !rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) {
      answerCallbackQuery(cb.id, 'Анкета не найдена');
      return;
    }
    sheet.getRange(rowNum, BRIEF_COL.STATUS).setValue(nextStatus);
    const row = sheet.getRange(rowNum, 1, 1, EVENT_BRIEF_HEADERS.length).getValues()[0];
    editTelegramMessageMarkup(chatId, msgId, buildEventBriefKeyboard(rowNum, row));
    answerCallbackQuery(cb.id, `✅ Статус обновлён: ${nextStatus}`);
    return;
  }

  const rowNum = Number(parts[2]);
  if (!rowNum || rowNum < 2 || rowNum > sheet.getLastRow()) {
    answerCallbackQuery(cb.id, 'Строка анкеты не найдена');
    return;
  }

  const row = sheet.getRange(rowNum, 1, 1, EVENT_BRIEF_HEADERS.length).getValues()[0];
  const briefId = String(row[BRIEF_COL.ID - 1] || '').trim();
  const eventName = String(row[BRIEF_COL.EVENT_NAME - 1] || 'Мероприятие').trim();
  const eventDateRu = String(row[BRIEF_COL.EVENT_DATE - 1] || '').trim();

  if (sub === 'open') {
    answerCallbackQuery(cb.id, '');
    const savedPlan =
      String(row[BRIEF_COL.AI_FULL_PLAN - 1] || '').trim() ||
      buildFallbackManagerCardHtml(row, '');
    const header =
      `📝 <b>Анкета ${escapeTgHtml(briefId)}</b> (${escapeTgHtml(row[BRIEF_COL.STATUS - 1] || 'Новая')})\n\n`;
    sendLongTelegramHtml(chatId, header + savedPlan, buildEventBriefKeyboard(rowNum, row));
    return;
  }

  // Строго в ЛС управляющего: чистый бриф для ручной пересылки сотрудникам
  if (sub === 'team') {
    answerCallbackQuery(cb.id, '📋 Отправляю чистый бриф для команды вам в ЛС…');
    let teamBrief = String(row[BRIEF_COL.TEAM_BRIEF - 1] || '').trim();
    if (!teamBrief) {
      const fullPlan = String(row[BRIEF_COL.AI_FULL_PLAN - 1] || '').trim();
      teamBrief = fullPlan
        ? extractTeamBriefFromAiHtml(fullPlan, row)
        : buildFallbackTeamBriefHtml(row);
      sheet.getRange(rowNum, BRIEF_COL.TEAM_BRIEF).setValue(teamBrief);
    }

    sendLongTelegramHtml(
      chatId,
      teamBrief + '\n\n<i>👆 Готово к пересылке команде (без финансовых деталей и красных флагов).</i>',
      {
        inline_keyboard: [
          [{ text: '🔄 Пересобрать из таблицы', callback_data: `brief|regen|${rowNum}` }],
          [{ text: '📝 Все анкеты', callback_data: 'adm|briefs' }]
        ]
      }
    );
    return;
  }

  // Перегенерация через Gemini после ручных правок в Google Таблице
  if (sub === 'regen') {
    answerCallbackQuery(cb.id, '🔄 Обновляю ИИ-бриф по данным из таблицы…');
    const rawPromptText = buildRawBriefTextFromRow(row);
    const aiRes = generateEventBriefWithGemini(rawPromptText);
    const newFullPlan = aiRes.ok && aiRes.html
      ? aiRes.html
      : buildFallbackManagerCardHtml(row, aiRes.error);
    const newTeamBrief = aiRes.ok && aiRes.html
      ? extractTeamBriefFromAiHtml(newFullPlan, row)
      : buildFallbackTeamBriefHtml(row);

    sheet.getRange(rowNum, BRIEF_COL.AI_FULL_PLAN).setValue(newFullPlan);
    sheet.getRange(rowNum, BRIEF_COL.TEAM_BRIEF).setValue(newTeamBrief);

    sendLongTelegramHtml(
      chatId,
      `🔄 <b>Обновлённый план для ${escapeTgHtml(briefId)}</b> (${escapeTgHtml(eventName)})\n\n` + newFullPlan,
      buildEventBriefKeyboard(rowNum, row)
    );
    return;
  }

  // Добавление события в Google Календарь
  if (sub === 'cal') {
    const calRes = createOrUpdateGoogleCalendarEventFromBrief(sheet, rowNum, row);
    if (calRes.ok) {
      const refreshedRow = sheet.getRange(rowNum, 1, 1, EVENT_BRIEF_HEADERS.length).getValues()[0];
      editTelegramMessageMarkup(chatId, msgId, buildEventBriefKeyboard(rowNum, refreshedRow));
      answerCallbackQuery(cb.id, '📅 Событие добавлено в Google Календарь!');
      sendTelegramMessage(
        chatId,
        `📅 <b>Добавлено в Google Календарь:</b>\n` +
        `• <b>${escapeTgHtml(calRes.title)}</b>\n` +
        `• ${escapeTgHtml(calRes.whenLabel)}`
      );
    } else {
      answerCallbackQuery(cb.id, '⚠️ ' + calRes.error);
    }
    return;
  }

  // Закрытие даты на сайте в листе «Занятые даты»
  if (sub === 'close') {
    const isoDate = normalizeDateToIso(eventDateRu);
    if (!isoDate) {
      answerCallbackQuery(cb.id, 'Не удалось распознать дату мероприятия');
      return;
    }
    upsertBookedDate(ss, isoDate, 'Занято', `${eventName} (${briefId})`, 'Закрыто из анкеты ТГ');
    answerCallbackQuery(cb.id, `🔒 Дата ${formatIsoToRu(isoDate)} закрыта на сайте!`);
    sendTelegramMessage(
      chatId,
      `🔒 <b>Дата ${formatIsoToRu(isoDate)} закрыта на сайте</b>\nМероприятие: ${escapeTgHtml(eventName)} (${escapeTgHtml(briefId)})`
    );
    return;
  }

  answerCallbackQuery(cb.id, '');
}

/**
 * Создаёт (или обновляет) событие в Google Календаре по строке анкеты
 */
function createOrUpdateGoogleCalendarEventFromBrief(sheet, rowNum, row) {
  try {
    const eventName = String(row[BRIEF_COL.EVENT_NAME - 1] || 'Банкет').trim();
    const eventDateRaw = String(row[BRIEF_COL.EVENT_DATE - 1] || '').trim();
    const timeRange = String(row[BRIEF_COL.EVENT_TIME - 1] || '18:00 – 00:00').trim();
    const closure = String(row[BRIEF_COL.CLOSURE - 1] || '').trim();
    const guests = String(row[BRIEF_COL.GUESTS - 1] || '').trim();
    const isoDate = normalizeDateToIso(eventDateRaw);

    if (!isoDate) {
      return { ok: false, error: 'Некорректная дата в анкете' };
    }

    const calId = getCalendarId();
    const calendar = calId
      ? CalendarApp.getCalendarById(calId)
      : CalendarApp.getDefaultCalendar();
    if (!calendar) {
      return { ok: false, error: 'Google Календарь не найден (проверьте CALENDAR_ID)' };
    }

    const dateParts = isoDate.split('-').map(Number);
    const timeMatches = timeRange.match(/(\d{1,2}):(\d{2})/g) || [];
    let startH = 18;
    let startM = 0;
    let endH = 23;
    let endM = 59;

    if (timeMatches.length >= 1) {
      const s = timeMatches[0].split(':').map(Number);
      startH = Math.min(23, Math.max(0, s[0]));
      startM = Math.min(59, Math.max(0, s[1]));
    }
    if (timeMatches.length >= 2) {
      const e = timeMatches[1].split(':').map(Number);
      endH = Math.min(23, Math.max(0, e[0]));
      endM = Math.min(59, Math.max(0, e[1]));
    } else {
      endH = (startH + 6) % 24;
      endM = startM;
    }

    const startDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], startH, startM, 0);
    const endDate = new Date(dateParts[0], dateParts[1] - 1, dateParts[2], endH, endM, 0);
    if (endDate.getTime() <= startDate.getTime()) {
      endDate.setDate(endDate.getDate() + 1);
    }

    const title = `🌊 Банкет: ${eventName} (${guests})`;
    const fullPlanPlain = String(row[BRIEF_COL.AI_FULL_PLAN - 1] || '')
      .replace(/<[^>]+>/g, '')
      .trim() || buildRawBriefTextFromRow(row);
    const description =
      `Формат: ${closure}\nГости: ${guests}\n\n` + fullPlanPlain;

    const existingEventId = String(row[BRIEF_COL.CALENDAR_EVENT_ID - 1] || '').trim();
    let calEvent = null;
    if (existingEventId) {
      try {
        calEvent = calendar.getEventById(existingEventId);
        if (calEvent) {
          calEvent.setTitle(title);
          calEvent.setTime(startDate, endDate);
          calEvent.setDescription(description);
          calEvent.setLocation('Волна Лаундж, Череповец, ул. Социалистическая, 33');
        }
      } catch (e) {
        calEvent = null;
      }
    }

    if (!calEvent) {
      calEvent = calendar.createEvent(title, startDate, endDate, {
        description: description,
        location: 'Волна Лаундж, Череповец, ул. Социалистическая, 33'
      });
      sheet.getRange(rowNum, BRIEF_COL.CALENDAR_EVENT_ID).setValue(calEvent.getId());
    }

    const whenLabel =
      Utilities.formatDate(startDate, CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm') +
      ' — ' +
      Utilities.formatDate(endDate, CONFIG.TIMEZONE, 'dd.MM.yyyy HH:mm') +
      ' МСК';

    return { ok: true, title: title, whenLabel: whenLabel };
  } catch (err) {
    Logger.log('Calendar event error: ' + err);
    return { ok: false, error: 'Ошибка доступа к календарю: ' + String(err) };
  }
}

