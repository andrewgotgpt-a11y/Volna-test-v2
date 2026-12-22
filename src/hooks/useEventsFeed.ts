import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ADDRESS,
  CITY_NAME,
  SITE_ORIGIN_PUNYCODE,
  VENUE_NAME,
} from '../config/appConfig';
import {
  DEFAULT_WEEKLY_SCHEDULE,
  getMoscowDayIndex,
} from '../data/eventsAndSchedule';
import { fetchBusyDates } from '../services/api';
import type { VenueEvent, WeeklyScheduleDay } from '../types/events';

const EVENTS_CACHE_KEY = 'volna_lounge_events_feed_v1';
const REFRESH_THROTTLE_MS = 60_000;
const JSONLD_SCRIPT_ID = 'volna-events-jsonld';

interface CachedFeed {
  events: VenueEvent[];
  weeklySchedule: WeeklyScheduleDay[];
  syncedAt: string | null;
}

function readCachedFeed(): CachedFeed {
  if (typeof window === 'undefined') {
    return { events: [], weeklySchedule: [], syncedAt: null };
  }
  try {
    const raw = window.localStorage.getItem(EVENTS_CACHE_KEY);
    if (!raw) {
      return { events: [], weeklySchedule: [], syncedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<CachedFeed>;
    return {
      events: Array.isArray(parsed.events) ? parsed.events : [],
      weeklySchedule: Array.isArray(parsed.weeklySchedule)
        ? parsed.weeklySchedule
        : [],
      syncedAt: typeof parsed.syncedAt === 'string' ? parsed.syncedAt : null,
    };
  } catch {
    return { events: [], weeklySchedule: [], syncedAt: null };
  }
}

function writeCachedFeed(feed: CachedFeed) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(EVENTS_CACHE_KEY, JSON.stringify(feed));
  } catch {
    // Ignore private mode / quota errors
  }
}

export interface EventsFeedApi {
  events: readonly VenueEvent[];
  weeklySchedule: readonly WeeklyScheduleDay[];
  todayDayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  todaySchedule: WeeklyScheduleDay;
  syncedAt: string | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

export function useEventsFeed(): EventsFeedApi {
  const initialCache = useMemo(() => readCachedFeed(), []);
  const [events, setEvents] = useState<VenueEvent[]>(initialCache.events);
  const [remoteSchedule, setRemoteSchedule] = useState<WeeklyScheduleDay[]>(
    initialCache.weeklySchedule,
  );
  const [syncedAt, setSyncedAt] = useState<string | null>(
    initialCache.syncedAt,
  );
  const [isLoading, setIsLoading] = useState(false);
  const lastFetchedRef = useRef(0);
  const remoteScheduleRef = useRef<WeeklyScheduleDay[]>(
    initialCache.weeklySchedule,
  );

  const loadFeed = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchedRef.current < REFRESH_THROTTLE_MS) {
      return;
    }
    lastFetchedRef.current = now;
    setIsLoading(true);

    try {
      const response = await fetchBusyDates(force);
      setEvents(response.events);
      const nextSchedule =
        response.weeklySchedule.length > 0
          ? response.weeklySchedule
          : remoteScheduleRef.current;
      if (response.weeklySchedule.length > 0) {
        remoteScheduleRef.current = response.weeklySchedule;
        setRemoteSchedule(response.weeklySchedule);
      }
      setSyncedAt(response.syncedAt);
      writeCachedFeed({
        events: response.events,
        weeklySchedule: nextSchedule,
        syncedAt: response.syncedAt,
      });
    } catch {
      // Keep cached / default data silently if offline
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(true);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadFeed(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadFeed]);

  // Merge Google Sheet overrides on top of defaults so all 7 days are always complete
  const weeklySchedule = useMemo<readonly WeeklyScheduleDay[]>(() => {
    if (remoteSchedule.length === 0) {
      return DEFAULT_WEEKLY_SCHEDULE;
    }
    const byDay = new Map<number, WeeklyScheduleDay>();
    for (const day of DEFAULT_WEEKLY_SCHEDULE) {
      byDay.set(day.dayIndex, day);
    }
    for (const override of remoteSchedule) {
      byDay.set(override.dayIndex, override);
    }
    return Array.from(byDay.values()).sort((a, b) => a.dayIndex - b.dayIndex);
  }, [remoteSchedule]);

  const todayDayIndex = getMoscowDayIndex();
  const todaySchedule =
    weeklySchedule.find((d) => d.dayIndex === todayDayIndex) ??
    weeklySchedule[0];

  // Dynamically maintain Schema.org Event JSON-LD for search engines (Yandex / Google)
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const existing = document.getElementById(JSONLD_SCRIPT_ID);
    const datedEvents = events.filter((e) => Boolean(e.isoDate));

    if (datedEvents.length === 0) {
      if (existing) {
        existing.remove();
      }
      return;
    }

    const schemaGraph = datedEvents.map((event) => ({
      '@context': 'https://schema.org',
      '@type': 'Event',
      name: event.title,
      startDate: `${event.isoDate}T18:00:00+03:00`,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
      eventStatus: 'https://schema.org/EventScheduled',
      description: event.summary,
      image: event.imageUrl ? [event.imageUrl] : undefined,
      url: event.vkPostUrl || SITE_ORIGIN_PUNYCODE,
      location: {
        '@type': 'Place',
        name: VENUE_NAME,
        address: {
          '@type': 'PostalAddress',
          streetAddress: ADDRESS,
          addressLocality: CITY_NAME,
          addressCountry: 'RU',
        },
      },
      organizer: {
        '@type': 'Organization',
        name: VENUE_NAME,
        url: SITE_ORIGIN_PUNYCODE,
      },
    }));

    const script =
      (existing as HTMLScriptElement | null) ??
      document.createElement('script');
    script.id = JSONLD_SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(schemaGraph);
    if (!existing) {
      document.head.appendChild(script);
    }
  }, [events]);

  const refresh = useCallback(async () => {
    await loadFeed(true);
  }, [loadFeed]);

  return {
    events,
    weeklySchedule,
    todayDayIndex,
    todaySchedule,
    syncedAt,
    isLoading,
    refresh,
  };
}
