import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt: () => Promise<void>;
}

const PWA_DISMISS_STORAGE_KEY = 'volna_lounge_pwa_banner_dismissed_v1';

function detectStandalone(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const matchStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  const iosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return matchStandalone || iosStandalone;
}

function detectIos(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const ua = window.navigator.userAgent;
  const isIosDevice = /iPhone|iPad|iPod/i.test(ua);
  const isIpadOs =
    window.navigator.platform === 'MacIntel' &&
    window.navigator.maxTouchPoints > 1;
  return isIosDevice || isIpadOs;
}

function readDismissedFlag(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  try {
    return window.localStorage.getItem(PWA_DISMISS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export interface PwaInstallState {
  isStandalone: boolean;
  isIos: boolean;
  canNativePrompt: boolean;
  showHeaderStrip: boolean;
  dismissHeaderStrip: () => void;
  triggerNativeInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

export function usePWAInstall(): PwaInstallState {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(detectStandalone);
  const [isDismissed, setIsDismissed] = useState<boolean>(readDismissedFlag);
  const [isIos] = useState<boolean>(detectIos);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayModeChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        setIsStandalone(true);
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    mediaQuery?.addEventListener?.('change', handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        'beforeinstallprompt',
        handleBeforeInstallPrompt,
      );
      window.removeEventListener('appinstalled', handleAppInstalled);
      mediaQuery?.removeEventListener?.('change', handleDisplayModeChange);
    };
  }, []);

  const dismissHeaderStrip = useCallback(() => {
    setIsDismissed(true);
    try {
      window.localStorage.setItem(PWA_DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage errors in private browsing
    }
  }, []);

  const triggerNativeInstall = useCallback(async () => {
    if (!deferredPrompt) {
      return 'unavailable' as const;
    }

    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choice.outcome === 'accepted') {
        setIsStandalone(true);
        return 'accepted' as const;
      }
      return 'dismissed' as const;
    } catch {
      return 'unavailable' as const;
    }
  }, [deferredPrompt]);

  const showHeaderStrip = !isStandalone && !isDismissed;

  return {
    isStandalone,
    isIos,
    canNativePrompt: deferredPrompt !== null,
    showHeaderStrip,
    dismissHeaderStrip,
    triggerNativeInstall,
  };
}
