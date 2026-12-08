/**
 * ============================================================================
 * ВОЛНА ЛАУНДЖ — Единый скрипт Google Apps Script (v2.7)
 * ============================================================================
 * 1) doGet(e)  — отдача занятых дат банкетов из Google Таблицы для календаря
 * 2) doPost(e) — приём полных банкетных смет (#WL-XXXX) и отзывов 1–4★
 *                с мгновенной отправкой в Telegram-бот и записью в Таблицу.
 *
 * БЫСТРАЯ УСТАНОВКА (1 минута):
 * 1. Вставьте этот файл целиком в редактор Google Apps Script (Code.gs).
 * 2. Откройте слева: «Настройки проекта» (шестерёнка) → «Свойства скрипта»
 *    и добавьте свойство:
 *      Ключ:     TG_BOT_TOKEN
 *      Значение: <ваш токен от @BotFather>
 *    (опционально можно добавить TG_CHAT_ID_BANQUETS и TG_CHAT_ID_REVIEWS;
 *     по умолчанию оба уведомления идут в чат 411217350).
 * 3. Сохраните скрипт (Ctrl+S), при желании запустите функцию
 *    testTelegramConnection() для мгновенной проверки связи с ботом.
 * 4. Нажмите «Начать развёртывание» → «Управление развёртываниями» →
 *    карандаш (Изменить) → «Новая версия» → «Развернуть»
 *    (адрес веб-приложения GAS_WEBAPP_URL останется прежним).
 * ============================================================================
 */

const DEFAULT_CHAT_ID = '411217350';
const BUSY_DATES_SHEET_CANDIDATES = ['Занятые даты', 'Даты', 'Календарь'];
const SHEET_BANQUETS = 'Банкеты';
const SHEET_REVIEWS = 'Отзывы 1-4★';

function getBotConfig_() {
  const props = PropertiesService.getScriptProperties();
  const token = (props.getProperty('TG_BOT_TOKEN') || '').trim();
  const banquetsChatId = (
    props.getProperty('TG_CHAT_ID_BANQUETS') ||
    props.getProperty('TG_CHAT_ID') ||
    DEFAULT_CHAT_ID
  ).trim();
  const reviewsChatId = (
    props.getProperty('TG_CHAT_ID_REVIEWS') ||
    banquetsChatId
  ).trim();

  return {
    token: token,
    banquetsChatId: banquetsChatId,
    reviewsChatId: reviewsChatId,
  };
}

function escapeHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMoney_(num) {
  const n = Math.round(Number(num) || 0);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function formatMoscowNow_() {
  return Utilities.formatDate(new Date(), 'Europe/Moscow', 'dd.MM.yyyy, HH:mm') + ' МСК';
}

function normalizeDateCell_(raw) {
  if (!raw) return null;

  if (Object.prototype.toString.call(raw) === '[object Date]' && !isNaN(raw.getTime())) {
    return Utilities.formatDate(raw, 'Europe/Moscow', 'yyyy-MM-dd');
  }

  const str = String(raw).trim();
  if (!str) return null;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(str);
  if (isoMatch) {
    return isoMatch[1] + '-' + isoMatch[2] + '-' + isoMatch[3];
  }

  const ruMatch = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(str);
  if (ruMatch) {
    return ruMatch[3] + '-' + ruMatch[2] + '-' + ruMatch[1];
  }

  return null;
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function sendTelegramHtml_(chatId, text) {
  const cfg = getBotConfig_();
  if (!cfg.token) {
    throw new Error('Не задано свойство скрипта TG_BOT_TOKEN в Настройках проекта');
  }

  const url = 'https://api.telegram.org/bot' + cfg.token + '/sendMessage';

  // Автоматическая разбивка сообщений длиннее лимита Telegram (4096 символов)
  const MAX_LEN = 3900;
  const chunks = [];
  let remaining = String(text || '');
  while (remaining.length > MAX_LEN) {
    let cut = remaining.lastIndexOf('\n', MAX_LEN);
    if (cut < 1000) cut = MAX_LEN;
    chunks.push(remaining.slice(0, cut));
    remaining = remaining.slice(cut).replace(/^\n+/, '');
  }
  if (remaining) chunks.push(remaining);

  chunks.forEach(function (chunk) {
    UrlFetchApp.fetch(url, {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify({
        chat_id: chatId,
        text: chunk,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      muteHttpExceptions: true,
    });
  });
}

function appendRowSafe_(sheetName, headers, row) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) return;
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
  }
  sheet.appendRow(row);
}

/**
 * GET — отдача списка занятых банкетных дат (формат YYYY-MM-DD).
 * Читает первый столбец листа «Занятые даты» (или «Даты» / «Календарь»).
 * Если во втором столбце указано «отмена» или «свободно», дата пропускается.
 */
function doGet() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const busySet = {};

    if (ss) {
      let sheet = null;
      for (let i = 0; i < BUSY_DATES_SHEET_CANDIDATES.length; i++) {
        sheet = ss.getSheetByName(BUSY_DATES_SHEET_CANDIDATES[i]);
        if (sheet) break;
      }

      if (!sheet) {
        sheet = ss.insertSheet(BUSY_DATES_SHEET_CANDIDATES[0]);
        sheet.appendRow(['Дата (ДД.ММ.ГГГГ или ГГГГ-ММ-ДД)', 'Статус / Комментарий']);
      }

      const lastRow = sheet.getLastRow();
      if (lastRow >= 1) {
        const values = sheet.getRange(1, 1, lastRow, Math.min(3, Math.max(1, sheet.getLastColumn()))).getValues();
        for (let r = 0; r < values.length; r++) {
          const isoDate = normalizeDateCell_(values[r][0]);
          if (!isoDate) continue;

          const statusText = String(values[r][1] || '').toLowerCase();
          if (statusText.indexOf('отмен') !== -1 || statusText.indexOf('свобод') !== -1) {
            continue;
          }

          busySet[isoDate] = true;
        }
      }
    }

    const busyDates = Object.keys(busySet).sort();
    return jsonResponse_({
      ok: true,
      busyDates: busyDates,
      count: busyDates.length,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      busyDates: [],
      error: String(err),
    });
  }
}

/**
 * POST — маршрутизация заявок на банкет и отзывов 1–4★.
 */
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.type === 'review') {
      handleReviewPost_(data);
    } else {
      handleBanquetPost_(data);
    }

    return jsonResponse_({ ok: true });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function handleBanquetPost_(data) {
  const cfg = getBotConfig_();
  const code = data.code || '#WL';
  const sourceLabel = data.sourceLabel || 'Сайт волна-лаундж.рф';
  const formatLabel = data.formatLabel || data.format || '—';
  const date = data.date || 'Не выбрана';
  const startTime = data.startTime || '—';
  const guests = data.guests || '—';
  const hours = data.hours || 6;
  const occasion = data.occasion || '—';
  const rentCost = Number(data.rentCost) || 0;
  const kitchenCost = Number(data.kitchenCost) || 0;
  const totalCost = Number(data.totalCost) || 0;
  const prepay = Number(data.prepay) || 0;
  const perGuestCost = Number(data.perGuestCost) || 0;
  const kitchenSummary = data.kitchenSummary || '—';
  const name = (data.name || '').trim();
  const contact = (data.contact || '').trim();
  const wishes = (data.wishes || '').trim();

  let dishesBlock = '';
  if (Array.isArray(data.items) && data.items.length > 0) {
    dishesBlock = data.items
      .map(function (item, idx) {
        const w = item.weight ? ' (' + escapeHtml_(item.weight) + ')' : '';
        return (
          (idx + 1) + '. ' +
          escapeHtml_(item.name) + w +
          ' × ' + item.quantity +
          ' — ' + formatMoney_(item.total)
        );
      })
      .join('\n');
  } else if (data.itemsText) {
    dishesBlock = escapeHtml_(data.itemsText);
  }

  const rentExtraNote =
    Number(data.extraHours) > 0
      ? ' (база 6 ч: ' + formatMoney_(data.baseRent) + ' + продление ' + data.extraHours + ' ч: ' + formatMoney_(data.extraRent) + ')'
      : ' (6 ч)';

  const lines = [
    '🎉 <b>Новая заявка на банкет ' + escapeHtml_(code) + '</b>',
    'Источник: ' + escapeHtml_(sourceLabel) + ' · ' + formatMoscowNow_(),
    '',
    '📅 <b>Дата:</b> ' + escapeHtml_(date) + ' · начало в ' + escapeHtml_(startTime),
    '🏛 <b>Формат:</b> ' + escapeHtml_(formatLabel),
    '👥 <b>Гостей:</b> ' + escapeHtml_(guests) + ' чел. · <b>Длительность:</b> ' + escapeHtml_(hours) + ' ч',
    '🎈 <b>Повод:</b> ' + escapeHtml_(occasion),
    '',
    '💰 <b>Аренда:</b> ' + formatMoney_(rentCost) + rentExtraNote,
    '🍽 <b>Кухня (' + escapeHtml_(kitchenSummary) + '):</b> ' + formatMoney_(kitchenCost),
  ];

  if (dishesBlock) {
    lines.push('');
    lines.push('<b>Состав меню:</b>');
    lines.push(dishesBlock);
  }

  lines.push('');
  lines.push('🧾 <b>ИТОГО ПО СМЕТЕ: ' + formatMoney_(totalCost) + '</b> (~' + formatMoney_(perGuestCost) + '/гость)');
  lines.push('🔐 <b>Предоплата 50% от аренды:</b> ' + formatMoney_(prepay));

  if (name || contact || wishes) {
    lines.push('');
    if (name) lines.push('👤 <b>Имя:</b> ' + escapeHtml_(name));
    if (contact) lines.push('📞 <b>Контакт:</b> ' + escapeHtml_(contact));
    if (wishes) lines.push('💬 <b>Пожелания:</b> ' + escapeHtml_(wishes));
  }

  sendTelegramHtml_(cfg.banquetsChatId, lines.join('\n'));

  appendRowSafe_(
    SHEET_BANQUETS,
    [
      'Время заявки (МСК)',
      'Код',
      'Источник',
      'Дата банкета',
      'Начало',
      'Формат',
      'Гости',
      'Часы',
      'Повод',
      'Аренда',
      'Кухня',
      'Итого',
      'Предоплата',
      'Имя',
      'Контакт',
      'Пожелания',
      'Состав меню',
    ],
    [
      formatMoscowNow_(),
      code,
      sourceLabel,
      date,
      startTime,
      formatLabel,
      guests,
      hours,
      occasion,
      rentCost,
      kitchenCost,
      totalCost,
      prepay,
      name,
      contact,
      wishes,
      data.itemsText || kitchenSummary,
    ]
  );
}

/**
 * Обработка перехваченного отзыва на 1–4 звезды (не отправляется на карты,
 * мгновенно уходит управляющему в Telegram и фиксируется на листе «Отзывы 1-4★»).
 */
function handleReviewPost_(data) {
  const cfg = getBotConfig_();
  const ratingNum = Math.max(1, Math.min(5, Math.round(Number(data.rating) || 1)));

  // Отзывы 5★ идут напрямую на карты; перехватываем 4★ и ниже
  if (ratingNum > 4) {
    return;
  }

  const starsBar = '★'.repeat(ratingNum) + '☆'.repeat(5 - ratingNum);
  const ratingLabel = (data.ratingLabel || '').trim();
  const sourceLabel = data.sourceLabel || 'Сайт волна-лаундж.рф';
  const moscowTime = data.moscowTime || formatMoscowNow_();
  const criteriaList = Array.isArray(data.criteria) ? data.criteria.filter(Boolean) : [];
  const criteriaText = criteriaList.length > 0 ? criteriaList.join(', ') : 'Не отмечены';
  const comment = (data.comment || '').trim();
  const contact = (data.contact || '').trim();
  const consent = data.consent152fz ? 'Да' : 'Нет';

  const headerIcon = ratingNum <= 2 ? '🚨' : '⚠️';
  const lines = [
    headerIcon + ' <b>Перехвачен отзыв (' + ratingNum + '/5) — не ушёл на карты</b>',
    '<b>Оценка:</b> ' + starsBar + (ratingLabel ? ' — ' + escapeHtml_(ratingLabel) : ''),
    '🕒 <b>Время:</b> ' + escapeHtml_(moscowTime),
    '📍 <b>Источник:</b> ' + escapeHtml_(sourceLabel),
    '',
    '🔎 <b>Что можно улучшить:</b> ' + escapeHtml_(criteriaText),
    '💬 <b>Комментарий гостя:</b>\n' + (comment ? escapeHtml_(comment) : '<i>Комментарий не указан</i>'),
    '',
    '🪑 <b>Стол / контакт:</b> ' + (contact ? escapeHtml_(contact) : '<i>Не указан</i>'),
    '✅ <b>Согласие 152-ФЗ:</b> ' + consent,
  ];

  sendTelegramHtml_(cfg.reviewsChatId, lines.join('\n'));

  appendRowSafe_(
    SHEET_REVIEWS,
    [
      'Время (МСК)',
      'Источник',
      'Оценка',
      'Расшифровка',
      'Что улучшить',
      'Комментарий',
      'Стол / контакт',
      'Согласие 152-ФЗ',
    ],
    [
      moscowTime,
      sourceLabel,
      ratingNum,
      ratingLabel,
      criteriaText,
      comment,
      contact,
      consent,
    ]
  );
}

/**
 * Запустите вручную один раз в редакторе Google Apps Script, чтобы проверить,
 * что токен из Свойств скрипта и чат 411217350 работают корректно.
 */
function testTelegramConnection() {
  const cfg = getBotConfig_();
  sendTelegramHtml_(
    cfg.banquetsChatId,
    '✅ <b>Бот «Волна Лаундж» v2.7 подключён</b>\nВремя: ' + formatMoscowNow_() + '\nГотов принимать полные банкетные сметы и перехваченные отзывы 1–4★.'
  );
}
