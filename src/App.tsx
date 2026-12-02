import { lazy, Suspense, useCallback, useState } from 'react';
import { ActionSheets } from './components/ActionSheets';
import { BottomDock } from './components/BottomDock';
import { CookieBanner } from './components/CookieBanner';
import { DesktopOrderFab } from './components/DesktopOrderFab';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { ModeControls } from './components/ModeControls';
import { BanquetLeadModal } from './features/banquet/BanquetLeadModal';
import { BanquetView } from './features/banquet/BanquetView';
import { useBanquetState } from './features/banquet/useBanquetState';
import { useHallCart } from './features/cart/useHallCart';
import { HallMenuView } from './features/menu/HallMenuView';
import { LegalModals } from './features/modals/LegalModals';
import { NutritionTableModal } from './features/modals/NutritionTableModal';
import { PwaInstallModal } from './features/modals/PwaInstallModal';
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

  const schedule = useVenueSchedule();
  const cart = useHallCart();
  const banquet = useBanquetState();
  const pwa = usePWAInstall();
  const daylightTheme = useDaylightTheme();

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
            activeSectionId={activeSectionId}
            onActiveSectionChange={setActiveSectionId}
            scrollTargetSection={scrollTargetSection}
            onScrollTargetHandled={handleScrollTargetHandled}
            onOpenBanquetMatch={handleOpenBanquetMatch}
          />
        ) : (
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
        )}
      </main>

      <Footer onOpenLegalModal={handleOpenLegalModal} />

      <CookieBanner
        visible={cookieChoice === null}
        onSelectChoice={handleSaveCookieChoice}
        onOpenLegalModal={handleOpenLegalModal}
      />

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
      />

      <BanquetLeadModal
        isOpen={banquetLeadOpen}
        banquet={banquet}
        onClose={() => setBanquetLeadOpen(false)}
      />

      <NutritionTableModal
        isOpen={activeServiceModal === 'nutrition'}
        onClose={() => setActiveServiceModal(null)}
      />

      <PwaInstallModal
        isOpen={activeServiceModal === 'pwa'}
        pwa={pwa}
        onClose={() => setActiveServiceModal(null)}
      />

      {activeServiceModal === 'game' ? (
        <Suspense fallback={null}>
          <WaveGameModal
            isOpen={true}
            onClose={() => setActiveServiceModal(null)}
          />
        </Suspense>
      ) : null}

      <LegalModals
        activeModal={activeLegalModal}
        cookieChoice={cookieChoice}
        onSaveCookieChoice={handleSaveCookieChoice}
        onClose={() => setActiveLegalModal(null)}
      />
    </div>
  );
}
