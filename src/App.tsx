import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ActionSheets } from './components/ActionSheets';
import { BackToTopButton } from './components/BackToTopButton';
import { BottomDock } from './components/BottomDock';
import { CookieBanner } from './components/CookieBanner';
import { DesktopOrderFab } from './components/DesktopOrderFab';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { KitchenClosedToast } from './components/KitchenClosedToast';
import { ModeControls } from './components/ModeControls';
import { ThemeTransitionOverlay } from './components/ThemeTransitionOverlay';
import { useBanquetState } from './features/banquet/useBanquetState';
import { useHallCart } from './features/cart/useHallCart';
import { HallMenuView } from './features/menu/HallMenuView';
import { useDaylightTheme } from './hooks/useDaylightTheme';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useVenueSchedule } from './hooks/useVenueSchedule';
import type {
  ActiveSheet,
  AppMode,
  CookieConsentChoice,
  LegalModalType,
  ServiceModalType,
} from './types/app';
import type { BanquetCategoryId, BanquetTab } from './types/banquet';
import type { MenuSectionId } from './types/menu';

const BanquetView = lazy(() =>
  import('./features/banquet/BanquetView').then((m) => ({
    default: m.BanquetView,
  })),
);
const BanquetLeadModal = lazy(() =>
  import('./features/banquet/BanquetLeadModal').then((m) => ({
    default: m.BanquetLeadModal,
  })),
);
const NutritionTableModal = lazy(() =>
  import('./features/modals/NutritionTableModal').then((m) => ({
    default: m.NutritionTableModal,
  })),
);
const PwaInstallModal = lazy(() =>
  import('./features/modals/PwaInstallModal').then((m) => ({
    default: m.PwaInstallModal,
  })),
);
const LegalModals = lazy(() =>
  import('./features/modals/LegalModals').then((m) => ({
    default: m.LegalModals,
  })),
);
const WaveGameModal = lazy(() => import('./features/game/WaveGameModal'));

const COOKIE_CONSENT_STORAGE_KEY = 'volna_lounge_cookie_consent_v1';

function getInitialMode(): AppMode {
  if (typeof window === 'undefined') {
    return 'hall';
  }
  const params = new URLSearchParams(window.location.search);
  return params.get('mode') === 'banquet' ? 'banquet' : 'hall';
}

function readCookieChoice(): CookieConsentChoice | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_STORAGE_KEY);
    if (raw === 'essential' || raw === 'all') {
      return raw;
    }
    return null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeMode, setActiveMode] = useState<AppMode>(getInitialMode);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [activeServiceModal, setActiveServiceModal] =
    useState<ServiceModalType>(null);
  const [activeLegalModal, setActiveLegalModal] =
    useState<LegalModalType>(null);
  const [cookieChoice, setCookieChoice] =
    useState<CookieConsentChoice | null>(readCookieChoice);

  const [activeSectionId, setActiveSectionId] =
    useState<MenuSectionId>('kitchen');
  const [scrollTargetSection, setScrollTargetSection] =
    useState<MenuSectionId | null>(null);

  // Banquet UI navigation state
  const [banquetTab, setBanquetTab] = useState<BanquetTab>('venue');
  const [banquetMenuSearch, setBanquetMenuSearch] = useState('');
  const [banquetCategory, setBanquetCategory] =
    useState<BanquetCategoryId>('salads');
  const [banquetLeadOpen, setBanquetLeadOpen] = useState(false);
  const [kitchenToastVisible, setKitchenToastVisible] = useState(false);
  const kitchenToastTimerRef = useRef<number | null>(null);

  const schedule = useVenueSchedule();
  const cart = useHallCart();
  const banquet = useBanquetState();
  const pwa = usePWAInstall();
  const daylightTheme = useDaylightTheme();

  const dismissKitchenToast = useCallback(() => {
    if (kitchenToastTimerRef.current !== null) {
      window.clearTimeout(kitchenToastTimerRef.current);
      kitchenToastTimerRef.current = null;
    }
    setKitchenToastVisible(false);
  }, []);

  const handleKitchenLockedAttempt = useCallback(() => {
    if (kitchenToastTimerRef.current !== null) {
      window.clearTimeout(kitchenToastTimerRef.current);
    }
    setKitchenToastVisible(true);
    kitchenToastTimerRef.current = window.setTimeout(() => {
      kitchenToastTimerRef.current = null;
      setKitchenToastVisible(false);
    }, 3600);
  }, []);

  useEffect(() => {
    return () => {
      if (kitchenToastTimerRef.current !== null) {
        window.clearTimeout(kitchenToastTimerRef.current);
      }
    };
  }, []);

  const closeAllOverlays = useCallback(() => {
    setActiveSheet(null);
    setActiveServiceModal(null);
    setActiveLegalModal(null);
    setBanquetLeadOpen(false);
  }, []);

  const handleSelectMode = useCallback(
    (mode: AppMode) => {
      setActiveMode(mode);
      closeAllOverlays();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeAllOverlays],
  );

  const handleOpenSheet = useCallback(
    (sheet: Exclude<ActiveSheet, null>) => {
      setActiveServiceModal(null);
      setActiveLegalModal(null);

      // Context-aware "Выбор": in Banquet mode open Banquet Lead Modal directly
      if (sheet === 'order' && activeMode === 'banquet') {
        setActiveSheet(null);
        setBanquetLeadOpen((open) => !open);
        return;
      }
      setBanquetLeadOpen(false);
      setActiveSheet((current) => (current === sheet ? null : sheet));
    },
    [activeMode],
  );

  const handleCloseSheet = useCallback(() => {
    setActiveSheet(null);
  }, []);

  const handleJumpToSection = useCallback(
    (sectionId: MenuSectionId) => {
      closeAllOverlays();
      setActiveMode('hall');
      setActiveSectionId(sectionId);
      setScrollTargetSection(sectionId);
    },
    [closeAllOverlays],
  );

  const handleScrollTargetHandled = useCallback(() => {
    setScrollTargetSection(null);
  }, []);

  const handleOpenBanquetMatch = useCallback(
    (categoryId: BanquetCategoryId, query: string) => {
      setActiveMode('banquet');
      setBanquetTab('menu');
      setBanquetCategory(categoryId);
      setBanquetMenuSearch(query);
      closeAllOverlays();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeAllOverlays],
  );

  const handleGoToBanquet = useCallback(() => {
    setActiveMode('banquet');
    setBanquetTab('venue');
    closeAllOverlays();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [closeAllOverlays]);

  const handleOpenServiceModal = useCallback(
    (modal: Exclude<ServiceModalType, null>) => {
      setActiveSheet(null);
      setActiveLegalModal(null);
      setBanquetLeadOpen(false);
      setActiveServiceModal(modal);
    },
    [],
  );

  const handleOpenLegalModal = useCallback(
    (modal: Exclude<LegalModalType, null>) => {
      setActiveLegalModal(modal);
    },
    [],
  );

  const handleInstallPwaClick = useCallback(async () => {
    setActiveSheet(null);
    if (pwa.canNativePrompt) {
      const outcome = await pwa.triggerNativeInstall();
      if (outcome === 'unavailable') {
        setActiveServiceModal('pwa');
      }
      return;
    }
    setActiveServiceModal('pwa');
  }, [pwa]);

  const handleSaveCookieChoice = useCallback((choice: CookieConsentChoice) => {
    setCookieChoice(choice);
    try {
      window.localStorage.setItem(COOKIE_CONSENT_STORAGE_KEY, choice);
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const activeOrderBadgeCount =
    activeMode === 'banquet'
      ? banquet.totals.customItemsCount
      : cart.totalCount;

  const isOrderActive =
    activeMode === 'banquet' ? banquetLeadOpen : activeSheet === 'order';

  const hasAnyOpenOverlay =
    activeSheet !== null ||
    activeServiceModal !== null ||
    activeLegalModal !== null ||
    banquetLeadOpen;

  return (
    <div className="dock-clearance flex min-h-dvh flex-col">
      <Header
        schedule={schedule}
        pwa={pwa}
        daylightTheme={daylightTheme}
        onInstallClick={handleInstallPwaClick}
      />

      <ModeControls
        activeMode={activeMode}
        onModeChange={handleSelectMode}
        onOpenSheet={handleOpenSheet}
      />

      <main className="flex-1">
        {activeMode === 'hall' ? (
          <HallMenuView
            cart={cart}
            isKitchenOpen={schedule.isKitchenOpen}
            kitchenOpensAtLabel={schedule.kitchenOpensAtLabel}
            activeSectionId={activeSectionId}
            onActiveSectionChange={setActiveSectionId}
            scrollTargetSection={scrollTargetSection}
            onScrollTargetHandled={handleScrollTargetHandled}
            onOpenBanquetMatch={handleOpenBanquetMatch}
            onKitchenLockedAttempt={handleKitchenLockedAttempt}
          />
        ) : (
          <Suspense
            fallback={
              <div className="mx-auto max-w-5xl px-4 py-10 text-center text-sm text-white/55 sm:px-6">
                Загружаем банкетный калькулятор…
              </div>
            }
          >
            <BanquetView
              banquet={banquet}
              activeTab={banquetTab}
              onTabChange={setBanquetTab}
              menuSearchQuery={banquetMenuSearch}
              onMenuSearchChange={setBanquetMenuSearch}
              activeMenuCategory={banquetCategory}
              onMenuCategoryChange={setBanquetCategory}
              onOpenLeadModal={() => {
                setActiveSheet(null);
                setActiveServiceModal(null);
                setBanquetLeadOpen(true);
              }}
            />
          </Suspense>
        )}
      </main>

      <Footer onOpenLegalModal={handleOpenLegalModal} />

      <CookieBanner
        visible={cookieChoice === null}
        onSelectChoice={handleSaveCookieChoice}
        onOpenLegalModal={handleOpenLegalModal}
      />

      <BackToTopButton hidden={hasAnyOpenOverlay} />

      <BottomDock
        activeMode={activeMode}
        activeSheet={banquetLeadOpen ? 'order' : activeSheet}
        orderCount={activeOrderBadgeCount}
        onSelectMode={handleSelectMode}
        onOpenSheet={handleOpenSheet}
      />

      <DesktopOrderFab
        orderCount={activeOrderBadgeCount}
        isActive={isOrderActive}
        onClick={() => handleOpenSheet('order')}
      />

      <ActionSheets
        activeSheet={activeSheet}
        activeMode={activeMode}
        activeSectionId={activeSectionId}
        schedule={schedule}
        cart={cart}
        pwa={pwa}
        disableEscape={activeLegalModal !== null}
        onClose={handleCloseSheet}
        onJumpToSection={handleJumpToSection}
        onGoToBanquet={handleGoToBanquet}
        onOpenServiceModal={handleOpenServiceModal}
        onOpenLegalModal={handleOpenLegalModal}
        onInstallPwaClick={handleInstallPwaClick}
        onKitchenLockedAttempt={handleKitchenLockedAttempt}
      />

      {banquetLeadOpen ? (
        <Suspense fallback={null}>
          <BanquetLeadModal
            isOpen={true}
            banquet={banquet}
            onClose={() => setBanquetLeadOpen(false)}
          />
        </Suspense>
      ) : null}

      {activeServiceModal === 'nutrition' ? (
        <Suspense fallback={null}>
          <NutritionTableModal
            isOpen={true}
            onClose={() => setActiveServiceModal(null)}
          />
        </Suspense>
      ) : null}

      {activeServiceModal === 'pwa' ? (
        <Suspense fallback={null}>
          <PwaInstallModal
            isOpen={true}
            pwa={pwa}
            onClose={() => setActiveServiceModal(null)}
          />
        </Suspense>
      ) : null}

      {activeServiceModal === 'game' ? (
        <Suspense fallback={null}>
          <WaveGameModal
            isOpen={true}
            onClose={() => setActiveServiceModal(null)}
          />
        </Suspense>
      ) : null}

      {activeLegalModal !== null ? (
        <Suspense fallback={null}>
          <LegalModals
            activeModal={activeLegalModal}
            cookieChoice={cookieChoice}
            onSaveCookieChoice={handleSaveCookieChoice}
            onClose={() => setActiveLegalModal(null)}
          />
        </Suspense>
      ) : null}

      <KitchenClosedToast
        visible={kitchenToastVisible}
        kitchenOpensAtLabel={schedule.kitchenOpensAtLabel}
        onJumpToFryer={() => {
          dismissKitchenToast();
          handleJumpToSection('fryer');
        }}
        onDismiss={dismissKitchenToast}
      />

      <ThemeTransitionOverlay
        phase={daylightTheme.transitionPhase}
        targetTheme={daylightTheme.transitionTargetTheme}
      />
    </div>
  );
}
