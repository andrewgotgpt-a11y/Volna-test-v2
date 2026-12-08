/**
 * ============================================================================
 * ВОЛНА ЛАУНДЖ — ЕДИНЫЙ БЭКЕНД ДЛЯ GOOGLE ТАБЛИЦ И TELEGRAM-БОТА (v2.8)
 * ============================================================================
 * Объединяет ВСЮ логику вашего рабочего бота v2.5 (инлайн-календарь, закрытие
 * и открытие дат кнопками, последние 5 смет, диагностика, 302-фикс HTTP 200 OK,
 * защита от дублей) с обновлённым сайтом и VK Mini Apps:
 *  1) Полная банкетная смета в Telegram и на лист «Заявки» (17 столбцов):
 *     код #WL-XXXX, источник, дата, время, формат, гости, часы, аренда,
 *     выбранный ориентир или полный список блюд, итог, предоплата 50%,
 *     имя гостя, контакт, пожелания и инлайн-кнопки «Закрыть дату» / «Календарь».
 *  2) Перехват отзывов 1–4★ в Telegram и на лист «Отзывы» (8 столбцов):
 *     номер #RV-XXXX, звёзды, расшифровка, время МСК, источник, критерии,
 *     комментарий и стол/контакт.
 *  3) Дедупликация не только Telegram update_id, но и заявок/отзывов с сайта.
 *  4) Токен бота хранится безопасно в Свойствах скрипта (TG_BOT_TOKEN).
 *
 * ПОШАГОВЫЙ ЗАПУСК (1 минута):
 *  1. Вставьте этот код целиком в Google Apps Script (Code.gs) и сохраните.
 *  2. Слева откройте «Настройки проекта» (шестерёнка) → «Свойства скрипта»
 *     и убедитесь, что задано свойство:
 *       Ключ:     TG_BOT_TOKEN
 *       Значение: <ваш токен от @BotFather>
 *  3. Нажмите «Начать развёртывание» → «Управление развёртываниями» →
 *     карандаш (Изменить) → Версия: «Новая версия» → «Развернуть».
 *  4. В редакторе Apps Script (или через меню таблицы «🌊 Волна Лаундж»)
 *     запустите функцию setupTelegramWebhook() — бот проверит версию v2.8,
 *     переподключит Webhook и пришлёт рабочий пульт управления со всеми кнопками!
 * ============================================================================
 */

const CONFIG = {
  // Версия скрипта для автопроверки живого /exec
  SCRIPT_VERSION: '2.8',

  // URL активного развёртывания веб-приложения Google Apps Script
  WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbyrV6MYHmUSZLtbUy7gGN4cVyceD_-oQ7fkjv9FSyLe8L5r8NcUfaqVWIfQ1ICdQldx/exec',

  // Зафиксированный Telegram Chat ID управляющего
  TG_CHAT_ID_BANQUETS: '411217350',

  // Отдельный Chat ID для отзывов (если пусто — приходят в TG_CHAT_ID_BANQUETS)
  TG_CHAT_ID_REVIEWS: '',

  // false = дата закрывается по кнопке «🔒 Закрыть дату» в Telegram
  // true  = дата закрывается автоматически при отправке сметы с сайта
  AUTO_CLOSE_ON_SUBMIT: false,

  // Часовой пояс Череповца (МСК)
  TIMEZONE: 'Europe/Moscow',

  // Названия листов в вашей Google Таблице
  SHEETS: {
    LEADS: 'Заявки',
    BOOKED: 'Занятые даты',
    REVIEWS: 'Отзывы'
  }
};

function getBotToken() {
  const fromProps = PropertiesService.getScriptProperties().getProperty('TG_BOT_TOKEN');
  const token = String(fromProps || '').trim();
  if (!token) {
    throw new Error('Не задано свойство скрипта TG_BOT_TOKEN (Настройки проекта → Свойства скрипта)');
  }
  return token;
}

// ==================== МЕНЮ В GOOGLE ТАБЛИЦЕ ====================

/**
 * Добавляет меню «🌊 Волна Лаундж» в верхнюю панель Google Таблицы
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('🌊 Волна Лаундж')
    .addItem('1. Создать и оформить листы', 'setupSheets')
    .addItem('2. Перезапустить бота v2.8 (сброс очереди + Webhook)', 'setupTelegramWebhook')
    .addItem('3. Диагностика развёртывания и Webhook', 'checkDeploymentStatus')
    .addItem('4. Отправить тест-меню в Telegram', 'testTelegram')
    .addSeparator()
    .addItem('5. Отключить Webhook (стоп бота)', 'removeTelegramWebhook')
    .addItem('6. Узнать мой Telegram Chat ID', 'findMyChatId')
    .addToUi();
}

/**
 * Создаёт и оформляет 3 листа («Заявки», «Занятые даты», «Отзывы»)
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
  applyStatusValidation(leadsSheet, 17, ['Новая', 'В работе', 'Подтверждено', 'Отмена']);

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
  applyStatusValidation(reviewsSheet, 8, ['Новое', 'Разобрано', 'Связались с гостем']);

  Logger.log('✅ Все 3 листа созданы и оформлены.');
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
 * Формирует текстовый отчёт о состоянии бота и развёртывания
 */
function buildDiagnosticReport() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const live = getLiveEndpointVersion();
  const wh = getTelegramWebhookInfo();
  const closedCount = getClosedDatesDetails(ss).length;

  return [
    '⚙️ <b>Диагностика бота «Волна Лаундж»</b>',
    `• Версия в редакторе: <b>v${CONFIG.SCRIPT_VERSION}</b>`,
    `• Живая версия /exec: <b>v${escapeTgHtml(live.version)}</b>`,
    `• Закрытых дат в таблице: <b>${closedCount}</b>`,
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
 * 1) Проверяет, что на CONFIG.WEBAPP_URL реально крутится v2.8.
 * 2) Полностью сбрасывает старый Webhook и очищает зависшую очередь Telegram.
 * 3) Очищает кэш обработанных update_id.
 * 4) Подключает чистый Webhook v2.8 и присылает пульт управления.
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
      'Все кнопки пульта, календарь дат, полные банкетные сметы и перехват отзывов 1–4★ активны.\n\n' +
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
  json.result.forEach(upd => {
    const msg = upd.message || upd.channel_post || upd.my_chat_member;
    if (msg && msg.chat && msg.chat.id) {
      Logger.log(`Chat ID: ${msg.chat.id}`);
    }
  });
}

// ==================== ВХОДЯЩИЕ HTTP-ЗАПРОСЫ (GET / POST) ====================

/**
 * GET: Отдаёт сайту и VK Mini App список закрытых дат в JSON + версию скрипта
 */
function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const booked = getClosedDatesDetails(ss).map(item => item.iso);
    return buildJsonResponse({
      ok: true,
      version: CONFIG.SCRIPT_VERSION,
      booked: booked,
      busyDates: booked,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    return buildJsonResponse({
      ok: false,
      version: CONFIG.SCRIPT_VERSION,
      booked: [],
      busyDates: [],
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
    `🪑 <b>Стол / контакт:</b> <code>${escapeTgHtml(contactText || 'не указан')}</code>`
  ].join('\n');

  const reviewChat = CONFIG.TG_CHAT_ID_REVIEWS || CONFIG.TG_CHAT_ID_BANQUETS;
  if (reviewChat) {
    sendTelegramMessage(reviewChat, tgText);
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

  // Совместимость со всеми полями нового и старого фронтенда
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

  // Запись строго в 17 столбцов вашего листа «Заявки»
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
    isAutoClosed ? 'Подтверждено' : 'Новая'
  ]);

  const statusHeader = isAutoClosed
    ? `🔒 <b>ДАТА ${escapeTgHtml(ruDate)} ЗАКРЫТА • СМЕТА ${escapeTgHtml(cleanLeadCode)}</b>`
    : `🎉 <b>НОВАЯ СМЕТА ${escapeTgHtml(cleanLeadCode)}</b>`;

  const rentBreakdown = extraHours > 0
    ? `${formatRub(rentCost)} (база 6 ч: ${formatRub(baseRent)} + продление ${extraHours} ч: ${formatRub(extraRent)})`
    : `${formatRub(rentCost)} (${hours} ч)`;

  const tgLines = [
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

  if (guestName || guestContact || wishes) {
    tgLines.push('');
    if (guestName) tgLines.push(`👤 <b>Имя:</b> ${escapeTgHtml(guestName)}`);
    if (guestContact) tgLines.push(`📞 <b>Контакт:</b> <code>${escapeTgHtml(guestContact)}</code>`);
    if (wishes) tgLines.push(`📝 <b>Пожелания:</b> ${escapeTgHtml(wishes)}`);
  }

  if (dishesLinesText) {
    tgLines.push('');
    tgLines.push('<b>Состав меню:</b>');
    tgLines.push(`<pre>${escapeTgHtml(dishesLinesText)}</pre>`);
  }

  const keyboardRows = [];
  if (isoDate) {
    const action = isAutoClosed ? 'open' : 'close';
    const btnText = isAutoClosed
      ? `🔓 Освободить дату ${ruDate}`
      : `🔒 Закрыть дату ${ruDate} в календаре`;
    keyboardRows.push([{ text: btnText, callback_data: `${action}|${isoDate}|${cleanLeadCode}` }]);
  }
  keyboardRows.push([{ text: '🗓 Открыть календарь управления', callback_data: 'adm|cal_new' }]);

  if (CONFIG.TG_CHAT_ID_BANQUETS) {
    sendLongTelegramMessage(CONFIG.TG_CHAT_ID_BANQUETS, tgLines.join('\n'), { inline_keyboard: keyboardRows });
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

  if (action === 'adm') {
    const sub = parts[1];

    if (sub === 'menu') {
      answerCallbackQuery(cb.id, '');
      updateOrSendMessage(chatId, msgId, getAdminMenuText(), getAdminMenuKeyboard());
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
          rows.map(r => `• <b>${r.ru}</b> — ${escapeTgHtml(r.info || 'Занято')}`).join('\n')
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
      const sheet = ss.getSheetByName(CONFIG.SHEETS.LEADS);
      const lines = [];
      if (sheet && sheet.getLastRow() >= 2) {
        const last = sheet.getLastRow();
        const start = Math.max(2, last - 4);
        const vals = sheet.getRange(start, 1, last - start + 1, 17).getValues().reverse();
        vals.forEach(r => {
          const code = escapeTgHtml(r[1] || '—');
          const norm = normalizeDateToIso(r[3]);
          const bDate = escapeTgHtml(norm ? formatIsoToRu(norm) : (r[3] ? String(r[3]) : '—'));
          const guests = escapeTgHtml(r[7] || '—');
          const sum = formatRub(r[10] || 0);
          const status = escapeTgHtml(r[16] || 'Новая');
          lines.push(`• <b>${code}</b> | 📅 ${bDate} | 👥 ${guests} чел. | 💰 ${sum} [${status}]`);
        });
      }
      const text = lines.length
        ? '📋 <b>Последние 5 банкетных смет:</b>\n\n' + lines.join('\n')
        : '📋 Заявок пока нет.';
      updateOrSendMessage(chatId, msgId, text, {
        inline_keyboard: [
          [{ text: '🗓 Открыть календарь', callback_data: 'adm|cal' }],
          [{ text: '◀ В главное меню', callback_data: 'adm|menu' }]
        ]
      });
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

  // --- Кнопки close / open прямо под карточкой сметы ---
  const isoDate = normalizeDateToIso(parts[1]);
  const leadCode = parts[2] || '';
  const ruDate = formatIsoToRu(isoDate);
  if (!isoDate) {
    answerCallbackQuery(cb.id, 'Некорректная дата.');
    return;
  }

  if (action === 'close') {
    upsertBookedDate(ss, isoDate, 'Занято', leadCode ? `Заявка ${leadCode}` : 'Банкет', 'Закрыто из Telegram');
    if (leadCode) updateLeadStatus(ss, leadCode, 'Подтверждено');
    answerCallbackQuery(cb.id, `🔒 Дата ${ruDate} закрыта!`);
    editTelegramMessageMarkup(chatId, msgId, {
      inline_keyboard: [
        [{ text: `🔓 Освободить дату ${ruDate}`, callback_data: `open|${isoDate}|${leadCode}` }],
        [{ text: '🗓 Открыть календарь управления', callback_data: 'adm|cal_new' }]
      ]
    });
  } else if (action === 'open') {
    upsertBookedDate(ss, isoDate, 'Свободно', leadCode ? `Снято ${leadCode}` : '', 'Открыто из Telegram');
    if (leadCode) updateLeadStatus(ss, leadCode, 'Отмена');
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
    sendTelegramMessage(chatId, getAdminMenuText(), getAdminMenuKeyboard());
    return;
  }

  if (/^\/close\b/i.test(text)) {
    const rest = text.replace(/^\/close\s*/i, '').trim();
    const m = rest.match(/^(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})(?:\s+(.*))?$/);
    if (!m) {
      sendTelegramMessage(
        chatId,
        'Укажите дату и повод:\n<code>/close 18.12.2026 Тусовка / ДР</code>',
        getAdminMenuKeyboard()
      );
      return;
    }
    const iso = normalizeDateToIso(m[1]);
    const note = (m[2] || 'Ручная бронь').trim();
    upsertBookedDate(ss, iso, 'Занято', note, 'Команда /close');
    sendTelegramMessage(
      chatId,
      `🔒 <b>Дата ${formatIsoToRu(iso)} закрыта!</b>\nПометка: ${escapeTgHtml(note)}`,
      getAdminMenuKeyboard()
    );
    return;
  }

  if (/^\/open\b/i.test(text)) {
    const arg = text.replace(/^\/open\s*/i, '').trim();
    const iso = normalizeDateToIso(arg);
    if (!iso) {
      sendTelegramMessage(
        chatId,
        'Укажите дату:\n<code>/open 18.12.2026</code>',
        getAdminMenuKeyboard()
      );
      return;
    }
    upsertBookedDate(ss, iso, 'Свободно', '', 'Команда /open');
    sendTelegramMessage(
      chatId,
      `🔓 <b>Дата ${formatIsoToRu(iso)} снова открыта</b> для бронирования.`,
      getAdminMenuKeyboard()
    );
    return;
  }

  if (/^\/dates\b/i.test(text)) {
    const rows = getClosedDatesDetails(ss);
    const out = rows.length
      ? `🔒 <b>Закрытые даты (${rows.length}):</b>\n\n` +
        rows.map(r => `• <b>${r.ru}</b> — ${escapeTgHtml(r.info || 'Занято')}`).join('\n')
      : '✅ Закрытых дат сейчас нет.';
    sendTelegramMessage(chatId, out, getAdminMenuKeyboard());
    return;
  }

  sendTelegramMessage(chatId, getAdminMenuText(), getAdminMenuKeyboard());
}

// ==================== ЭКРАНЫ И КЛАВИАТУРЫ TELEGRAM ====================

function getAdminMenuText() {
  return [
    `🌊 <b>Пульт управления «Волна Лаундж» (v${CONFIG.SCRIPT_VERSION})</b>`,
    '',
    'Выберите действие кнопками ниже или введите команду:',
    '• <code>/close 18.12.2026 Тусовка</code> — закрыть дату с пометкой',
    '• <code>/open 18.12.2026</code> — открыть дату',
    '• <code>/dates</code> — список закрытых дат'
  ].join('\n');
}

function getAdminMenuKeyboard() {
  return {
    inline_keyboard: [
      [{ text: '🗓 Календарь (закрыть / открыть дату)', callback_data: 'adm|cal' }],
      [
        { text: '🔒 Закрытые даты', callback_data: 'adm|list' },
        { text: '📋 Последние 5 смет', callback_data: 'adm|leads' }
      ],
      [{ text: '⚙️ Статус бота и Webhook', callback_data: 'adm|status' }]
    ]
  };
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
    ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => ({ text: d, callback_data: 'adm|noop' }))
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
  getClosedDatesDetails(ss).forEach(r => set.add(r.iso));
  return set;
}

function getClosedDatesDetails(ss) {
  const sheet = ss.getSheetByName(CONFIG.SHEETS.BOOKED);
  const res = [];
  const seen = new Set();

  if (!sheet || sheet.getLastRow() < 2) return res;
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();

  rows.forEach(([rawDate, rawStatus, info]) => {
    const s = String(rawStatus || '').trim().toLowerCase();
    const isClosed = s === 'занято' || s === 'подтверждено' || s === 'закрыто' || s === 'booked';
    if (!isClosed || !rawDate) return;

    const iso = normalizeDateToIso(rawDate);
    if (iso && !seen.has(iso)) {
      seen.add(iso);
      res.push({ iso: iso, ru: formatIsoToRu(iso), info: String(info || '') });
    }
  });

  res.sort((a, b) => a.iso.localeCompare(b.iso));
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

function updateLeadStatus(ss, leadCode, newStatus) {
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
 * Отправка длинных смет с безопасной разбивкой под лимит Telegram (4096 символов)
 * и прикреплением клавиатуры управления к последнему сообщению.
 */
function sendLongTelegramMessage(chatId, htmlText, replyMarkup) {
  if (htmlText.length <= 3900) {
    return sendTelegramMessage(chatId, htmlText, replyMarkup);
  }

  // Если смета очень длинная (десятки блюд) — делим безопасно по строкам,
  // убирая <pre> на стыке, чтобы HTML-парсер Telegram не выдал ошибку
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
 * JSON-ответ для doGet (календарь сайта и проверка версии)
 */
function buildJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
