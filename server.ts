import { GoogleGenAI } from '@google/genai';
import express, { type Request, type Response } from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BANQUET_CATEGORIES,
  BANQUET_ITEMS,
  BANQUET_PRESETS,
} from './src/data/banquetMenu.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

// Simple per-IP in-memory rate limit for Gemini analysis endpoint (12 requests / 5 min)
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 12;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const prev = ipHits.get(ip) ?? [];
  const fresh = prev.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT_MAX_REQUESTS) {
    ipHits.set(ip, fresh);
    return true;
  }
  fresh.push(now);
  ipHits.set(ip, fresh);
  if (ipHits.size > 1000) {
    for (const [key, timestamps] of ipHits.entries()) {
      const valid = timestamps.filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);
      if (valid.length === 0) {
        ipHits.delete(key);
      } else {
        ipHits.set(key, valid);
      }
    }
  }
  return false;
}

const CATEGORY_LABELS = new Map<string, string>(
  BANQUET_CATEGORIES.map((cat) => [cat.id, cat.shortTitle]),
);

const BANQUET_MENU_CATALOG_TEXT = BANQUET_ITEMS.map((item) => {
  const category = CATEGORY_LABELS.get(item.categoryId) ?? item.categoryId;
  const weightPart = item.weight ? ` (${item.weight})` : '';
  return `- [${category}] ${item.name}${weightPart} — ${item.price} ₽`;
}).join('\n');

const BANQUET_PRESETS_TEXT = BANQUET_PRESETS.map(
  (preset) =>
    `- ${preset.title}: ~${preset.pricePerGuest} ₽/гость (${preset.outputPerGuest}) — ${preset.description}`,
).join('\n');

const BRIEF_ANALYZER_SYSTEM_INSTRUCTION = [
  'Ты — шеф-менеджер и операционный директор двухэтажного лаундж-бара «Волна Лаундж» (Череповец, ул. Социалистическая, 33).',
  'Твоя задача: на основе ответов заказчика из анкеты мероприятия подготовить практичные, точные и доброжелательные рекомендации по банкетному меню, расчёту порций, таймингу вечера и работе бара.',
  '',
  'ЖЁСТКИЕ ПРАВИЛА И ТАРИФЫ ПЛОЩАДКИ (КАНОНИЧЕСКАЯ БАЗА ЗНАНИЙ):',
  '• Возрастной ценз: строго 18+ (дети и несовершеннолетние не принимаются).',
  '• Аренда 2-го этажа (до 35 чел. комфортно): 20 000 ₽ за 6 часов (предоплата 50% = 10 000 ₽). Тихое место в центре города со своей парковкой, мощной вентиляцией, звуком, проектором и уютной диванной посадкой. Важно: классическая VIP-комната и VIP с караоке изолированы от общего зала 2-го этажа и остаются доступны другим гостям заведения — потоки гостей не пересекаются.',
  '• Закрытие всего здания (до 50 чел. комфортно, 50+ под фуршет): 30 000 ₽ за 6 часов (предоплата 50% = 15 000 ₽). В распоряжении компании 1-й этаж (бар, велком, танцы), 2-й этаж (банкетный зал и проектор), обе VIP-комнаты (классическая и с караоке) и игровые приставки. Летняя веранда работает только в летний сезон и ранней осенью.',
  '• Продление площадки свыше 6 часов: 5 000 ₽ / час (до 12 часов).',
  '• Пробковый сбор (ориентир): вино/игристое до 20% — 400 ₽/бут., крепкий алкоголь от 20% — 500 ₽/бут. На безалкогольные напитки и пиво пробкового сбора нет.',
  '• Предзаказ напитков: соки 2 л (ананас, яблоко, вишня, апельсин) — 500 ₽; газировка 2 л — 400 ₽.',
  '• Запрещены: конфетти, блёстки, хлопушки, пиротехника, скотч/гвозди на стенах. Караоке и стороннее оборудование требуют проверки минимум за 2 дня.',
  '• Плейлист, медиа и финальное согласование — минимум за 2–3 дня до банкета.',
  '',
  'ОРИЕНТИРЫ ФОРМАТОВ МЕНЮ:',
  BANQUET_PRESETS_TEXT,
  '',
  'ДЕЙСТВУЮЩЕЕ БАНКЕТНОЕ МЕНЮ «ВОЛНА ЛАУНДЖ» (ИСПОЛЬЗУЙ ТОЛЬКО ЭТИ РЕАЛЬНЫЕ БЛЮДА И ЦЕНЫ):',
  BANQUET_MENU_CATALOG_TEXT,
  '',
  'ПРАВИЛА ФОРМИРОВАНИЯ ОТВЕТА:',
  '1. В menuRecommendations подбери 6–9 сбалансированных позиций ТОЛЬКО из списка меню выше (ассорти-плато в стол, салаты, закуски/канапе или брускетты, основное горячее с гарниром — в зависимости от формата, способа подачи и числа гостей).',
  '2. Для каждой позиции рассчитай адекватное число порций под количество гостей из анкеты (например: плато 1 шт. на 5–7 гостей, салаты и горячее порционно или на 70–100% гостей, канапе/брускетты по 1–2 шт. на гостя) и честно посчитай estimatedPriceRub = цена_позиции * количество_порций.',
  '3. Если заказчик указал свой кейтеринг, всё равно предложи 4–6 дополняющих позиций из нашего меню (закуски к велкому/алкоголю, брускетты или плато), пояснив это в reason.',
  '4. В timeline составь чёткий хронологический план «Время — Событие» из 5–8 шагов от заезда подрядчиков/декора до финала, опираясь на время из анкеты (велком, официальная часть, подача горячего, вынос торта, кальяны, переход на пластик, танцы).',
  '5. В barAndPrepTips дай 4–6 конкретных советов: охлаждение своего алкоголя (обязательно предупреди, если хотят привезти вместе с гостями), подача бутылок (открытые/порционно или на столы), правило доп. заказов на баре (гости платят сами / общий счёт / лимит), лёд/бармен для коктейлей, расчёт соков/газировки, посуда/фужеры при 35+ гостях, дедлайн по плейлисту и тесту оборудования.',
  '6. В managerNotes укажи 2–4 коротких пункта для управляющего: что стоит уточнить с ЛПР до дня банкета (включая питание подрядчиков и пункты со статусом «пока не решили»).',
  '7. Пиши живым, аккуратным русским языком без Markdown-разметки и без выдуманных блюд.',
].join('\n');

const BRIEF_ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Краткое резюме концепции банкета (1–2 предложения).',
    },
    menuRecommendations: {
      type: 'array',
      description: 'Список рекомендованных блюд строго из банкетного меню Волна Лаундж.',
      items: {
        type: 'object',
        properties: {
          dishName: {
            type: 'string',
            description: 'Точное название блюда из действующего банкетного меню.',
          },
          category: {
            type: 'string',
            description: 'Категория (Салаты, Ассорти-плато, Закуски, Горячее и гарниры, Канапе, Брускетты).',
          },
          portions: {
            type: 'string',
            description: 'Рекомендуемое количество порций с пояснением (например: «6 плато (1 на 5–6 гостей)» или «30 порций»).',
          },
          estimatedPriceRub: {
            type: 'integer',
            description: 'Ориентировочная стоимость выбранного количества порций в рублях.',
          },
          reason: {
            type: 'string',
            description: 'Короткое объяснение, почему это блюдо подходит под формат мероприятия.',
          },
        },
        required: ['dishName', 'category', 'portions', 'estimatedPriceRub', 'reason'],
      },
    },
    estimatedMenuTotalRub: {
      type: 'integer',
      description: 'Суммарная ориентировочная стоимость рекомендованных позиций меню в рублях.',
    },
    timeline: {
      type: 'array',
      description: 'Пошаговый тайминг банкета в формате Время — Событие.',
      items: {
        type: 'object',
        properties: {
          time: {
            type: 'string',
            description: 'Время или временной слот (например: «17:00» или «18:00–18:30»).',
          },
          title: {
            type: 'string',
            description: 'Короткое название этапа.',
          },
          details: {
            type: 'string',
            description: 'Конкретное действие для организаторов, зала, бара или кухни.',
          },
        },
        required: ['time', 'title', 'details'],
      },
    },
    barAndPrepTips: {
      type: 'array',
      description: 'Практические советы по бару, напиткам, посуде, кальянам и подготовке.',
      items: { type: 'string' },
    },
    managerNotes: {
      type: 'array',
      description: 'Ключевые акценты и пробелы анкеты, которые управляющему стоит уточнить у ЛПР.',
      items: { type: 'string' },
    },
  },
  required: [
    'summary',
    'menuRecommendations',
    'estimatedMenuTotalRub',
    'timeline',
    'barAndPrepTips',
    'managerNotes',
  ],
};

function sanitizeString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  return value.replace(/\r\n/g, '\n').trim().slice(0, maxLength);
}

interface SanitizedBriefInput {
  funnelMode: string;
  leadIntent: string;
  pendingClarification: string[];
  eventName: string;
  eventDateFormatted: string;
  eventTimeRange: string;
  setupArrivalTime: string;
  guestsCount: string;
  decisionMaker: string;
  closureFormat: string;
  seatingWishes: string;
  decorAndPhotozone: string;
  welcomeDrink: string;
  programTimeline: string;
  alcoholFormat: string;
  alcoholDeliveryTiming: string;
  guestAlcoholCocktails: string;
  drinksPreorder: string;
  glasswareFormat: string;
  foodCateringCake: string;
  foodServingStyle: string;
  alcoholBottleServing: string;
  extraBarOrdersPolicy: string;
  hookahFormat: string;
  hookahLimitAndZones: string;
  contractors: string;
  contractorHospitality: string;
  vipOrAllergies: string;
  equipmentNeeds: string;
  karaokeOrExtra: string;
  playlistDeadline: string;
  paymentAndRequisites: string;
  additionalWishes: string;
  answersSummary: string;
  calculatorSummary: string;
}

function validateAndSanitizeBriefBody(body: unknown): SanitizedBriefInput | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return null;
  }
  const obj = body as Record<string, unknown>;
  const eventName = sanitizeString(obj.eventName, 160);
  const guestsCount = sanitizeString(obj.guestsCount, 80);
  const eventTimeRange = sanitizeString(obj.eventTimeRange, 80);

  if (eventName.length < 2 || guestsCount.length < 1 || eventTimeRange.length < 2) {
    return null;
  }

  let calculatorSummary = '';
  if (typeof obj.estimate === 'object' && obj.estimate !== null && !Array.isArray(obj.estimate)) {
    const est = obj.estimate as Record<string, unknown>;
    const formatLabel = sanitizeString(est.formatLabel, 80);
    const kitchenSummary = sanitizeString(est.kitchenSummary, 160);
    const selectedItemsText = sanitizeString(est.selectedItemsText, 1800);
    const totalCost = Math.max(0, Math.round(Number(est.totalCost) || 0));
    const rentCost = Math.max(0, Math.round(Number(est.rentCost) || 0));
    const kitchenCost = Math.max(0, Math.round(Number(est.kitchenCost) || 0));
    const hours = Math.max(0, Math.round(Number(est.hours) || 0));
    const parts = [
      formatLabel ? `Площадка по калькулятору: ${formatLabel} (${hours} ч, аренда ${rentCost} ₽)` : '',
      kitchenSummary ? `Выбранный режим кухни: ${kitchenSummary} (${kitchenCost} ₽)` : '',
      totalCost > 0 ? `Итого по калькулятору: ${totalCost} ₽` : '',
      selectedItemsText ? `Уже выбранные заказчиком блюда:\n${selectedItemsText}` : '',
    ].filter(Boolean);
    calculatorSummary = parts.join('\n');
  }

  const pendingClarification = Array.isArray(obj.pending_clarification)
    ? obj.pending_clarification
        .map((item) => sanitizeString(item, 180))
        .filter(Boolean)
        .slice(0, 20)
    : [];

  return {
    funnelMode: sanitizeString(obj.funnel_mode, 40) || 'full_brief',
    leadIntent: sanitizeString(obj.lead_intent, 40) || 'ready_to_book',
    pendingClarification,
    eventName,
    eventDateFormatted: sanitizeString(obj.eventDateFormatted ?? obj.eventDate, 40) || 'Пока не выбрана',
    eventTimeRange,
    setupArrivalTime: sanitizeString(obj.setupArrivalTime, 120) || 'Уточним позже',
    guestsCount,
    decisionMaker: sanitizeString(obj.decisionMaker, 160) || 'Не указано',
    closureFormat: sanitizeString(obj.closureFormat, 100) || 'Не указано',
    seatingWishes: sanitizeString(obj.seatingWishes, 600) || 'Не указано',
    decorAndPhotozone: sanitizeString(obj.decorAndPhotozone, 600) || 'Не указано',
    welcomeDrink: sanitizeString(obj.welcomeDrink, 140) || 'Не указано',
    programTimeline: sanitizeString(obj.programTimeline, 1200) || 'Не указано',
    alcoholFormat: sanitizeString(obj.alcoholFormat, 140) || 'Не указано',
    alcoholDeliveryTiming: sanitizeString(obj.alcoholDeliveryTiming, 140) || 'Не указано',
    guestAlcoholCocktails: sanitizeString(obj.guestAlcoholCocktails, 140) || 'Не указано',
    drinksPreorder: sanitizeString(obj.drinksPreorder, 500) || 'Не указано',
    glasswareFormat: sanitizeString(obj.glasswareFormat, 160) || 'Не указано',
    foodCateringCake: sanitizeString(obj.foodCateringCake, 600) || 'Не указано',
    foodServingStyle: sanitizeString(obj.foodServingStyle, 160) || 'Не указано',
    alcoholBottleServing: sanitizeString(obj.alcoholBottleServing, 160) || 'Не указано',
    extraBarOrdersPolicy: sanitizeString(obj.extraBarOrdersPolicy, 220) || 'Не указано',
    hookahFormat: sanitizeString(obj.hookahFormat, 140) || 'Не указано',
    hookahLimitAndZones: sanitizeString(obj.hookahLimitAndZones, 300) || 'Не указано',
    contractors: sanitizeString(obj.contractors, 500) || 'Не указано',
    contractorHospitality: sanitizeString(obj.contractorHospitality, 300) || 'Не указано',
    vipOrAllergies: sanitizeString(obj.vipOrAllergies, 400) || 'Нет',
    equipmentNeeds: sanitizeString(obj.equipmentNeeds, 400) || 'Не указано',
    karaokeOrExtra: sanitizeString(obj.karaokeOrExtra, 140) || 'Нет',
    playlistDeadline: sanitizeString(obj.playlistDeadline, 200) || 'Не указано',
    paymentAndRequisites: sanitizeString(obj.paymentAndRequisites, 500) || 'Не указано',
    additionalWishes: sanitizeString(obj.additionalWishes, 800) || '',
    answersSummary: sanitizeString(obj.answersSummary, 5000),
    calculatorSummary,
  };
}

function buildUserPromptFromBrief(brief: SanitizedBriefInput): string {
  const calcNote = brief.calculatorSummary
    ? '\n\nДАННЫЕ ИЗ БАНКЕТНОГО КАЛЬКУЛЯТОРА (учти уже выбранные заказчиком блюда и формат, дополни их при необходимости):\n' +
      brief.calculatorSummary
    : '';

  const pendingNote =
    brief.pendingClarification.length > 0
      ? '\n\nПУНКТЫ, КОТОРЫЕ ЗАКАЗЧИК ОТМЕТИЛ КАК «ПОКА НЕ РЕШИЛИ / НУЖЕН СОВЕТ» (вынеси их в managerNotes с дружелюбными подсказками):\n' +
        brief.pendingClarification.map((item) => `- ${item}`).join('\n')
      : '';

  if (brief.answersSummary.length > 40) {
    return (
      'Проанализируй заполненную анкету мероприятия «Волна Лаундж» (строго 18+) и верни структурированный JSON-план с подбором реальных блюд меню, расчётом порций, таймингом и советами по бару:\n\n' +
      brief.answersSummary +
      calcNote +
      pendingNote
    );
  }

  return [
    'Проанализируй заполненную анкету мероприятия «Волна Лаундж» (строго 18+) и верни структурированный JSON-план:',
    `1. Мероприятие: ${brief.eventName}`,
    `2. Дата: ${brief.eventDateFormatted}`,
    `3. Время (гости): ${brief.eventTimeRange}`,
    `4. Заезд подрядчиков: ${brief.setupArrivalTime}`,
    `5. Гости: ${brief.guestsCount}`,
    `6. ЛПР: ${brief.decisionMaker}`,
    `7. Формат закрытия: ${brief.closureFormat}`,
    `8. Рассадка: ${brief.seatingWishes}`,
    `9. Декор и фотозона: ${brief.decorAndPhotozone}`,
    `10. Велком-дринк: ${brief.welcomeDrink}`,
    `11. Программа: ${brief.programTimeline}`,
    `12. Алкоголь: ${brief.alcoholFormat}`,
    `13. Завоз алкоголя: ${brief.alcoholDeliveryTiming}`,
    `14. Коктейли из алкоголя гостей: ${brief.guestAlcoholCocktails}`,
    `15. Предзаказ соков/газировки: ${brief.drinksPreorder}`,
    `16. Подача бутылок: ${brief.alcoholBottleServing}`,
    `17. Доп. заказы на баре сверх бюджета: ${brief.extraBarOrdersPolicy}`,
    `18. Посуда: ${brief.glasswareFormat}`,
    `19. Подача еды: ${brief.foodServingStyle}`,
    `20. Еда/кейтеринг/торт: ${brief.foodCateringCake}`,
    `21. Кальяны: ${brief.hookahFormat}`,
    `22. Лимит кальянов и зоны: ${brief.hookahLimitAndZones}`,
    `23. Подрядчики: ${brief.contractors}`,
    `24. Питание/гримёрка подрядчиков: ${brief.contractorHospitality}`,
    `25. Особые гости / аллергии: ${brief.vipOrAllergies}`,
    `26. Оборудование и музыка: ${brief.equipmentNeeds}`,
    `27. Караоке/активности: ${brief.karaokeOrExtra}`,
    `28. Дедлайн медиа: ${brief.playlistDeadline}`,
    `29. Оплата: ${brief.paymentAndRequisites}`,
    brief.additionalWishes ? `30. Доп. пожелания: ${brief.additionalWishes}` : '',
  ].filter(Boolean).join('\n') + calcNote + pendingNote;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function normalizeParsedPlan(raw: unknown) {
  if (typeof raw !== 'object' || raw === null) {
    throw new Error('Empty JSON object from Gemini');
  }
  const obj = raw as Record<string, unknown>;

  const menuRecommendations = Array.isArray(obj.menuRecommendations)
    ? obj.menuRecommendations
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        .slice(0, 12)
        .map((item) => ({
          dishName: sanitizeString(item.dishName, 180) || 'Позиция банкетного меню',
          category: sanitizeString(item.category, 80) || 'Меню',
          portions: sanitizeString(item.portions, 120) || 'По согласованию',
          estimatedPriceRub: Math.max(0, Math.round(Number(item.estimatedPriceRub) || 0)),
          reason: sanitizeString(item.reason, 260),
        }))
    : [];

  const computedTotal = menuRecommendations.reduce(
    (sum, item) => sum + item.estimatedPriceRub,
    0,
  );
  const declaredTotal = Math.max(0, Math.round(Number(obj.estimatedMenuTotalRub) || 0));

  const timeline = Array.isArray(obj.timeline)
    ? obj.timeline
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        .slice(0, 12)
        .map((item) => ({
          time: sanitizeString(item.time, 40) || '—',
          title: sanitizeString(item.title, 140) || 'Этап',
          details: sanitizeString(item.details, 320),
        }))
    : [];

  const barAndPrepTips = Array.isArray(obj.barAndPrepTips)
    ? obj.barAndPrepTips
        .map((tip) => sanitizeString(tip, 320))
        .filter(Boolean)
        .slice(0, 10)
    : [];

  const managerNotes = Array.isArray(obj.managerNotes)
    ? obj.managerNotes
        .map((note) => sanitizeString(note, 320))
        .filter(Boolean)
        .slice(0, 8)
    : [];

  return {
    summary: sanitizeString(obj.summary, 420),
    menuRecommendations,
    estimatedMenuTotalRub: computedTotal > 0 ? computedTotal : declaredTotal,
    timeline,
    barAndPrepTips,
    managerNotes,
    generatedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/brief/analyze', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        error: 'Слишком много запросов на анализ анкеты. Попробуйте через пару минут.',
      });
      return;
    }

    const brief = validateAndSanitizeBriefBody(req.body);
    if (!brief) {
      res.status(400).json({
        error: 'Заполните обязательные поля анкеты (название мероприятия, время и количество гостей).',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Сервис ИИ-рекомендаций Gemini пока не настроен на сервере.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: BRIEF_ANALYZER_SYSTEM_INSTRUCTION,
        input: buildUserPromptFromBrief(brief),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BRIEF_ANALYSIS_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Gemini вернул пустой ответ. Попробуйте повторить анализ.',
        });
        return;
      }

      const parsedJson = JSON.parse(rawText) as unknown;
      const plan = normalizeParsedPlan(parsedJson);

      res.json({ ok: true, plan });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('[/api/brief/analyze] Gemini error:', message);

      if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Превышен лимит запросов к Gemini API. Попробуйте чуть позже.',
        });
        return;
      }
      if (message.includes('403') || message.includes('API_KEY_INVALID')) {
        res.status(502).json({
          error: 'Не удалось авторизоваться в Gemini API. Проверьте ключ в настройках сервера.',
        });
        return;
      }

      res.status(502).json({
        error: 'Не удалось сформировать рекомендации Gemini. Попробуйте повторить запрос.',
      });
    }
  });

  const httpServer = http.createServer(app);

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const hmrConfig = hmrDisabled ? false : { server: httpServer };
    const wsConfig = hmrDisabled ? false : { server: httpServer };

    // When HMR is disabled (AI Studio preview), serve a lightweight zero-WebSocket
    // /@vite/client shim so styles & modules load cleanly without WS errors or
    // automatic location.reload() on reverse-proxy idle disconnects.
    if (hmrDisabled) {
      const NOOP_VITE_CLIENT_JS = [
        'const sheetsMap = new Map();',
        'export function updateStyle(id, content) {',
        '  if (typeof document === "undefined") return;',
        '  let style = sheetsMap.get(id);',
        '  if (!style) {',
        '    style = document.createElement("style");',
        '    style.setAttribute("type", "text/css");',
        '    style.setAttribute("data-vite-dev-id", id);',
        '    style.textContent = content;',
        '    document.head.appendChild(style);',
        '    sheetsMap.set(id, style);',
        '  } else {',
        '    style.textContent = content;',
        '  }',
        '}',
        'export function removeStyle(id) {',
        '  const style = sheetsMap.get(id);',
        '  if (style) {',
        '    document.head.removeChild(style);',
        '    sheetsMap.delete(id);',
        '  }',
        '}',
        'export function createHotContext() {',
        '  const noop = () => {};',
        '  return { data: {}, accept: noop, acceptExports: noop, dispose: noop, prune: noop, decline: noop, invalidate: noop, on: noop, off: noop, send: noop };',
        '}',
        'export function injectQuery(url, queryToInject) {',
        '  if (!url || (!url.startsWith(".") && !url.startsWith("/"))) return url;',
        '  const [pathname, searchAndHash = ""] = url.split("?");',
        '  const [search, hash = ""] = searchAndHash.split("#");',
        '  const query = search ? `${queryToInject}&${search}` : queryToInject;',
        '  return `${pathname}?${query}${hash ? `#${hash}` : ""}`;',
        '}',
        'export class ErrorOverlay {}',
      ].join('\n');

      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.send(NOOP_VITE_CLIENT_JS);
      });
    }

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrConfig,
        ws: wsConfig,
        watch: hmrDisabled ? null : {},
      },
      plugins: [
        {
          name: 'volna-express-hmr',
          config(userConfig) {
            userConfig.server = {
              ...userConfig.server,
              middlewareMode: true,
              hmr: hmrConfig,
              ws: wsConfig,
              watch: hmrDisabled ? null : userConfig.server?.watch,
            };
          },
        },
      ],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Volna Lounge server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
