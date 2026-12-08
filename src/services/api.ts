import { GAS_WEBAPP_URL } from '../config/appConfig';
import type { ReviewPayload } from '../types/app';
import type { BanquetLeadPayload } from '../types/banquet';

export interface BusyDatesResponse {
  dates: string[];
  syncedAt: string;
}

export interface LeadSubmitResult {
  ok: boolean;
  networkDelivered: boolean;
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
 * Единый слой API для занятых банкетных дат.
 * Текущий бэкенд: Google Apps Script (GAS_WEBAPP_URL).
 * На Этапе 2 легко заменяется на PocketBase без изменений в UI-компонентах.
 */
export async function fetchBusyDates(): Promise<BusyDatesResponse> {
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
    const syncedAt = new Intl.DateTimeFormat('ru-RU', {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date());

    return { dates, syncedAt };
  } finally {
    window.clearTimeout(timeoutId);
  }
}

async function postToGasWebApp(payload: unknown): Promise<LeadSubmitResult> {
  const body = JSON.stringify(payload);

  try {
    const response = await fetch(GAS_WEBAPP_URL, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body,
    });

    return {
      ok: response.ok,
      networkDelivered: response.ok,
    };
  } catch {
    // Fallback for strict GAS redirect CORS headers on static hosting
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
      };
    } catch {
      return {
        ok: false,
        networkDelivered: false,
      };
    }
  }
}

/**
 * Отправка банкетной сметы в GAS WebApp (Telegram-бот v2.5 + Google Таблица).
 * Использует text/plain во избежание CORS preflight у Google Apps Script,
 * с резервным no-cors fallback для надёжной доставки с GitHub Pages.
 */
export async function submitBanquetLead(
  payload: BanquetLeadPayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}

/**
 * Отправка обратной связи управляющему (оценки 1–4★) в GAS WebApp.
 */
export async function submitReview(
  payload: ReviewPayload,
): Promise<LeadSubmitResult> {
  return postToGasWebApp(payload);
}
