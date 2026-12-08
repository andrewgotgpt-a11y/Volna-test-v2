import { useCallback, useEffect, useMemo, useState } from 'react';
import vkBridge, { type VKBridgeSubscribeHandler } from '@vkontakte/vk-bridge';
import { SITE_ORIGIN_DISPLAY, VENUE_NAME } from '../config/appConfig';
import type { VkAppModule } from '../types/app';
import { copyTextToClipboard } from '../utils/clipboard';
import type { AppTheme } from '../utils/sunlight';

export interface VkUserProfile {
  firstName: string;
  lastName: string;
  fullName: string;
}

export type VkShareOutcome = 'shared' | 'copied' | 'failed';

export interface VkMiniAppApi {
  /** 'web' in standard browser, 'vk-menu' for App #1, 'vk-banquet' for App #2 */
  vkModule: VkAppModule;
  /** True inside VK Mini App (real VK WebView or ?vk= preview flag) */
  isVkApp: boolean;
  /** True only when actually running inside VK WebView / with VK launch params */
  isRealVkWebView: boolean;
  vkAppId: string | null;
  vkAppearance: AppTheme | null;
  user: VkUserProfile | null;
  shareApp: (customLink?: string) => Promise<VkShareOutcome>;
  syncStatusBar: (theme: AppTheme) => void;
}

interface DetectedVkContext {
  vkModule: VkAppModule;
  isRealVkWebView: boolean;
  vkAppId: string | null;
  initialAppearance: AppTheme | null;
}

let bridgeInitDispatched = false;

function parseVkAppearanceValue(raw: unknown): AppTheme | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = raw.toLowerCase();
  if (
    normalized === 'light' ||
    normalized === 'bright_light' ||
    normalized === 'vkcom_light' ||
    normalized === 'client_light'
  ) {
    return 'light';
  }
  if (
    normalized === 'dark' ||
    normalized === 'space_gray' ||
    normalized === 'vkcom_dark' ||
    normalized === 'client_dark'
  ) {
    return 'dark';
  }
  return null;
}

function detectVkContext(): DetectedVkContext {
  if (typeof window === 'undefined') {
    return {
      vkModule: 'web',
      isRealVkWebView: false,
      vkAppId: null,
      initialAppearance: null,
    };
  }

  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash.toLowerCase();

  const vkAppId = params.get('vk_app_id');
  const vkPlatform = params.get('vk_platform');
  const vkUserId = params.get('vk_user_id');
  const isRealVkWebView = Boolean(
    vkBridge.isWebView() || vkAppId || vkPlatform || vkUserId,
  );

  const previewParam = params.get('vk')?.toLowerCase();
  const modeParam = params.get('mode')?.toLowerCase();
  const vkViewParam = params.get('vk_view')?.toLowerCase();
  const wantsBanquet =
    hash.includes('banquet') ||
    modeParam === 'banquet' ||
    vkViewParam === 'banquet';

  let vkModule: VkAppModule = 'web';
  if (previewParam === 'banquet') {
    vkModule = 'vk-banquet';
  } else if (previewParam === 'menu' || previewParam === 'hall') {
    vkModule = 'vk-menu';
  } else if (previewParam === '1' || previewParam === 'true') {
    vkModule = wantsBanquet ? 'vk-banquet' : 'vk-menu';
  } else if (isRealVkWebView) {
    vkModule = wantsBanquet ? 'vk-banquet' : 'vk-menu';
  }

  const initialAppearance =
    parseVkAppearanceValue(params.get('vk_appearance')) ??
    parseVkAppearanceValue(params.get('vk_scheme'));

  return {
    vkModule,
    isRealVkWebView,
    vkAppId,
    initialAppearance,
  };
}

function applyVkSafeInsets(insets: {
  top?: number;
  bottom?: number;
  left?: number;
  right?: number;
}): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  if (typeof insets.top === 'number' && Number.isFinite(insets.top)) {
    root.style.setProperty('--vk-safe-top', `${Math.max(0, insets.top)}px`);
  }
  if (typeof insets.bottom === 'number' && Number.isFinite(insets.bottom)) {
    root.style.setProperty(
      '--vk-safe-bottom',
      `${Math.max(0, insets.bottom)}px`,
    );
  }
  if (typeof insets.left === 'number' && Number.isFinite(insets.left)) {
    root.style.setProperty('--vk-safe-left', `${Math.max(0, insets.left)}px`);
  }
  if (typeof insets.right === 'number' && Number.isFinite(insets.right)) {
    root.style.setProperty(
      '--vk-safe-right',
      `${Math.max(0, insets.right)}px`,
    );
  }
}

/**
 * Call as early as possible (before React renders) so VK mobile/web clients
 * immediately hide their loading splash screen instead of stalling on a blank view.
 */
export function initVkBridgeEarly(): void {
  if (bridgeInitDispatched || typeof window === 'undefined') {
    return;
  }
  const { isRealVkWebView } = detectVkContext();
  if (!isRealVkWebView) {
    return;
  }
  bridgeInitDispatched = true;
  vkBridge.send('VKWebAppInit').catch(() => {
    // Ignore outside native VK host
  });
}

export function useVkMiniApp(): VkMiniAppApi {
  const [context, setContext] = useState<DetectedVkContext>(() =>
    detectVkContext(),
  );
  const [vkAppearance, setVkAppearance] = useState<AppTheme | null>(
    () => context.initialAppearance,
  );
  const [user, setUser] = useState<VkUserProfile | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleHashChange = () => {
      setContext(detectVkContext());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, []);

  useEffect(() => {
    if (!context.isRealVkWebView) {
      return;
    }

    initVkBridgeEarly();

    const handleBridgeEvent: VKBridgeSubscribeHandler = (event) => {
      const detail = event?.detail;
      if (!detail) {
        return;
      }

      if (detail.type === 'VKWebAppUpdateConfig') {
        const data = detail.data as {
          appearance?: string;
          scheme?: string;
          insets?: {
            top?: number;
            bottom?: number;
            left?: number;
            right?: number;
          };
        };

        const resolvedAppearance =
          parseVkAppearanceValue(data?.appearance) ??
          parseVkAppearanceValue(data?.scheme);
        if (resolvedAppearance) {
          setVkAppearance(resolvedAppearance);
        }

        if (data?.insets) {
          applyVkSafeInsets(data.insets);
        }
      } else if (detail.type === 'VKWebAppUpdateInsets') {
        const data = detail.data as {
          insets?: {
            top?: number;
            bottom?: number;
            left?: number;
            right?: number;
          };
        };
        if (data?.insets) {
          applyVkSafeInsets(data.insets);
        }
      }
    };

    vkBridge.subscribe(handleBridgeEvent);

    // Fetch current VK user profile silently for banquet lead name autofill
    let cancelled = false;
    vkBridge
      .send('VKWebAppGetUserInfo')
      .then((info) => {
        if (cancelled || !info) {
          return;
        }
        const firstName = (info.first_name ?? '').trim();
        const lastName = (info.last_name ?? '').trim();
        const fullName = [firstName, lastName].filter(Boolean).join(' ');
        if (firstName || fullName) {
          setUser({ firstName, lastName, fullName });
        }
      })
      .catch(() => {
        // User info unavailable outside VK or restricted — fall back gracefully
      });

    return () => {
      cancelled = true;
      vkBridge.unsubscribe(handleBridgeEvent);
    };
  }, [context.isRealVkWebView]);

  const syncStatusBar = useCallback(
    (theme: AppTheme) => {
      if (!context.isRealVkWebView) {
        return;
      }
      const isLight = theme === 'light';
      vkBridge
        .send('VKWebAppSetViewSettings', {
          status_bar_style: isLight ? 'dark' : 'light',
          action_bar_color: isLight ? '#f5f1e8' : '#111317',
          navigation_bar_color: isLight ? '#f5f1e8' : '#111317',
        })
        .catch(() => {
          // Desktop VK web doesn't support status bar settings — ignore cleanly
        });
    },
    [context.isRealVkWebView],
  );

  const shareApp = useCallback(
    async (customLink?: string): Promise<VkShareOutcome> => {
      const defaultLink = context.vkAppId
        ? `https://vk.com/app${context.vkAppId}`
        : context.vkModule === 'vk-banquet'
          ? `${SITE_ORIGIN_DISPLAY}/#banquet`
          : `${SITE_ORIGIN_DISPLAY}/`;
      const link = customLink || defaultLink;

      if (context.isRealVkWebView) {
        try {
          await vkBridge.send('VKWebAppShare', { link });
          return 'shared';
        } catch {
          // User canceled or platform unsupported — try copying link as fallback
        }
      }

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title:
              context.vkModule === 'vk-banquet'
                ? `${VENUE_NAME} — Банкетный калькулятор`
                : `${VENUE_NAME} — Онлайн-меню`,
            url: link,
          });
          return 'shared';
        } catch {
          // Fall back to copying link
        }
      }

      const copied = await copyTextToClipboard(link);
      return copied ? 'copied' : 'failed';
    },
    [context.isRealVkWebView, context.vkAppId, context.vkModule],
  );

  return useMemo(
    () => ({
      vkModule: context.vkModule,
      isVkApp: context.vkModule !== 'web',
      isRealVkWebView: context.isRealVkWebView,
      vkAppId: context.vkAppId,
      vkAppearance,
      user,
      shareApp,
      syncStatusBar,
    }),
    [context, vkAppearance, user, shareApp, syncStatusBar],
  );
}
