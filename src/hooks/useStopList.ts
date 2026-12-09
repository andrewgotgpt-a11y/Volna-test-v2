import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchStopList } from '../services/api';

const REFRESH_THROTTLE_MS = 45_000;

export function normalizeStopToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`().,:;!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesStopListName(
  itemName: string,
  normalizedStopTokens: readonly string[],
): boolean {
  if (normalizedStopTokens.length === 0) {
    return false;
  }
  const normItem = normalizeStopToken(itemName);
  if (!normItem) {
    return false;
  }

  for (const token of normalizedStopTokens) {
    if (token.length < 2) {
      continue;
    }
    if (
      normItem === token ||
      normItem.includes(token) ||
      (normItem.length >= 4 && token.includes(normItem))
    ) {
      return true;
    }
  }
  return false;
}

export interface StopListApi {
  items: readonly string[];
  isItemStopped: (name: string) => boolean;
}

export function useStopList(): StopListApi {
  const [items, setItems] = useState<string[]>([]);
  const lastFetchedRef = useRef<number>(0);

  const loadStopList = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchedRef.current < REFRESH_THROTTLE_MS) {
      return;
    }
    lastFetchedRef.current = now;

    try {
      const liveList = await fetchStopList();
      setItems(liveList);
    } catch {
      // Offline or GAS hiccup: keep previous state silently
    }
  }, []);

  useEffect(() => {
    void loadStopList(true);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadStopList(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [loadStopList]);

  const normalizedTokens = useMemo(
    () => items.map(normalizeStopToken).filter((t) => t.length >= 2),
    [items],
  );

  const isItemStopped = useCallback(
    (name: string) => matchesStopListName(name, normalizedTokens),
    [normalizedTokens],
  );

  return {
    items,
    isItemStopped,
  };
}
