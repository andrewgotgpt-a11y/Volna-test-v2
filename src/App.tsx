import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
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
import { VenueHero } from './components/VenueHero';
import { BanquetPrintSheet } from './features/banquet/BanquetPrintSheet';
import { useBanquetState } from './features/banquet/useBanquetState';
import { useHallCart } from './features/cart/useHallCart';
import { HallMenuView } from './features/menu/HallMenuView';
import { useDaylightTheme } from './hooks/useDaylightTheme';
import { usePWAInstall } from './hooks/usePWAInstall';
import { useStopList } from './hooks/useStopList';
import { useVenueSchedule } from './hooks/useVenueSchedule';
import { useVkMiniApp } from './hooks/useVkMiniApp';
import { parseVkLaunchContext } from './utils/vkLaunchParams';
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
  return parseVkLaunchContext().initialAppMode;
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
  const vk = useVkMiniApp();

  const [activeMode, setActiveMode] = useState<AppMode>(getInitialMode);
  const [activeSheet, setActiveSheet] = useState<ActiveSheet>(null);
  const [activeServiceModal, setActiveServiceModal] =
    useState<ServiceModalType>(null);
  const [nutritionInitialScope, setNutritionInitialScope] = useState<
    'hall' | 'banquet'
  >('hall');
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
  const [shareCopied, setShareCopied] = useState(false);
  const kitchenToastTimerRef = useRef<number | null>(null);
  const shareCopiedTimerRef = useRef<number | null>(null);

  const schedule = useVenueSchedule();
  const stopList = useStopList();
  const cart = useHallCart();
  const banquet = useBanquetState();
  const pwa = usePWAInstall();
  const daylightTheme = useDaylightTheme({
    externalTheme: vk.isVkApp ? vk.vkAppearance : null,
  });

  // Sync VK Mini App module changes (e.g., hash change between #menu and #banquet)
  useEffect(() => {
    if (vk.vkModule === 'vk-banquet') {
      setActiveMode('banquet');
    } else if (vk.vkModule === 'vk-menu') {
      setActiveMode('hall');
    }
  }, [vk.vkModule]);

  // Keep native VK status bar & navigation bar colors matched to active theme
  useEffect(() => {
    vk.syncStatusBar(daylightTheme.theme);
  }, [vk, daylightTheme.theme]);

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

  const handleShareApp = useCallback(async () => {
    const outcome = await vk.shareApp();
    if (outcome === 'copied') {
      if (shareCopiedTimerRef.current !== null) {
        window.clearTimeout(shareCopiedTimerRef.current);
      }
      setShareCopied(true);
      shareCopiedTimerRef.current = window.setTimeout(() => {
        shareCopiedTimerRef.current = null;
        setShareCopied(false);
      }, 2200);
    }
  }, [vk]);

  useEffect(() => {
    return () => {
      if (kitchenToastTimerRef.current !== null) {
        window.clearTimeout(kitchenToastTimerRef.current);
      }
      if (shareCopiedTimerRef.current !== null) {
        window.clearTimeout(shareCopiedTimerRef.current);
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
      // Keep VK Online Menu Mini App strictly in Hall Menu module
      if (vk.vkModule === 'vk-menu' && mode === 'banquet') {
        return;
      }
      setActiveMode(mode);
      closeAllOverlays();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeAllOverlays, vk.vkModule],
  );

  const handleSelectBanquetTab = useCallback(
    (tab: BanquetTab) => {
      setActiveMode('banquet');
      setBanquetTab(tab);
      closeAllOverlays();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeAllOverlays],
  );

  const handleOpenSheet = useCallback(
    (sheet: Exclude<ActiveSheet, null>) => {
      setActiveServiceModal(null);
      setActiveLegalModal(null);

      // Context-aware "Выбор / Смета": in Banquet mode or VK Banquet module open Banquet Lead Modal directly
      if (
        sheet === 'order' &&
        (activeMode === 'banquet' || vk.vkModule === 'vk-banquet')
      ) {
        setActiveSheet(null);
        setBanquetLeadOpen((open) => !open);
        return;
      }
      setBanquetLeadOpen(false);
      setActiveSheet((current) => (current === sheet ? null : sheet));
    },
    [activeMode, vk.vkModule],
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
      // In VK Online Menu Mini App keep user in Online Menu; elsewhere open Banquet Menu match
      if (vk.vkModule === 'vk-menu') {
        return;
      }
      setActiveMode('banquet');
      setBanquetTab('menu');
      setBanquetCategory(categoryId);
      setBanquetMenuSearch(query);
      closeAllOverlays();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [closeAllOverlays, vk.vkModule],
  );

  const handleGoToBanquet = useCallback(() => {
    setActiveMode('banquet');
    setBanquetTab('venue');
    closeAllOverlays();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [closeAllOverlays]);

  const handleOpenServiceModal = useCallback(
    (modal: Exclude<ServiceModalType, null>) => {
      if (modal === 'nutrition') {
        setNutritionInitialScope(activeMode === 'banquet' ? 'banquet' : 'hall');
      }
      setActiveSheet(null);
      setActiveLegalModal(null);
      setBanquetLeadOpen(false);
      setActiveServiceModal(modal);
    },
    [activeMode],
  );

  const handleOpenBanquetNutritionTable = useCallback(() => {
    setNutritionInitialScope('banquet');
    setActiveSheet(null);
    setActiveLegalModal(null);
    setBanquetLeadOpen(false);
    setActiveServiceModal('nutrition');
  }, []);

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

  const isBanquetContext =
    activeMode === 'banquet' || vk.vkModule === 'vk-banquet';

  const activeOrderBadgeCount = isBanquetContext
    ? banquet.totals.customItemsCount
    : cart.totalCount;

  const isOrderActive = isBanquetContext
    ? banquetLeadOpen
    : activeSheet === 'order';

  const hasAnyOpenOverlay =
    activeSheet !== null ||
    activeServiceModal !== null ||
    activeLegalModal !== null ||
    banquetLeadOpen;

  const isVkBanquetViewingHall =
    vk.vkModule === 'vk-banquet' && activeMode === 'hall';

  return (
    <>
      <div
        className={`dock-clearance flex min-h-dvh flex-col ${
          activeMode === 'banquet' ? 'print:hidden' : ''
        }`}
      >
      <Header
        schedule={schedule}
        pwa={pwa}
        daylightTheme={daylightTheme}
        vkModule={vk.vkModule}
        shareCopied={shareCopied}
        onInstallClick={handleInstallPwaClick}
        onShareClick={() => void handleShareApp()}
      />

      <ModeControls
        activeMode={activeMode}
        vkModule={vk.vkModule}
        onModeChange={handleSelectMode}
        onOpenSheet={handleOpenSheet}
      />

      {/* Contextual bar inside VK Banquet Mini App: subtle link to Hall Menu or sticky return to Banquet */}
      {vk.vkModule === 'vk-banquet' ? (
        <div className="mx-auto w-full max-w-5xl px-4 pt-3 sm:px-6">
          {isVkBanquetViewingHall ? (
            <button
              type="button"
              onClick={() => handleSelectMode('banquet')}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#c5a059]/45 bg-[#1c212b] px-4 text-xs font-semibold text-[#f3e1b9] transition-colors hover:border-[#c5a059] sm:text-sm"
            >
              <span className="inline-flex items-center gap-2 whitespace-nowrap">
                <ArrowLeft
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>Вернуться к банкетной смете</span>
              </span>
              <span className="text-[11px] font-medium text-white/60 tabular-nums">
                {banquet.totals.totalCost.toLocaleString('ru-RU')} ₽
              </span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-3 text-xs text-white/60">
              <span className="truncate">
                Калькулятор закрытия площадки и банкетного меню
              </span>
              <button
                type="button"
                onClick={() => handleSelectMode('hall')}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 font-medium whitespace-nowrap text-[#f3e1b9]/90 transition-colors hover:text-[#f3e1b9]"
              >
                <span>Меню зала</span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[#c5a059]"
                  aria-hidden="true"
                />
              </button>
            </div>
          )}
        </div>
      ) : null}

      <main className="flex-1">
        {activeMode === 'hall' ? (
          <>
            {vk.vkModule === 'web' ? (
              <VenueHero
                isDaytimeHookahTariff={schedule.isDaytimeHookahTariff}
                onJumpToMenu={() => handleJumpToSection('kitchen')}
                onGoToBanquet={handleGoToBanquet}
              />
            ) : null}
            <HallMenuView
              cart={cart}
              isKitchenOpen={schedule.isKitchenOpen}
              kitchenOpensAtLabel={schedule.kitchenOpensAtLabel}
              isDaytimeHookahTariff={schedule.isDaytimeHookahTariff}
              isItemStopped={stopList.isItemStopped}
              activeSectionId={activeSectionId}
              onActiveSectionChange={setActiveSectionId}
              scrollTargetSection={scrollTargetSection}
              onScrollTargetHandled={handleScrollTargetHandled}
              onOpenBanquetMatch={
                vk.vkModule === 'vk-menu' ? undefined : handleOpenBanquetMatch
              }
              onKitchenLockedAttempt={handleKitchenLockedAttempt}
            />
          </>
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
              onOpenNutritionTable={handleOpenBanquetNutritionTable}
              isVkBanquet={vk.vkModule === 'vk-banquet'}
              shareCopied={shareCopied}
              onShareClick={() => void handleShareApp()}
              onOpenHallMenu={() => handleSelectMode('hall')}
            />
          </Suspense>
        )}
      </main>

      <Footer onOpenLegalModal={handleOpenLegalModal} />

      <CookieBanner
        visible={!vk.isVkApp && cookieChoice === null}
        onSelectChoice={handleSaveCookieChoice}
        onOpenLegalModal={handleOpenLegalModal}
      />

      <BackToTopButton hidden={hasAnyOpenOverlay} />

      <BottomDock
        activeMode={activeMode}
        vkModule={vk.vkModule}
        banquetTab={banquetTab}
        activeSheet={banquetLeadOpen ? 'order' : activeSheet}
        orderCount={activeOrderBadgeCount}
        shareCopied={shareCopied}
        onSelectMode={handleSelectMode}
        onSelectBanquetTab={handleSelectBanquetTab}
        onOpenSheet={handleOpenSheet}
        onShareClick={() => void handleShareApp()}
      />

      <DesktopOrderFab
        orderCount={activeOrderBadgeCount}
        isActive={isOrderActive}
        label={isBanquetContext ? 'Моя смета' : 'Мой выбор'}
        onClick={() => handleOpenSheet('order')}
      />

      <ActionSheets
        activeSheet={activeSheet}
        activeMode={activeMode}
        vkModule={vk.vkModule}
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
            defaultGuestName={vk.user?.fullName || vk.user?.firstName || ''}
            vkModule={vk.vkModule}
            isVkApp={vk.isVkApp}
            shareCopied={shareCopied}
            onShareClick={() => void handleShareApp()}
            onClose={() => setBanquetLeadOpen(false)}
          />
        </Suspense>
      ) : null}

      {activeServiceModal === 'nutrition' ? (
        <Suspense fallback={null}>
          <NutritionTableModal
            isOpen={true}
            initialScope={nutritionInitialScope}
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

      {activeMode === 'banquet' ? <BanquetPrintSheet banquet={banquet} /> : null}
    </>
  );
}
