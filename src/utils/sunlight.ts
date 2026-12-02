/**
 * Расчёт естественного светового дня (восход и закат солнца)
 * для г. Череповца (59.1333° N, 37.9000° E, часовой пояс Europe/Moscow, UTC+3)
 * по стандартному солнечному алгоритму NOAA.
 */

export type AppTheme = 'light' | 'dark';

export interface DaylightInfo {
  isDaylight: boolean;
  phase: 'day' | 'night';
  autoTheme: AppTheme;
  sunriseLabel: string;
  sunsetLabel: string;
  dateKey: string;
}

const CHEREPOVETS_LAT_DEG = 59.1333;
const CHEREPOVETS_LON_DEG = 37.9;
const MOSCOW_UTC_OFFSET_HOURS = 3;
const OFFICIAL_ZENITH_DEG = 90.833;
const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

function getMoscowDateParts(date: Date): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });

  const parts = formatter.formatToParts(date);
  let year = 2026;
  let month = 1;
  let day = 1;
  let hour = 12;
  let minute = 0;

  for (const part of parts) {
    const num = Number.parseInt(part.value, 10);
    if (Number.isNaN(num)) continue;
    if (part.type === 'year') year = num;
    else if (part.type === 'month') month = num;
    else if (part.type === 'day') day = num;
    else if (part.type === 'hour') hour = num % 24;
    else if (part.type === 'minute') minute = num;
  }

  return { year, month, day, hour, minute };
}

function getDayOfYear(year: number, month: number, day: number): number {
  const start = Date.UTC(year, 0, 0);
  const current = Date.UTC(year, month - 1, day);
  return Math.floor((current - start) / 86_400_000);
}

function formatMinutesAsTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function calcSunEventMinutes(
  dayOfYear: number,
  isSunrise: boolean,
): number {
  const lngHour = CHEREPOVETS_LON_DEG / 15;
  const t = dayOfYear + ((isSunrise ? 6 : 18) - lngHour) / 24;

  // Sun's mean anomaly
  const meanAnomaly = 0.9856 * t - 3.289;

  // Sun's true longitude
  let trueLng =
    meanAnomaly +
    1.916 * Math.sin(meanAnomaly * DEG_TO_RAD) +
    0.02 * Math.sin(2 * meanAnomaly * DEG_TO_RAD) +
    282.634;
  trueLng = ((trueLng % 360) + 360) % 360;

  // Sun's right ascension
  let rightAscension =
    RAD_TO_DEG * Math.atan(0.91764 * Math.tan(trueLng * DEG_TO_RAD));
  rightAscension = ((rightAscension % 360) + 360) % 360;

  const lngQuadrant = Math.floor(trueLng / 90) * 90;
  const raQuadrant = Math.floor(rightAscension / 90) * 90;
  rightAscension = (rightAscension + (lngQuadrant - raQuadrant)) / 15;

  // Sun's declination
  const sinDec = 0.39782 * Math.sin(trueLng * DEG_TO_RAD);
  const cosDec = Math.cos(Math.asin(sinDec));

  // Sun's local hour angle
  const cosH =
    (Math.cos(OFFICIAL_ZENITH_DEG * DEG_TO_RAD) -
      sinDec * Math.sin(CHEREPOVETS_LAT_DEG * DEG_TO_RAD)) /
    (cosDec * Math.cos(CHEREPOVETS_LAT_DEG * DEG_TO_RAD));

  // Clamp for extreme high-latitude twilight safety
  const clampedCosH = Math.max(-1, Math.min(1, cosH));

  let localHourAngle = isSunrise
    ? 360 - RAD_TO_DEG * Math.acos(clampedCosH)
    : RAD_TO_DEG * Math.acos(clampedCosH);
  localHourAngle /= 15;

  // Local mean time of rising/setting
  const localMeanTime =
    localHourAngle + rightAscension - 0.06571 * t - 6.622;

  // Convert to UTC, then Moscow time (UTC+3)
  let utcHours = localMeanTime - lngHour;
  utcHours = ((utcHours % 24) + 24) % 24;

  const mskHours = (utcHours + MOSCOW_UTC_OFFSET_HOURS) % 24;
  return mskHours * 60;
}

export function getCherepovetsDaylightInfo(
  date: Date = new Date(),
): DaylightInfo {
  const { year, month, day, hour, minute } = getMoscowDateParts(date);
  const dayOfYear = getDayOfYear(year, month, day);

  const sunriseMinutes = calcSunEventMinutes(dayOfYear, true);
  const sunsetMinutes = calcSunEventMinutes(dayOfYear, false);
  const currentMinutes = hour * 60 + minute;

  const isDaylight =
    currentMinutes >= sunriseMinutes && currentMinutes < sunsetMinutes;
  const phase: 'day' | 'night' = isDaylight ? 'day' : 'night';

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  return {
    isDaylight,
    phase,
    autoTheme: isDaylight ? 'light' : 'dark',
    sunriseLabel: formatMinutesAsTime(sunriseMinutes),
    sunsetLabel: formatMinutesAsTime(sunsetMinutes),
    dateKey,
  };
}
