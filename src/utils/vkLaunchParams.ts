import vkBridge from '@vkontakte/vk-bridge';
import type { AppMode, VkAppModule } from '../types/app';
import type { AppTheme } from './sunlight';

export interface VkLaunchContext {
  /** 'web' in standard browser, 'vk-menu' for App #1, 'vk-banquet' for App #2 */
  vkModule: VkAppModule;
  /** Initial content mode ('hall' or 'banquet') synced across web & VK */
  initialAppMode: AppMode;
  /** True only when actually running inside VK host (mobile WebView or VK iframe/launch params) */
  isRealVkWebView: boolean;
  /** True when VKWebAppInit should be dispatched early (VK host or embedded iframe) */
  shouldSendBridgeInit: boolean;
  vkAppId: string | null;
  initialAppearance: AppTheme | null;
}

const VK_REFERRER_DOMAINS = [
  'vk.com',
  'vk.ru',
  'vk-apps.com',
  'vkapps.ru',
  'vkuser.net',
];

export function parseVkAppearanceValue(raw: unknown): AppTheme | null {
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

/**
 * Safely normalizes query parameters even when VK appends its launch params
 * with a second "?" (e.g. "?mode=banquet?vk_app_id=...") or places them after
 * a hash fragment (e.g. "#banquet?vk_app_id=...").
 */
export function parseNormalizedQueryParams(
  search: string,
  hash: string,
): URLSearchParams {
  const normalizedSearch = search.replace(/^\?+/, '').replace(/\?/g, '&');
  const params = new URLSearchParams(normalizedSearch);

  const hashQueryIndex = hash.indexOf('?');
  if (hashQueryIndex !== -1) {
    const hashQuery = hash
      .slice(hashQueryIndex + 1)
      .replace(/^\?+/, '')
      .replace(/\?/g, '&');
    const hashParams = new URLSearchParams(hashQuery);
    hashParams.forEach((value, key) => {
      if (!params.has(key)) {
        params.set(key, value);
      }
    });
  }

  return params;
}

function isVkReferrerHost(referrer: string): boolean {
  if (!referrer) {
    return false;
  }
  try {
    const hostname = new URL(referrer).hostname.toLowerCase();
    return VK_REFERRER_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    );
  } catch {
    return false;
  }
}

export function parseVkLaunchContext(): VkLaunchContext {
  if (typeof window === 'undefined') {
    return {
      vkModule: 'web',
      initialAppMode: 'hall',
      isRealVkWebView: false,
      shouldSendBridgeInit: false,
      vkAppId: null,
      initialAppearance: null,
    };
  }

  const rawSearch = window.location.search ?? '';
  const rawHash = window.location.hash ?? '';
  const params = parseNormalizedQueryParams(rawSearch, rawHash);

  const vkAppId = params.get('vk_app_id');
  const vkPlatform = params.get('vk_platform');
  const vkUserId = params.get('vk_user_id');
  const vkLanguage = params.get('vk_language');

  let hasAnyVkPrefixedParam = false;
  params.forEach((_value, key) => {
    if (key.startsWith('vk_')) {
      hasAnyVkPrefixedParam = true;
    }
  });

  const isVkWebView = vkBridge.isWebView();
  const isIframe = vkBridge.isIframe();
  const isEmbedded = vkBridge.isEmbedded();
  const isVkReferrer =
    typeof document !== 'undefined' && isVkReferrerHost(document.referrer);

  const hasVkLaunchParams = Boolean(
    vkAppId || vkPlatform || vkUserId || vkLanguage || hasAnyVkPrefixedParam,
  );

  // Real VK host: mobile VK WebView, any VK launch parameter, or iframe hosted by vk.com / vk.ru
  const isRealVkWebView = Boolean(
    isVkWebView || hasVkLaunchParams || (isIframe && isVkReferrer),
  );

  // Dispatch VKWebAppInit whenever running in any VK host or embedded iframe
  // (harmless in non-VK iframes like preview, guaranteed to reach VK desktop web)
  const shouldSendBridgeInit = Boolean(isRealVkWebView || isEmbedded);

  const previewParam = params.get('vk')?.toLowerCase();
  const modeParam = params.get('mode')?.toLowerCase();
  const vkViewParam = params.get('vk_view')?.toLowerCase();
  const hashPath = rawHash.split('?')[0].toLowerCase();

  const wantsBanquet =
    modeParam === 'banquet' ||
    vkViewParam === 'banquet' ||
    previewParam === 'banquet' ||
    hashPath.includes('banquet');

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
    initialAppMode: wantsBanquet ? 'banquet' : 'hall',
    isRealVkWebView,
    shouldSendBridgeInit,
    vkAppId,
    initialAppearance,
  };
}
