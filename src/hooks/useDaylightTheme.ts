import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getCherepovetsDaylightInfo,
  type AppTheme,
  type DaylightInfo,
} from '../utils/sunlight';

const THEME_OVERRIDE_STORAGE_KEY = 'volna_lounge_theme_override_v1';

export type ThemeTransitionPhase = 'idle' | 'entering' | 'exiting';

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
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;

  const metaTheme = document.querySelector<HTMLMetaElement>(
    'meta[name="theme-color"]',
  );
  if (metaTheme) {
    metaTheme.setAttribute(
      'content',
      theme === 'light' ? '#f7f4ee' : '#111317',
    );
  }
}

export interface DaylightThemeApi {
  theme: AppTheme;
  daylight: DaylightInfo;
  isManualOverride: boolean;
  transitionPhase: ThemeTransitionPhase;
  transitionTargetTheme: AppTheme | null;
  toggleTheme: () => void;
}

export interface UseDaylightThemeOptions {
  externalTheme?: AppTheme | null;
}

export function useDaylightTheme(
  options?: UseDaylightThemeOptions,
): DaylightThemeApi {
  const externalTheme = options?.externalTheme ?? null;

  const [daylight, setDaylight] = useState<DaylightInfo>(() =>
    getCherepovetsDaylightInfo(),
  );
  const [override, setOverride] = useState<StoredThemeOverride | null>(() =>
    readStoredOverride(),
  );
  const [externalOverride, setExternalOverride] = useState<{
    base: AppTheme;
    theme: AppTheme;
  } | null>(null);
  const [transitionPhase, setTransitionPhase] =
    useState<ThemeTransitionPhase>('idle');
  const [transitionTargetTheme, setTransitionTargetTheme] =
    useState<AppTheme | null>(null);

  const isTransitioningRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const rafsRef = useRef<number[]>([]);

  const clearScheduled = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
    for (const id of rafsRef.current) {
      window.cancelAnimationFrame(id);
    }
    rafsRef.current = [];
  }, []);

  useEffect(() => clearScheduled, [clearScheduled]);

  const hasExternalOverride =
    externalTheme !== null &&
    externalOverride !== null &&
    externalOverride.base === externalTheme;

  const theme: AppTheme =
    externalTheme !== null
      ? hasExternalOverride
        ? externalOverride.theme
        : externalTheme
      : resolveTheme(daylight, override);

  const isManualOverride =
    externalTheme !== null
      ? hasExternalOverride
      : override !== null &&
        override.phase === daylight.phase &&
        override.dateKey === daylight.dateKey;

  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);

  // Re-evaluate sunrise/sunset once per minute and immediately when returning to the tab
  useEffect(() => {
    const syncDaylight = () => {
      setDaylight(getCherepovetsDaylightInfo());
    };

    const timer = window.setInterval(syncDaylight, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncDaylight();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', syncDaylight);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', syncDaylight);
      document.documentElement.classList.remove('theme-switching');
    };
  }, []);

  const commitThemeOverride = useCallback(
    (currentDaylight: DaylightInfo, nextTheme: AppTheme) => {
      if (externalTheme !== null) {
        applyThemeToDocument(nextTheme);
        setExternalOverride({ base: externalTheme, theme: nextTheme });
        return;
      }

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
      applyThemeToDocument(nextTheme);
      setDaylight(currentDaylight);
      setOverride(nextOverride);
    },
    [externalTheme],
  );

  const toggleTheme = useCallback(() => {
    if (isTransitioningRef.current) {
      return;
    }

    const currentDaylight = getCherepovetsDaylightInfo();
    const currentTheme: AppTheme =
      externalTheme !== null
        ? hasExternalOverride
          ? externalOverride.theme
          : externalTheme
        : resolveTheme(currentDaylight, override);
    const nextTheme: AppTheme = currentTheme === 'dark' ? 'light' : 'dark';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      commitThemeOverride(currentDaylight, nextTheme);
      return;
    }

    clearScheduled();
    isTransitioningRef.current = true;
    setTransitionTargetTheme(nextTheme);
    setTransitionPhase('entering');

    // Phase 1: Let dense frosted veil fade smoothly to full coverage (~175ms)
    const swapTimer = window.setTimeout(() => {
      // Freeze all child CSS transitions so the entire UI flips atomically in 1 frame
      document.documentElement.classList.add('theme-switching');
      commitThemeOverride(currentDaylight, nextTheme);

      // Phase 2: Wait two animation frames so style recalculation & paint complete behind the veil
      const raf1 = window.requestAnimationFrame(() => {
        const raf2 = window.requestAnimationFrame(() => {
          document.documentElement.classList.remove('theme-switching');

          const revealTimer = window.setTimeout(() => {
            setTransitionPhase('exiting');

            const finishTimer = window.setTimeout(() => {
              isTransitioningRef.current = false;
              setTransitionPhase('idle');
              setTransitionTargetTheme(null);
            }, 270);
            timersRef.current.push(finishTimer);
          }, 25);
          timersRef.current.push(revealTimer);
        });
        rafsRef.current.push(raf2);
      });
      rafsRef.current.push(raf1);
    }, 175);

    timersRef.current.push(swapTimer);
  }, [
    clearScheduled,
    commitThemeOverride,
    externalOverride,
    externalTheme,
    hasExternalOverride,
    override,
  ]);

  return useMemo(
    () => ({
      theme,
      daylight,
      isManualOverride,
      transitionPhase,
      transitionTargetTheme,
      toggleTheme,
    }),
    [
      theme,
      daylight,
      isManualOverride,
      transitionPhase,
      transitionTargetTheme,
      toggleTheme,
    ],
  );
}
