import { GAS_WEBAPP_URL, VK_URL } from '../config/appConfig';
import type { ReviewPayload } from '../types/app';
import type { BanquetLeadPayload } from '../types/banquet';
import type {
  EventBriefAiPlan,
  EventBriefPayload,
  QuickEstimatePayload,
} from '../types/brief';
import type { VenueEvent, WeeklyScheduleDay } from '../types/events';

export interface BusyDatesResponse {
  dates: string[];
  stopList: string[];
  events: VenueEvent[];
  weeklySchedule: WeeklyScheduleDay[];
  syncedAt: string;
}

export interface LeadSubmitResult {
  ok: boolean;
  networkDelivered: boolean;
  deliveryMode?: 'opaque' | 'offline' | 'error';
}

let inflightGasRequest: Promise<BusyDatesResponse> | null = null;
let cachedGasResponse: { data: BusyDatesResponse; timestamp: number } | null =
  null;
const GAS_MEMORY_CACHE_MS = 15_000;

function extractStopListFromPayload(payload: unknown): string[] {
  if (typeof payload !== 'object' || payload === null) {
    return [];
  }
  const record = payload as Record<string, unknown>;
  const rawList = record.stopList ?? record.stop_list ?? record.stoplist;
  if (!Array.isArray(rawList)) {
    return [];
  }
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of rawList) {
    const name =
      typeof entry === 'string'
        ? entry.trim()
        : typeof entry === 'object' && entry !== null
          ? String((entry as Record<string, unknown>).name ?? '').trim()
          : '';
    if (name && !seen.has(name.toLowerCase())) {
      seen.add(name.toLowerCase());
      result.push(name);
    }
  }
  return result;
}

function isSafeHttpUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') {
    return undefined;
  }
  const trimmed = raw.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

function extractEventsFromPayload(payload: unknown): VenueEvent[] {
  if (typeof payload !== 'object' || payload === null) {
    return [];
  }
  const record = payload as Record<string, unknown>;
  const rawEvents = record.events ?? record.afisha;
  if (!Array.isArray(rawEvents)) {
    return [];
  }

  const result: VenueEvent[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < rawEvents.length; i += 1) {
    const entry = rawEvents[i];
    if (typeof entry !== 'object' || entry === null) {
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const title = String(obj.title ?? '').trim();
    const fullText = String(obj.fullText ?? obj.text ?? obj.summary ?? '').trim();
    const summary = String(obj.summary ?? fullText).trim();
    if (!title && !summary) {
      continue;
    }

    const id = String(obj.id ?? `vk-event-${i + 1}`).trim();
    if (seenIds.has(id)) {
      continue;
    }
    seenIds.add(id);

    const isoDate = normalizeDateToken(obj.isoDate ?? obj.date) ?? undefined;
    const dateLabel =
      String(obj.dateLabel ?? '').trim() ||
      (isoDate ? formatShortRuDate(isoDate) : 'Анонс из ВК');

    result.push({
      id,
      title: title || 'Событие в «Волна Лаундж»',
      dateLabel,
      isoDate,
      summary: summary || title,
      fullText: fullText || summary || title,
      imageUrl: isSafeHttpUrl(obj.imageUrl ?? obj.photoUrl ?? obj.image),
      vkPostUrl: isSafeHttpUrl(obj.vkPostUrl ?? obj.url) ?? VK_URL,
      tag: String(obj.tag ?? '').trim() || undefined,
      pinned: Boolean(obj.pinned),
    });
  }

  return result;
}

const DAY_INDEX_DEFAULTS: Record<number, { shortDay: string; dayLabel: string }> = {
  1: { shortDay: 'Пн', dayLabel: 'Понедельник' },
  2: { shortDay: 'Вт', dayLabel: 'Вторник' },
  3: { shortDay: 'Ср', dayLabel: 'Среда' },
  4: { shortDay: 'Чт', dayLabel: 'Четверг' },
  5: { shortDay: 'Пт', dayLabel: 'Пятница' },
  6: { shortDay: 'Сб', dayLabel: 'Суббота' },
  7: { shortDay: 'Вс', dayLabel: 'Воскресенье' },
};

function extractWeeklyScheduleFromPayload(payload: unknown): WeeklyScheduleDay[] {
  if (typeof payload !== 'object' || payload === null) {
    return [];
  }
  const record = payload as Record<string, unknown>;
  const rawSchedule = record.weeklySchedule ?? record.weekly_schedule ?? record.schedule;
  if (!Array.isArray(rawSchedule)) {
    return [];
  }

  const parsed: WeeklyScheduleDay[] = [];
  for (const entry of rawSchedule) {
    if (typeof entry !== 'object' || entry === null) {
      continue;
    }
    const obj = entry as Record<string, unknown>;
    const numericDay = Number(obj.dayIndex ?? obj.day);
    if (!Number.isInteger(numericDay) || numericDay < 1 || numericDay > 7) {
      continue;
    }
    const dayIndex = numericDay as 1 | 2 | 3 | 4 | 5 | 6 | 7;
    const fallbackNames = DAY_INDEX_DEFAULTS[dayIndex];
    const title = String(obj.title ?? '').trim();
    const description = String(obj.description ?? '').trim();
    if (!title && !description) {
      continue;
    }

    parsed.push({
      dayIndex,
      shortDay: String(obj.shortDay ?? '').trim() || fallbackNames.shortDay,
      dayLabel: String(obj.dayLabel ?? '').trim() || fallbackNames.dayLabel,
      hours: String(obj.hours ?? '').trim() || (dayIndex === 5 || dayIndex === 6 ? '13:00–02:00' : '13:00–01:00'),
      title: title || fallbackNames.dayLabel,
      description,
      accentTag: String(obj.accentTag ?? '').trim() || undefined,
    });
  }

  return parsed.sort((a, b) => a.dayIndex - b.dayIndex);
}

function formatShortRuDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) {
    return iso;
  }
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return new Intl.DateTimeFormat('ru-RU', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  }).format(parsed);
}

/**
 * Нормализует дату из форматов YYYY-MM-DD, ISO-строки или DD.MM.YYYY в YYYY-MM-DD.
 */
function normalizeDateToken(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  // YYYY-MM-DD (or ISO timestamp prefix)
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }

  // DD.MM.YYYY
  const ruMatch = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(trimmed);
  if (ruMatch) {
    return `${ruMatch[3]}-${ruMatch[2]}-${ruMatch[1]}`;
  }

  return null;
}

function extractDatesFromPayload(payload: unknown): string[] {
  const candidates: unknown[] = [];

  if (Array.isArray(payload)) {
    candidates.push(...payload);
  } else if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    const listKeys = [
      'busyDates',
      'busy_dates',
      'dates',
      'bookedDates',
      'booked',
      'data',
      'items',
    ];
    for (const key of listKeys) {
      const value = record[key];
      if (Array.isArray(value)) {
        candidates.push(...value);
        break;
      }
    }
  }

  const normalized = new Set<string>();
  for (const item of candidates) {
    if (typeof item === 'string') {
      const parsed = normalizeDateToken(item);
      if (parsed) {
        normalized.add(parsed);
      }
    } else if (typeof item === 'object' && item !== null) {
      const obj = item as Record<string, unknown>;
      const parsed = normalizeDateToken(obj.date ?? obj.day ?? obj.value);
      if (parsed) {
        normalized.add(parsed);
      }
    }
  }

  return Array.from(normalized).sort();
}

/**
 * Единый слой API для занятых банкетных дат, живого стоп-листа,
 * афиши из ВК и расписания недели.
 * Текущий бэкенд: Google Apps Script v3.1 (GAS_WEBAPP_URL).
 */
export async function fetchBusyDates(force = false): Promise<BusyDatesResponse> {
  const now = Date.now();
  if (
    !force &&
    cachedGasResponse &&
    now - cachedGasResponse.timestamp < GAS_MEMORY_CACHE_MS
  ) {
    return cachedGasResponse.data;
  }

  if (inflightGasRequest) {
    return inflightGasRequest;
  }

  const request = (async (): Promise<BusyDatesResponse> => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 10000);

    try {
      const url = `${GAS_WEBAPP_URL}?t=${Date.now()}`;
      const response = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data: unknown = await response.json();
      const dates = extractDatesFromPayload(data);
      const stopList = extractStopListFromPayload(data);
      const events = extractEventsFromPayload(data);
      const weeklySchedule = extractWeeklyScheduleFromPayload(data);
      const syncedAt = new Intl.DateTimeFormat('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());

      const parsed: BusyDatesResponse = {
        dates,
        stopList,
        events,
        weeklySchedule,
        syncedAt,
      };
      cachedGasResponse = { data: parsed, timestamp: Date.now() };
      return parsed;
    } finally {
      window.clearTimeout(timeoutId);
      inflightGasRequest = null;
    }
  })();

  inflightGasRequest = request;
  return request;
}

export async function fetchStopList(): Promise<string[]> {
  const { stopList } = await fetchBusyDates();
  return stopList;
}

async function postToGasWebApp(payload: unknown): Promise<LeadSubmitResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      networkDelivered: false,
      deliveryMode: 'offline',
    };
  }

  const body = JSON.stringify(payload);

  try {
    await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });
    return {
      ok: true,
      networkDelivered: true,
      deliveryMode: 'opaque',
    };
  } catch {
    return {
      ok: false,
      networkDelivered: false,
      deliveryMode: 'error',
    };
  }
}

export async function submitBanquetLead(
  payload: BanquetLeadPayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}

export async function submitReview(
  payload: ReviewPayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}

export async function submitEventBrief(
  payload: EventBriefPayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}

export async function submitQuickEstimate(
  payload: QuickEstimatePayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}

export interface AnalyzeEventBriefResult {
  ok: boolean;
  plan?: EventBriefAiPlan;
  error?: string;
}

export async function analyzeEventBriefWithGemini(
  payload: EventBriefPayload,
): Promise<AnalyzeEventBriefResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      error: 'Нет подключения к интернету для формирования ИИ-рекомендаций.',
    };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 35_000);

  try {
    const response = await fetch('/api/brief/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => null)) as
      | { ok?: boolean; plan?: EventBriefAiPlan; error?: string }
      | null;

    if (!response.ok || !data?.ok || !data.plan) {
      return {
        ok: false,
        error:
          data?.error ||
          'Не удалось получить ИИ-рекомендации Gemini. Попробуйте повторить.',
      };
    }

    return { ok: true, plan: data.plan };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        ok: false,
        error:
          'ИИ-анализ занял слишком много времени. Нажмите «Повторить анализ ИИ».',
      };
    }
    return {
      ok: false,
      error: 'Сервис ИИ-рекомендаций сейчас недоступен. Попробуйте ещё раз.',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function formatAiPlanPlainText(
  plan: EventBriefAiPlan,
  eventName: string,
  eventDateFormatted: string,
): string {
  const lines: string[] = [
    `РЕКОМЕНДАЦИИ GEMINI — «ВОЛНА ЛАУНДЖ»`,
    `Мероприятие: ${eventName} (${eventDateFormatted})`,
    '',
  ];

  if (plan.summary) {
    lines.push(plan.summary, '');
  }

  if (plan.menuRecommendations.length > 0) {
    lines.push('РЕКОМЕНДУЕМОЕ БАНКЕТНОЕ МЕНЮ:');
    for (const item of plan.menuRecommendations) {
      const priceLabel =
        item.estimatedPriceRub > 0
          ? ` — ~${item.estimatedPriceRub.toLocaleString('ru-RU')} ₽`
          : '';
      lines.push(
        `• ${item.dishName} (${item.category}): ${item.portions}${priceLabel}${item.reason ? ` — ${item.reason}` : ''}`,
      );
    }
    if (plan.estimatedMenuTotalRub > 0) {
      lines.push(
        `Ориентир по кухне: ~${plan.estimatedMenuTotalRub.toLocaleString('ru-RU')} ₽`,
      );
    }
    lines.push('');
  }

  if (plan.timeline.length > 0) {
    lines.push('РЕКОМЕНДУЕМЫЙ ТАЙМИНГ («ВРЕМЯ — СОБЫТИЕ»):');
    for (const step of plan.timeline) {
      lines.push(
        `• ${step.time} — ${step.title}${step.details ? `: ${step.details}` : ''}`,
      );
    }
    lines.push('');
  }

  if (plan.barAndPrepTips.length > 0) {
    lines.push('СОВЕТЫ ПО БАРУ И ПОДГОТОВКЕ:');
    for (const tip of plan.barAndPrepTips) {
      lines.push(`• ${tip}`);
    }
  }

  return lines.join('\n').trim();
}
