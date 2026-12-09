import type { VenueScheduleStatus } from '../types/app';

const MOSCOW_TIMEZONE = 'Europe/Moscow';
const OPEN_HOUR = 13;
const KITCHEN_OPEN_HOUR = 18;
const NIGHT_CUTOFF_HOUR = 5;

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface ScheduleRow {
  days: string;
  hours: string;
}

export const VENUE_SCHEDULE_ROWS: readonly ScheduleRow[] = [
  { days: 'Вс–Чт', hours: '13:00–01:00' },
  { days: 'Пт–Сб', hours: '13:00–02:00' },
] as const;

interface MoscowTimeParts {
  dayOfWeek: number;
  hour: number;
  minute: number;
}

function getMoscowTimeParts(date: Date): MoscowTimeParts {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: MOSCOW_TIMEZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  let weekdayToken = 'Mon';
  let hour = 0;
  let minute = 0;

  for (const part of parts) {
    if (part.type === 'weekday') {
      weekdayToken = part.value;
    } else if (part.type === 'hour') {
      const parsed = Number.parseInt(part.value, 10);
      hour = Number.isNaN(parsed) ? 0 : parsed % 24;
    } else if (part.type === 'minute') {
      const parsed = Number.parseInt(part.value, 10);
      minute = Number.isNaN(parsed) ? 0 : parsed;
    }
  }

  return {
    dayOfWeek: WEEKDAY_MAP[weekdayToken] ?? 1,
    hour,
    minute,
  };
}

function isWeekendScheduleDay(dayOfWeek: number): boolean {
  // Friday (5) and Saturday (6) work until 02:00
  return dayOfWeek === 5 || dayOfWeek === 6;
}

function formatTwoDigits(value: number): string {
  return value.toString().padStart(2, '0');
}

export function getVenueScheduleStatus(date: Date = new Date()): VenueScheduleStatus {
  const { dayOfWeek, hour, minute } = getMoscowTimeParts(date);
  const currentMinutes = hour * 60 + minute;
  const moscowTime = `${formatTwoDigits(hour)}:${formatTwoDigits(minute)}`;
  const kitchenOpensAtLabel = `${formatTwoDigits(KITCHEN_OPEN_HOUR)}:00`;

  const todayIsWeekend = isWeekendScheduleDay(dayOfWeek);
  const todayCloseLabel = todayIsWeekend ? '02:00' : '01:00';
  const todayHoursLabel = `${formatTwoDigits(OPEN_HOUR)}:00–${todayCloseLabel}`;
  const isWeekdayCalendar = dayOfWeek >= 1 && dayOfWeek <= 5;

  // Overnight hours (00:00–04:59) belong to the previous calendar day's shift:
  // both lounge and main kitchen stay open until 01:00 (Sun–Thu) / 02:00 (Fri–Sat).
  if (hour < NIGHT_CUTOFF_HOUR) {
    const previousDay = (dayOfWeek + 6) % 7;
    const prevWasWeekend = isWeekendScheduleDay(previousDay);
    const closeHour = prevWasWeekend ? 2 : 1;
    const closeLabel = prevWasWeekend ? '02:00' : '01:00';
    const isOpen = currentMinutes < closeHour * 60;

    return {
      isOpen,
      isKitchenOpen: isOpen,
      kitchenOpensAtLabel,
      statusLabel: isOpen ? `Открыто до ${closeLabel}` : `Откроемся в ${formatTwoDigits(OPEN_HOUR)}:00`,
      todayHoursLabel,
      moscowTime,
      isWeekendShift: prevWasWeekend,
      isDaytimeHookahTariff: false,
    };
  }

  // Active daytime & evening shift (13:00–23:59):
  // Lounge is open from 13:00; main kitchen accepts orders from 18:00 MSK.
  // Weekday hookah daytime tariff (800 ₽) applies Mon–Fri before 18:00 MSK.
  if (hour >= OPEN_HOUR) {
    return {
      isOpen: true,
      isKitchenOpen: hour >= KITCHEN_OPEN_HOUR,
      kitchenOpensAtLabel,
      statusLabel: `Открыто до ${todayCloseLabel}`,
      todayHoursLabel,
      moscowTime,
      isWeekendShift: todayIsWeekend,
      isDaytimeHookahTariff: isWeekdayCalendar && hour < KITCHEN_OPEN_HOUR,
    };
  }

  // Morning closed window (05:00–12:59)
  return {
    isOpen: false,
    isKitchenOpen: false,
    kitchenOpensAtLabel,
    statusLabel: `Откроемся в ${formatTwoDigits(OPEN_HOUR)}:00`,
    todayHoursLabel,
    moscowTime,
    isWeekendShift: todayIsWeekend,
    isDaytimeHookahTariff: isWeekdayCalendar,
  };
}
