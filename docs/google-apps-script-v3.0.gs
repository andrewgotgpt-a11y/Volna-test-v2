/**
 * ============================================================================
 * ВОЛНА ЛАУНДЖ — ЕДИНЫЙ БЭКЕНД, CRM И TELEGRAM-БОТ (v3.0)
 * ============================================================================
 * Полное обновление на базе v2.8 — 100% совместимо с сайтом волна-лаундж.рф,
 * двумя VK Mini App (Меню и Банкеты) и вашими листами Google Таблицы.
 *
 * ЧТО ДОБАВЛЕНО В v3.0 (поверх всего функционала v2.8):
 *  1) CRM-обработка отзывов 1–4★:
 *     - Кнопки статусов прямо под каждым перехваченным отзывом:
 *       «📞 Связались», «🎁 Комплимент», «✅ Решено» (запись в лист «Отзывы»).
 *     - Автоматическая кнопка быстрой связи с гостем (Telegram / VK / телефон).
 *     - Раздел «⚠️ Отзывы» в пульте со счётчиком неразобранных обращений,
 *       команда /reviews и интерактивное открытие любой карточки.
 *  2) CRM-воронка банкетных заявок:
 *     - Кнопки статусов прямо под сметой #WL-XXXX:
 *       «💬 В работе», «💳 Предоплата» (авто-фиксация даты), «❌ Отмена».
 *     - Кнопка быстрой связи с гостем, если оставлен контакт.
 *     - Интерактивный список «📋 Последние 5 смет» с открытием карточки заявки.
 *  3) Утренний дайджест в 11:00 МСК:
 *     - Ежедневная сводка: банкеты на сегодня/завтра/3 дня + неразобранные
 *       отзывы 1–4★ + активный стоп-лист.
 *     - Включается в 1 клик из меню таблицы («Включить утренний дайджест»)
 *       и доступен в любой момент командой /digest или кнопкой «☀️ Сводка дня».
 *  4) Управление стоп-листом прямо из Telegram (+ 4-й лист «Стоп-лист»):
 *     - Команды /stop <позиция>, /unstop <позиция>, /stoplist и кнопка
 *       «🚫 Стоп-лист» в пульте (снятие со стопа в 1 тап + полная очистка).
 *     - doGet() дополнительно отдаёт массив stopList (готово к подключению на сайт).
 *
 * ПОШАГОВОЕ ОБНОВЛЕНИЕ НА v3.0 (1–2 минуты):
 *  1. Вставьте этот код целиком в Google Apps Script (Code.gs) и сохраните (Ctrl+S).
 *  2. Убедитесь, что в «Настройки проекта» → «Свойства скрипта» задан ключ:
 *       TG_BOT_TOKEN = <токен от @BotFather>
 *     (Рекомендуем один раз перевыпустить токен через @BotFather → /revoke
 *      и обновить его значение в Свойствах скрипта.)
 *  3. Нажмите «Начать развёртывание» → «Управление развёртываниями» →
 *     карандаш (Изменить) → Версия: «Новая версия» → «Развернуть».
 *  4. В Google Таблице обновите страницу и откройте меню «🌊 Волна Лаундж»:
 *     - Нажмите «1. Создать и оформить листы» (добавит лист «Стоп-лист» и
 *       обновит выпадающие списки статусов, не трогая ваши данные).
 *     - Нажмите «2. Перезапустить бота v3.0 (сброс очереди + Webhook)».
 *     - Нажмите «3. Включить утренний дайджест (11:00 МСК)».
 *  5. Для порядка можете удалить лишние старые вкладки («Лист1» и пустой лист
 *     «Банкеты», если он больше не нужен). Рабочие листы:
 *     «Заявки», «Занятые даты», «Отзывы», «Стоп-лист».
 * ============================================================================
 */

const CONFIG = {
  // Версия скрипта для автопроверки живого /exec
  SCRIPT_VERSION: '3.0',

  // URL активного развёртывания веб-приложения Google Apps Script
  WEBAPP_URL: 'https://script.google.com/macros/s/AKfycbyrV6MYHmUSZLtbUy7gGN4cVyceD_-oQ7fkjv9FSyLe8L5r8NcUfaqVWIfQ1ICdQldx/exec',

  // Зафиксированный Telegram Chat ID управляющего
  TG_CHAT_ID_BANQUETS: '411217350',

  // Отдельный Chat ID для отзывов (если пусто — приходят в TG_CHAT_ID_BANQUETS)
  TG_CHAT_ID_REVIEWS: '',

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

  // Часовой пояс Череповца (МСК)
  TIMEZONE: 'Europe/Moscow',

  // Названия листов в вашей Google Таблице
  SHEETS: {
    LEADS: 'Заявки',
    BOOKED: 'Занятые даты',
    REVIEWS: 'Отзывы',
    STOPLIST: 'Стоп-лист'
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
    .addItem('1. Создать и оформить листы (вкл. Стоп-лист)', 'setupSheets')
    .addItem('2. Перезапустить бота v3.0 (сброс очереди + Webhook)', 'setupTelegramWebhook')
    .addItem('3. Включить утренний дайджест (11:00 МСК)', 'setupMorningDigestTrigger')
    .addSeparator()
    .addItem('4. Отправить утренний дайджест сейчас', 'sendMorningDigestManual')
    .addItem('5. Диагностика развёртывания и Webhook', 'checkDeploymentStatus')
    .addItem('6. Отправить тест-меню в Telegram', 'testTelegram')
    .addSeparator()
    .addItem('7. Отключить утренний дайджест', 'removeMorningDigestTrigger')
    .addItem('8. Отключить Webhook (стоп бота)', 'removeTelegramWebhook')
    .addItem('9. Узнать мой Telegram Chat ID', 'findMyChatId')
    .addToUi();
}

/**
 * Создаёт и оформляет 4 листа («Заявки», «Занятые даты», «Отзывы», «Стоп-лист»)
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

  Logger.log('✅ Все 4 листа (Заявки, Занятые даты, Отзывы, Стоп-лист) готовы и оформлены.');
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
  const digestActive = hasMorningDigestTrigger();

  return [
    '⚙️ <b>Диагностика бота «Волна Лаундж»</b>',
    `• Версия в редакторе: <b>v${CONFIG.SCRIPT_VERSION}</b>`,
    `• Живая версия /exec: <b>v${escapeTgHtml(live.version)}</b>`,
    `• Закрытых дат в календаре: <b>${closedCount}</b>`,
    `• Неразобранных отзывов 1–4★: <b>${openRevCount}</b>`,
    `• Позиций в стоп-листе: <b>${stopCount}</b>`,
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
 * GET: Отдаёт сайту и VK Mini App список закрытых дат + стоп-лист в JSON
 */
function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const booked = getClosedDatesDetails(ss).map(function (item) { return item.iso; });
    const stopList = getActiveStopListItems(ss).map(function (item) { return item.name; });
    return buildJsonResponse({
      ok: true,
      version: CONFIG.SCRIPT_VERSION,
      booked: booked,
      busyDates: booked,
      stopList: stopList,
      updatedAt: new Date().toISOString()
    });
  } catch (err) {
    return buildJsonResponse({
      ok: false,
      version: CONFIG.SCRIPT_VERSION,
      booked: [],
      busyDates: [],
      stopList: [],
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
    if (guestContact) tgLines.push(`📞 <b>Контакт:</b> ${formatContactHtml(guestContact)}`);
    if (wishes) tgLines.push(`📝 <b>Пожелания:</b> ${escapeTgHtml(wishes)}`);
  }

  if (dishesLinesText) {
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
    '• <code>/stop Том ям</code> — добавить позицию в стоп-лист',
    '• <code>/unstop Том ям</code> — вернуть в наличие',
    '• <code>/close 18.12.2026 ДР</code> — закрыть дату с пометкой',
    '• <code>/reviews</code> • <code>/digest</code> • <code>/dates</code>'
  ].join('\n');
}

function getAdminMenuKeyboard(ssInput) {
  let openRevCount = 0;
  let stopCount = 0;
  try {
    const ss = ssInput || SpreadsheetApp.getActiveSpreadsheet();
    openRevCount = getReviewsList(ss, true).length;
    stopCount = getActiveStopListItems(ss).length;
  } catch (e) {}

  const revBtnText = openRevCount > 0 ? `⚠️ Отзывы (${openRevCount} нов.)` : '⚠️ Отзывы 1–4★';
  const stopBtnText = stopCount > 0 ? `🚫 Стоп-лист (${stopCount})` : '🚫 Стоп-лист';

  return {
    inline_keyboard: [
      [{ text: '🗓 Календарь (закрыть / открыть дату)', callback_data: 'adm|cal' }],
      [
        { text: revBtnText, callback_data: 'rev|open' },
        { text: stopBtnText, callback_data: 'stp|list' }
      ],
      [
        { text: '🔒 Закрытые даты', callback_data: 'adm|list' },
        { text: '📋 Последние 5 смет', callback_data: 'adm|leads' }
      ],
      [
        { text: '☀️ Сводка дня', callback_data: 'adm|digest' },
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
 * JSON-ответ для doGet (календарь сайта, стоп-лист и проверка версии)
 */
function buildJsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
