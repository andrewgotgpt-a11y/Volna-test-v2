/**
 * Обновлённый обработчик doPost для Google Apps Script (Волна Лаундж — v2.6).
 * Оставьте ваш существующий doGet(e) (отдача занятых дат) без изменений,
 * а функцию doPost(e) и вспомогательные функции ниже замените в скрипте.
 * После сохранения нажмите: «Начать развёртывание» → «Управление развёртываниями»
 * → карандаш (изменить) → «Новая версия» → «Развернуть» (URL веб-приложения останется прежним).
 */

// Замените на ваши значения или храните в Script Properties (Проект → Настройки → Свойства скрипта)
function getTelegramConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    token: props.getProperty('TG_BOT_TOKEN') || 'ВСТАВЬТЕ_ВАШ_BOT_TOKEN',
    chatId: props.getProperty('TG_CHAT_ID') || 'ВСТАВЬТЕ_ВАШ_CHAT_ID',
  };
}

function escapeHtml_(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatMoney_(num) {
  const n = Number(num) || 0;
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽';
}

function sendTelegramHtml_(text) {
  const cfg = getTelegramConfig_();
  const url = 'https://api.telegram.org/bot' + cfg.token + '/sendMessage';

  // Автоматическая разбивка под лимит Telegram (4096 символов)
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
        chat_id: cfg.chatId,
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

function doPost(e) {
  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    if (data.type === 'review') {
      handleReviewPost_(data);
    } else {
      handleBanquetPost_(data);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function handleBanquetPost_(data) {
  const code = data.code || '#WL';
  const sourceLabel = data.sourceLabel || 'Сайт';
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

  // Полный список выбранных блюд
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
    'Источник: ' + escapeHtml_(sourceLabel),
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

  sendTelegramHtml_(lines.join('\n'));

  appendRowSafe_(
    'Банкеты',
    [
      'Время заявки',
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
      new Date(),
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

function handleReviewPost_(data) {
  const rating = data.rating || '—';
  const criteria = Array.isArray(data.criteria) ? data.criteria.join(', ') : '';
  const comment = (data.comment || '').trim();
  const contact = (data.contact || '').trim();

  const lines = [
    '⭐ <b>Обратная связь (' + escapeHtml_(rating) + '★)</b>',
    criteria ? 'Пункты: ' + escapeHtml_(criteria) : '',
    comment ? 'Комментарий: ' + escapeHtml_(comment) : '',
    contact ? 'Контакт: ' + escapeHtml_(contact) : '',
  ].filter(Boolean);

  sendTelegramHtml_(lines.join('\n'));

  appendRowSafe_(
    'Отзывы',
    ['Дата', 'Оценка', 'Критерии', 'Комментарий', 'Контакт'],
    [new Date(), rating, criteria, comment, contact]
  );
}
