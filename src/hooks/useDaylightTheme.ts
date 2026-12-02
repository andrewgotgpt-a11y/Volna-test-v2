import { useCallback, useEffect, useState } from 'react';
import {
  getCherepovetsDaylightInfo,
  type AppTheme,
  type DaylightInfo,
} from '../utils/sunlight';

const THEME_OVERRIDE_STORAGE_KEY = 'volna_lounge_theme_override_v1';

interface StoredThemeOverride {
  theme: AppTheme;
  phase: 'day' | 'night';
  dateKey: string;
}

function readStoredOverride(): StoredThemeOverride | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(THEME_OVERRIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      ((parsed as StoredThemeOverride).theme === 'light' ||
        (parsed as StoredThemeOverride).theme === 'dark') &&
      ((parsed as StoredThemeOverride).phase === 'day' ||
        (parsed as StoredThemeOverride).phase === 'night') &&
      typeof (parsed as StoredThemeOverride).dateKey === 'string'
    ) {
      return parsed as StoredThemeOverride;
    }
    return null;
  } catch {
    return null;
  }
}

function resolveTheme(
  daylight: DaylightInfo,
  override: StoredThemeOverride | null,
): AppTheme {
  // Ручной выбор пользователя действует в течение текущей фазы дня/ночи.
  // Когда естественный свет меняется (рассвет или закат), авто-режим снова подстраивается.
  if (
    override &&
    override.phase === daylight.phase &&
    override.dateKey === daylight.dateKey
  ) {
    return override.theme;
  }
  return daylight.autoTheme;
}

function applyThemeToDocument(theme: AppTheme): void {
  if (typeof document === 'undefined') {
    return;
  }
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;

  const metaTheme = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      theme === 'light' ? '#f5f1e8' : '#111317',
    );
  }
}

export interface DaylightThemeApi {
  theme: AppTheme;
  daylight: DaylightInfo;
  isManualOverride: boolean;
  toggleTheme: () => void;
}

export function useDaylightTheme(): DaylightThemeApi {
  const [daylight, setDaylight] = useState<DaylightInfo>(() =>
    getCherepovetsDaylightInfo(),
  );
  const [override, setOverride] = useState<StoredThemeOverride | null>(() =>
    readStoredOverride(),
  );

  const theme = resolveTheme(daylight, override);
  const isManualOverride =
    override !== null &&
    override.phase === daylight.phase &&
    override.dateKey === daylight.dateKey;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Re-evaluate sunrise/sunset once per minute for automatic day/night switch
  useEffect(() => {
    const timer = window.setInterval(() => {
      setDaylight(getCherepovetsDaylightInfo());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const toggleTheme = useCallback(() => {
    const currentDaylight = getCherepovetsDaylightInfo();
    setDaylight(currentDaylight);

    setOverride((prev) => {
      const currentTheme = resolveTheme(currentDaylight, prev);
      const nextTheme: AppTheme = currentTheme === 'dark' ? 'light' : 'dark';
      const nextOverride: StoredThemeOverride = {
        theme: nextTheme,
        phase: currentDaylight.phase,
        dateKey: currentDaylight.dateKey,
      };
      try {
        window.localStorage.setItem(
          THEME_OVERRIDE_STORAGE_KEY,
          JSON.stringify(nextOverride),
        );
      } catch {
        // Ignore storage errors in private browsing
      }
      return nextOverride;
    });
  }, []);

  return {
    theme,
    daylight,
    isManualOverride,
    toggleTheme,
  };
}
