import { useEffect, useRef } from 'react';
import type { ActiveSheet, AppMode, ServiceModalType, VkAppModule } from '../types/app';
import type { EventsModalTab } from '../types/events';
import type { MenuSectionId } from '../types/menu';

const VALID_SECTION_IDS: ReadonlySet<string> = new Set<MenuSectionId>([
  'kitchen',
  'fryer',
  'hookah',
  'tea-coffee',
  'desserts',
  'bar',
  'beer',
  'snacks',
  'promos',
]);

export interface ParsedDeepLink {
  mode?: AppMode;
  sectionId?: MenuSectionId;
  sheet?: Exclude<ActiveSheet, null>;
  serviceModal?: Exclude<ServiceModalType, null>;
  eventsTab?: EventsModalTab;
}

export function parseAppDeepLink(rawHash: string): ParsedDeepLink {
  const cleanHash = rawHash.split('?')[0].replace(/^#\/?/, '').trim().toLowerCase();
  if (!cleanHash) {
    return {};
  }

  if (cleanHash === 'banquet' || cleanHash === 'banquets') {
    return { mode: 'banquet' };
  }
  if (cleanHash === 'events' || cleanHash === 'afisha') {
    return { serviceModal: 'events', eventsTab: 'events' };
  }
  if (cleanHash === 'schedule') {
    return { serviceModal: 'events', eventsTab: 'schedule' };
  }
  if (cleanHash === 'game' || cleanHash === 'games') {
    return { serviceModal: 'game' };
  }
  if (cleanHash === 'brief' || cleanHash === 'anketa' || cleanHash === 'opros') {
    return { serviceModal: 'brief' };
  }
  if (cleanHash === 'nutrition' || cleanHash === 'kbju') {
    return { serviceModal: 'nutrition' };
  }
  if (cleanHash === 'booking') {
    return { sheet: 'booking' };
  }
  if (cleanHash === 'review' || cleanHash === 'reviews') {
    return { sheet: 'review' };
  }

  if (cleanHash.startsWith('section=')) {
    const candidate = cleanHash.slice('section='.length);
    if (candidate === 'tea') {
      return { mode: 'hall', sectionId: 'tea-coffee' };
    }
    if (VALID_SECTION_IDS.has(candidate)) {
      return { mode: 'hall', sectionId: candidate as MenuSectionId };
    }
  } else if (cleanHash === 'tea') {
    return { mode: 'hall', sectionId: 'tea-coffee' };
  } else if (VALID_SECTION_IDS.has(cleanHash)) {
    return { mode: 'hall', sectionId: cleanHash as MenuSectionId };
  }

  return {};
}

interface UseOverlayHistoryOptions {
  hasOverlay: boolean;
  isVkApp: boolean;
  vkModule: VkAppModule;
  onBackCloseOverlay: () => void;
  onApplyDeepLink: (link: ParsedDeepLink) => void;
}

/**
 * Syncs modal/sheet overlays with browser history so hardware Back button closes
 * the top sheet instead of kicking guests off the site, and handles direct hash
 * deep-links (#section=beer, #events, #games, #banquet).
 */
export function useOverlayHistory({
  hasOverlay,
  isVkApp,
  vkModule,
  onBackCloseOverlay,
  onApplyDeepLink,
}: UseOverlayHistoryOptions) {
  const pushedOverlayRef = useRef(false);
  const closingFromPopstateRef = useRef(false);
  const initialDeepLinkAppliedRef = useRef(false);

  // Apply initial URL hash deep-link once on mount (web or compatible VK mode)
  useEffect(() => {
    if (initialDeepLinkAppliedRef.current || typeof window === 'undefined') {
      return;
    }
    initialDeepLinkAppliedRef.current = true;
    const parsed = parseAppDeepLink(window.location.hash);
    if (Object.keys(parsed).length === 0) {
      return;
    }
    if (
      vkModule === 'vk-menu' &&
      (parsed.mode === 'banquet' || parsed.serviceModal === 'brief')
    ) {
      return;
    }
    onApplyDeepLink(parsed);
  }, [onApplyDeepLink, vkModule]);

  // Push a lightweight history entry whenever an overlay opens
  useEffect(() => {
    if (typeof window === 'undefined' || isVkApp) {
      return;
    }

    if (hasOverlay && !pushedOverlayRef.current) {
      pushedOverlayRef.current = true;
      try {
        window.history.pushState(
          { volnaOverlay: true },
          '',
          window.location.href,
        );
      } catch {
        pushedOverlayRef.current = false;
      }
    } else if (!hasOverlay && pushedOverlayRef.current) {
      pushedOverlayRef.current = false;
      if (!closingFromPopstateRef.current) {
        try {
          if (window.history.state?.volnaOverlay) {
            window.history.back();
          }
        } catch {
          // Ignore history restrictions
        }
      }
      closingFromPopstateRef.current = false;
    }
  }, [hasOverlay, isVkApp]);

  // Listen to browser/mobile Back button & manual hash navigation
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handlePopState = () => {
      if (pushedOverlayRef.current) {
        closingFromPopstateRef.current = true;
        pushedOverlayRef.current = false;
        onBackCloseOverlay();
      }
    };

    const handleHashChange = () => {
      const parsed = parseAppDeepLink(window.location.hash);
      if (Object.keys(parsed).length > 0) {
        if (
          vkModule === 'vk-menu' &&
          (parsed.mode === 'banquet' || parsed.serviceModal === 'brief')
        ) {
          return;
        }
        onApplyDeepLink(parsed);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [onApplyDeepLink, onBackCloseOverlay, vkModule]);
}
