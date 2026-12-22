import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fetchStopList } from '../services/api';

const REFRESH_THROTTLE_MS = 45_000;

/**
 * Generic single-word category nouns that must NEVER match via substring
 * (otherwise `/stop Чай` or `/stop Пиво` would accidentally disable 18–25 items).
 */
const GENERIC_CATEGORY_WORDS = new Set([
  'чай',
  'кофе',
  'пиво',
  'сок',
  'сыр',
  'соус',
  'суп',
  'салат',
  'сет',
  'вино',
  'ролл',
  'снек',
  'снеки',
  'лимонад',
  'коктейль',
  'кальян',
  'десерт',
  'настойка',
  'шот',
]);

export function normalizeStopToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"'`().,:;!?/\\-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsWholePhrase(haystack: string, needle: string): boolean {
  const paddedHaystack = ` ${haystack} `;
  const paddedNeedle = ` ${needle} `;
  return paddedHaystack.includes(paddedNeedle);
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
    if (!token) {
      continue;
    }

    // Exact match always wins
    if (normItem === token) {
      return true;
    }

    // Prevent generic 1-word category names from wiping out an entire menu section
    if (GENERIC_CATEGORY_WORDS.has(token)) {
      continue;
    }

    // Whole-word/phrase match for specific items (min 4 chars or multi-word phrase)
    const isMultiWord = token.includes(' ');
    if (isMultiWord || token.length >= 4) {
      if (containsWholePhrase(normItem, token)) {
        return true;
      }
      // Allow reverse match only when the menu item itself is a specific multi-word name
      if (normItem.length >= 6 && containsWholePhrase(token, normItem)) {
        return true;
      }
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

    const handleOnline = () => {
      void loadStopList(true);
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnline);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnline);
    };
  }, [loadStopList]);

  const normalizedTokens = useMemo(
    () => items.map(normalizeStopToken).filter((t) => t.length >= 3),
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
