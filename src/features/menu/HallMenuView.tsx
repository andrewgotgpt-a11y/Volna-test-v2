import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ArrowRight, Gift, Info, SearchX, Wifi } from 'lucide-react';
import { BANQUET_ITEMS } from '../../data/banquetMenu';
import { BAR_ITEMS, BEER_ITEMS } from '../../data/bar';
import {
  DESSERT_ITEMS,
  FRYER_ITEMS,
  SAUCE_ITEMS,
} from '../../data/fryerAndDesserts';
import { HOOKAH_ITEMS, HOOKAH_WEEKEND_NOTE } from '../../data/hookah';
import { KITCHEN_ITEMS } from '../../data/kitchen';
import { MENU_SECTIONS } from '../../data/menuCatalog';
import {
  CORKAGE_ITEMS,
  PROMO_ITEMS,
  SNACK_ITEMS,
} from '../../data/snacksAndPromos';
import { TEA_AND_COFFEE_ITEMS } from '../../data/teaAndCoffee';
import type { BanquetCategoryId } from '../../types/banquet';
import type {
  MenuFilterId,
  MenuItem,
  MenuSectionId,
  MenuSectionMeta,
} from '../../types/menu';
import type { HallCartApi } from '../cart/useHallCart';
import { DishDetailModal } from './DishDetailModal';
import { HookahShowcase } from './HookahShowcase';
import { MenuCard } from './MenuCard';
import { SauceChipsBlock } from './SauceChipsBlock';
import { StickyMenuBar } from './StickyMenuBar';
import { VariantPickerModal } from './VariantPickerModal';

interface HallMenuViewProps {
  cart: HallCartApi;
  isKitchenOpen: boolean;
  isDaytimeHookahTariff: boolean;
  kitchenOpensAtLabel: string;
  isItemStopped: (name: string) => boolean;
  activeSectionId: MenuSectionId;
  onActiveSectionChange: (sectionId: MenuSectionId) => void;
  scrollTargetSection: MenuSectionId | null;
  onScrollTargetHandled: () => void;
  onOpenBanquetMatch?: (categoryId: BanquetCategoryId, query: string) => void;
  onKitchenLockedAttempt: () => void;
}

function matchesFilterAndSearch(
  item: MenuItem,
  query: string,
  filter: MenuFilterId,
): boolean {
  if (filter === 'hits' && !item.isHit) {
    return false;
  }
  if (filter === 'new' && !item.isNew) {
    return false;
  }
  if (filter === 'under400') {
    const minPrice = item.variants?.length
      ? Math.min(...item.variants.map((v) => v.price))
      : item.price;
    if (minPrice > 400) {
      return false;
    }
  }

  if (!query) {
    return true;
  }

  const haystack = [
    item.name,
    item.description ?? '',
    item.tag ?? '',
    item.subCategoryLabel ?? '',
    item.weight ?? '',
  ]
    .join(' ')
    .toLowerCase();

  return haystack.includes(query);
}

function getStickyBarOffset(): number {
  const stickyBar = document.querySelector<HTMLElement>(
    '[data-sticky-menu-bar="true"]',
  );
  return stickyBar ? Math.ceil(stickyBar.getBoundingClientRect().height) + 10 : 126;
}

function scrollElementIntoView(
  elementId: string,
  behavior: ScrollBehavior = 'smooth',
) {
  const target = document.getElementById(elementId);
  if (!target) {
    return;
  }
  const stickyOffset = getStickyBarOffset();
  const targetTop =
    target.getBoundingClientRect().top + window.scrollY - stickyOffset;
  window.scrollTo({
    top: Math.max(0, Math.round(targetTop)),
    behavior,
  });
}

export function HallMenuView({
  cart,
  isKitchenOpen,
  isDaytimeHookahTariff,
  kitchenOpensAtLabel,
  isItemStopped,
  activeSectionId,
  onActiveSectionChange,
  scrollTargetSection,
  onScrollTargetHandled,
  onOpenBanquetMatch,
  onKitchenLockedAttempt,
}: HallMenuViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<MenuFilterId>('all');
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const [variantItem, setVariantItem] = useState<MenuItem | null>(null);
  const programmaticScrollUntilRef = useRef<number>(0);
  const lastReportedSectionRef = useRef<MenuSectionId>(activeSectionId);

  useEffect(() => {
    lastReportedSectionRef.current = activeSectionId;
  }, [activeSectionId]);

  const deferredSearchQuery = useDeferredValue(searchQuery);
  const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0 || activeFilter !== 'all';

  const filteredData = useMemo(() => {
    const filterList = (list: readonly MenuItem[]) =>
      list.filter((item) =>
        matchesFilterAndSearch(item, normalizedQuery, activeFilter),
      );

    const kitchen = filterList(KITCHEN_ITEMS);
    const fryer = filterList(FRYER_ITEMS);
    const sauces = filterList(SAUCE_ITEMS);
    const desserts = filterList(DESSERT_ITEMS);
    const hookah = filterList(HOOKAH_ITEMS);
    const bar = filterList(BAR_ITEMS);
    const beer = filterList(BEER_ITEMS);
    const teaCoffee = filterList(TEA_AND_COFFEE_ITEMS);
    const snacks = filterList(SNACK_ITEMS);
    const corkage = filterList(CORKAGE_ITEMS);

    const promos =
      activeFilter !== 'all'
        ? []
        : normalizedQuery
          ? PROMO_ITEMS.filter((promo) =>
              `${promo.badge} ${promo.title} ${promo.description}`
                .toLowerCase()
                .includes(normalizedQuery),
            )
          : [...PROMO_ITEMS];

    const banquetMatches = normalizedQuery
      ? BANQUET_ITEMS.filter((item) => {
          if (activeFilter === 'under400' && item.price > 400) {
            return false;
          }
          if (activeFilter === 'hits' || activeFilter === 'new') {
            return false;
          }
          return `${item.name} ${item.description ?? ''} ${item.subGroup ?? ''} ${item.tag ?? ''}`
            .toLowerCase()
            .includes(normalizedQuery);
        })
      : [];

    return {
      kitchen,
      fryer,
      sauces,
      desserts,
      hookah,
      bar,
      beer,
      teaCoffee,
      snacks,
      corkage,
      promos,
      banquetMatches,
    };
  }, [normalizedQuery, activeFilter]);

  const totalMatches =
    filteredData.kitchen.length +
    filteredData.fryer.length +
    filteredData.sauces.length +
    filteredData.desserts.length +
    filteredData.hookah.length +
    filteredData.bar.length +
    filteredData.beer.length +
    filteredData.teaCoffee.length +
    filteredData.snacks.length +
    filteredData.corkage.length +
    filteredData.promos.length +
    (onOpenBanquetMatch ? filteredData.banquetMatches.length : 0);

  const handleSelectSection = useCallback(
    (sectionId: MenuSectionId) => {
      programmaticScrollUntilRef.current = Date.now() + 950;
      lastReportedSectionRef.current = sectionId;
      onActiveSectionChange(sectionId);

      const jump = () => {
        scrollElementIntoView(`section-${sectionId}`, 'smooth');
      };

      if (isFiltering) {
        setSearchQuery('');
        setActiveFilter('all');
        window.requestAnimationFrame(() => {
          window.setTimeout(jump, 40);
        });
      } else {
        window.requestAnimationFrame(jump);
      }
    },
    [isFiltering, onActiveSectionChange],
  );

  // Handle external navigation requests from BottomDock -> Sections sheet or Toast
  useEffect(() => {
    if (!scrollTargetSection) {
      return;
    }
    setDetailItem(null);
    setVariantItem(null);
    handleSelectSection(scrollTargetSection);
    onScrollTargetHandled();
  }, [scrollTargetSection, handleSelectSection, onScrollTargetHandled]);

  // Exact ScrollSpy based on live viewport position relative to StickyMenuBar bottom
  useEffect(() => {
    const sectionIds = MENU_SECTIONS.map((s) => s.id);
    let rafId: number | null = null;

    const evaluateActiveSection = () => {
      rafId = null;
      if (Date.now() < programmaticScrollUntilRef.current) {
        return;
      }

      const stickyBar = document.querySelector<HTMLElement>(
        '[data-sticky-menu-bar="true"]',
      );
      const activationLine = stickyBar
        ? stickyBar.getBoundingClientRect().bottom + 24
        : 144;

      const mounted: { id: MenuSectionId; top: number }[] = [];
      for (const id of sectionIds) {
        const el = document.getElementById(`section-${id}`);
        if (el) {
          mounted.push({ id, top: el.getBoundingClientRect().top });
        }
      }

      if (mounted.length === 0) {
        return;
      }

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;

      let resolved: MenuSectionId = mounted[0].id;
      if (nearBottom) {
        resolved = mounted[mounted.length - 1].id;
      } else {
        for (const entry of mounted) {
          if (entry.top <= activationLine) {
            resolved = entry.id;
          } else {
            break;
          }
        }
      }

      if (resolved !== lastReportedSectionRef.current) {
        lastReportedSectionRef.current = resolved;
        onActiveSectionChange(resolved);
      }
    };

    const scheduleEvaluation = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(evaluateActiveSection);
      }
    };

    window.addEventListener('scroll', scheduleEvaluation, { passive: true });
    window.addEventListener('resize', scheduleEvaluation, { passive: true });

    // Sync once after filter/layout changes settle
    scheduleEvaluation();

    return () => {
      window.removeEventListener('scroll', scheduleEvaluation);
      window.removeEventListener('resize', scheduleEvaluation);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [onActiveSectionChange, isFiltering]);

  const handleOpenVariants = useCallback((item: MenuItem) => {
    setDetailItem(null);
    setVariantItem(item);
  }, []);

  const renderSectionHeader = (meta: MenuSectionMeta) => (
    <div className="mb-3.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl font-bold tracking-[0.02em] text-[#f3e1b9] sm:text-3xl">
          <span className="mr-2 text-xl sm:text-2xl" aria-hidden="true">
            {meta.icon}
          </span>
          {meta.title}
        </h2>
      </div>
      <p className="mt-1 text-xs text-white/55 sm:text-sm">{meta.subtitle}</p>
      {meta.notice ? (
        <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-[#c5a059]/30 bg-[#171b22] px-3.5 py-2 text-xs text-[#f3e1b9]/90">
          {meta.id === 'tea-coffee' ? (
            <Wifi className="h-4 w-4 shrink-0 text-[#c5a059]" aria-hidden="true" />
          ) : null}
          <span>{meta.notice}</span>
        </div>
      ) : null}
    </div>
  );

  const renderGroupedSection = (
    meta: MenuSectionMeta,
    items: readonly MenuItem[],
  ) => {
    if (items.length === 0) {
      return null;
    }

    const subCategories = meta.subCategories ?? [];
    const activeGroups = subCategories
      .map((sub) => ({
        ...sub,
        items: items.filter((item) => item.subCategoryId === sub.id),
      }))
      .filter((group) => group.items.length > 0);

    const isSectionLocked = meta.id === 'kitchen' && !isKitchenOpen;

    return (
      <section
        id={`section-${meta.id}`}
        data-section-id={meta.id}
        className={`scroll-mt-[126px] pt-6 first:pt-4 ${meta.id !== 'kitchen' ? 'menu-section-opt' : ''}`}
      >
        {renderSectionHeader(meta)}

        {/* Quick subcategory anchor chips inside long sections */}
        {activeGroups.length > 1 ? (
          <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6">
            {activeGroups.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => scrollElementIntoView(`subcat-${group.id}`)}
                className="min-h-[36px] shrink-0 rounded-xl border border-white/[0.08] bg-[#171b22] px-3 text-xs font-medium whitespace-nowrap text-white/75 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
              >
                {group.label}
              </button>
            ))}
          </div>
        ) : null}

        <div className="space-y-6">
          {activeGroups.map((group) => (
            <div
              key={group.id}
              id={`subcat-${group.id}`}
              className="scroll-mt-[132px]"
            >
              <div className="mb-2.5 flex items-center gap-3">
                <h3 className="text-xs font-semibold tracking-[0.06em] text-[#c5a059] uppercase">
                  {group.items[0]?.subCategoryLabel ?? group.label}
                </h3>
                <div className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {group.items.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    qty={cart.getItemQuantity(item.id)}
                    isOrderLocked={isSectionLocked}
                    isOutOfStock={isItemStopped(item.name)}
                    onLockedOrderAttempt={onKitchenLockedAttempt}
                    onAddMenuItem={cart.addMenuItem}
                    onDecrementKey={cart.decrementKey}
                    onOpenDetail={setDetailItem}
                    onOpenVariants={handleOpenVariants}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  const sectionMetaById = useMemo(() => {
    const map = {} as Record<MenuSectionId, MenuSectionMeta>;
    for (const meta of MENU_SECTIONS) {
      map[meta.id] = meta;
    }
    return map;
  }, []);

  const detailSiblingItems = useMemo<readonly MenuItem[]>(() => {
    if (!detailItem) {
      return [];
    }

    const orderBySectionSubCategories = (
      sectionId: MenuSectionId,
      items: readonly MenuItem[],
    ): MenuItem[] => {
      const subCategories = sectionMetaById[sectionId]?.subCategories;
      if (!subCategories || subCategories.length === 0) {
        return [...items];
      }
      const ordered: MenuItem[] = [];
      for (const sub of subCategories) {
        for (const candidate of items) {
          if (candidate.subCategoryId === sub.id) {
            ordered.push(candidate);
          }
        }
      }
      return ordered.length > 0 ? ordered : [...items];
    };

    const getOrderedSectionItems = (sectionId: MenuSectionId): MenuItem[] => {
      switch (sectionId) {
        case 'kitchen':
          return orderBySectionSubCategories('kitchen', filteredData.kitchen);
        case 'fryer':
          return [...filteredData.fryer];
        case 'hookah':
          return [...filteredData.hookah];
        case 'tea-coffee':
          return orderBySectionSubCategories(
            'tea-coffee',
            filteredData.teaCoffee,
          );
        case 'desserts':
          return [...filteredData.desserts];
        case 'bar':
          return orderBySectionSubCategories('bar', filteredData.bar);
        case 'beer':
          return orderBySectionSubCategories('beer', filteredData.beer);
        case 'snacks':
          return [...filteredData.snacks, ...filteredData.corkage];
        case 'promos':
          return [];
      }
    };

    if (isFiltering) {
      return MENU_SECTIONS.flatMap((section) =>
        getOrderedSectionItems(section.id),
      );
    }

    return getOrderedSectionItems(detailItem.sectionId);
  }, [detailItem, filteredData, isFiltering, sectionMetaById]);

  return (
    <div>
      <StickyMenuBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        activeFilter={activeFilter}
        onFilterChange={setActiveFilter}
        activeSectionId={activeSectionId}
        onSelectSection={handleSelectSection}
      />

      <div className="mx-auto max-w-5xl px-4 pb-6 sm:px-6">
        {totalMatches === 0 ? (
          <div className="mt-8 rounded-2xl border border-white/[0.08] bg-[#171b22] px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[#c5a059]/30 bg-[#1c212b] text-[#c5a059]">
              <SearchX className="h-5 w-5" aria-hidden="true" />
            </div>
            <h3 className="font-display mt-3 text-2xl font-bold text-[#f3e1b9]">
              Ничего не найдено
            </h3>
            <p className="mt-1.5 text-sm text-white/60">
              Попробуйте изменить запрос или снять активный фильтр.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveFilter('all');
              }}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-5 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95"
            >
              Сбросить поиск и фильтры
            </button>
          </div>
        ) : (
          <div>
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#171b22] px-3.5 py-2.5 text-xs leading-relaxed text-white/70">
              <Info
                className="mt-0.5 h-4 w-4 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <p>
                <span className="font-medium text-[#f3e1b9]">
                  Аллергены и состав:
                </span>{' '}
                если у вас есть аллергия или непереносимость отдельных
                продуктов, предупредите официанта — мы подскажем состав и по
                возможности изменим блюдо.
              </p>
            </div>

            <div className="divide-y divide-white/[0.06]">
            {MENU_SECTIONS.map((section) => {
              switch (section.id) {
                case 'kitchen':
                  return (
                    <div key="kitchen" className="pb-6">
                      {renderGroupedSection(
                        sectionMetaById.kitchen,
                        filteredData.kitchen,
                      )}
                    </div>
                  );

                case 'fryer':
                  if (
                    filteredData.fryer.length === 0 &&
                    filteredData.sauces.length === 0
                  ) {
                    return null;
                  }
                  return (
                    <section
                      key="fryer"
                      id="section-fryer"
                      data-section-id="fryer"
                      className="menu-section-opt scroll-mt-[126px] pt-7 pb-6"
                    >
                      {renderSectionHeader(sectionMetaById.fryer)}

                      {filteredData.fryer.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                          {filteredData.fryer.map((item) => (
                            <MenuCard
                              key={item.id}
                              item={item}
                              qty={cart.getItemQuantity(item.id)}
                              isOutOfStock={isItemStopped(item.name)}
                              onAddMenuItem={cart.addMenuItem}
                              onDecrementKey={cart.decrementKey}
                              onOpenDetail={setDetailItem}
                              onOpenVariants={handleOpenVariants}
                            />
                          ))}
                        </div>
                      ) : null}

                      <SauceChipsBlock sauces={filteredData.sauces} cart={cart} />
                    </section>
                  );

                case 'hookah':
                  if (filteredData.hookah.length === 0 && isFiltering) {
                    return null;
                  }
                  return (
                    <section
                      key="hookah"
                      id="section-hookah"
                      data-section-id="hookah"
                      className="menu-section-opt scroll-mt-[126px] pt-7 pb-6"
                    >
                      {renderSectionHeader(sectionMetaById.hookah)}

                      {!isFiltering ? (
                        <HookahShowcase
                          cart={cart}
                          isDaytimeHookahTariff={isDaytimeHookahTariff}
                          isItemStopped={isItemStopped}
                        />
                      ) : null}

                      {filteredData.hookah.length > 0 ? (
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                          {filteredData.hookah.map((item) => (
                            <MenuCard
                              key={item.id}
                              item={item}
                              qty={cart.getItemQuantity(item.id)}
                              isOutOfStock={isItemStopped(item.name)}
                              onAddMenuItem={cart.addMenuItem}
                              onDecrementKey={cart.decrementKey}
                              onOpenDetail={setDetailItem}
                              onOpenVariants={handleOpenVariants}
                            />
                          ))}
                        </div>
                      ) : null}

                      <p className="mt-3 rounded-xl border border-white/[0.06] bg-[#171b22]/70 px-3.5 py-2.5 text-xs leading-relaxed text-white/60">
                        {HOOKAH_WEEKEND_NOTE}
                      </p>
                    </section>
                  );

                case 'tea-coffee':
                  if (filteredData.teaCoffee.length === 0) {
                    return null;
                  }
                  return (
                    <div key="tea-coffee" className="pb-6">
                      {renderGroupedSection(
                        sectionMetaById['tea-coffee'],
                        filteredData.teaCoffee,
                      )}
                    </div>
                  );

                case 'desserts':
                  if (filteredData.desserts.length === 0) {
                    return null;
                  }
                  return (
                    <section
                      key="desserts"
                      id="section-desserts"
                      data-section-id="desserts"
                      className="menu-section-opt scroll-mt-[126px] pt-7 pb-6"
                    >
                      {renderSectionHeader(sectionMetaById.desserts)}

                      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                        {filteredData.desserts.map((item) => (
                          <MenuCard
                            key={item.id}
                            item={item}
                            qty={cart.getItemQuantity(item.id)}
                            isOutOfStock={isItemStopped(item.name)}
                            onAddMenuItem={cart.addMenuItem}
                            onDecrementKey={cart.decrementKey}
                            onOpenDetail={setDetailItem}
                            onOpenVariants={handleOpenVariants}
                          />
                        ))}
                      </div>
                    </section>
                  );

                case 'bar':
                  if (filteredData.bar.length === 0) {
                    return null;
                  }
                  return (
                    <div key="bar" className="pb-6">
                      {renderGroupedSection(
                        sectionMetaById.bar,
                        filteredData.bar,
                      )}
                    </div>
                  );

                case 'beer':
                  if (filteredData.beer.length === 0) {
                    return null;
                  }
                  return (
                    <div key="beer" className="pb-6">
                      {renderGroupedSection(
                        sectionMetaById.beer,
                        filteredData.beer,
                      )}
                    </div>
                  );

                case 'snacks':
                  if (
                    filteredData.snacks.length === 0 &&
                    filteredData.corkage.length === 0
                  ) {
                    return null;
                  }
                  return (
                    <section
                      key="snacks"
                      id="section-snacks"
                      data-section-id="snacks"
                      className="menu-section-opt scroll-mt-[126px] pt-7 pb-6"
                    >
                      {renderSectionHeader(sectionMetaById.snacks)}

                      {filteredData.snacks.length > 0 ? (
                        <div className="mb-6">
                          <div className="mb-2.5 flex items-center gap-3">
                            <h3 className="text-xs font-semibold tracking-[0.06em] text-[#c5a059] uppercase">
                              Снеки к пиву & хрустящие закуски
                            </h3>
                            <div
                              className="h-px flex-1 bg-white/[0.08]"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                            {filteredData.snacks.map((item) => (
                              <MenuCard
                                key={item.id}
                                item={item}
                                qty={cart.getItemQuantity(item.id)}
                                isOutOfStock={isItemStopped(item.name)}
                                onAddMenuItem={cart.addMenuItem}
                                onDecrementKey={cart.decrementKey}
                                onOpenDetail={setDetailItem}
                                onOpenVariants={handleOpenVariants}
                              />
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {filteredData.corkage.length > 0 ? (
                        <div>
                          <div className="mb-2.5 flex items-center gap-3">
                            <h3 className="text-xs font-semibold tracking-[0.06em] text-[#c5a059] uppercase">
                              Пробковый сбор (за 1 единицу)
                            </h3>
                            <div
                              className="h-px flex-1 bg-white/[0.08]"
                              aria-hidden="true"
                            />
                          </div>
                          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                            {filteredData.corkage.map((item) => (
                              <MenuCard
                                key={item.id}
                                item={item}
                                qty={cart.getItemQuantity(item.id)}
                                isOutOfStock={isItemStopped(item.name)}
                                onAddMenuItem={cart.addMenuItem}
                                onDecrementKey={cart.decrementKey}
                                onOpenDetail={setDetailItem}
                                onOpenVariants={handleOpenVariants}
                              />
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </section>
                  );

                case 'promos':
                  if (filteredData.promos.length === 0) {
                    return null;
                  }
                  return (
                    <section
                      key="promos"
                      id="section-promos"
                      data-section-id="promos"
                      className="menu-section-opt scroll-mt-[126px] pt-7 pb-4"
                    >
                      {renderSectionHeader(sectionMetaById.promos)}

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {filteredData.promos.map((promo) => (
                          <div
                            key={promo.id}
                            className="flex flex-col justify-between rounded-2xl border border-[#c5a059]/30 bg-[#171b22] p-4"
                          >
                            <div>
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#c5a059]">
                                <Gift
                                  className="h-3.5 w-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>{promo.badge}</span>
                              </div>
                              <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-[#f3e1b9]">
                                {promo.title}
                              </h3>
                              <p className="mt-1.5 text-xs leading-relaxed text-white/65">
                                {promo.description}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  );
              }
            })}

            {/* Global search cross-results from Banquet Menu */}
            {onOpenBanquetMatch && filteredData.banquetMatches.length > 0 ? (
              <section
                aria-label="Совпадения в банкетном меню"
                className="pt-7 pb-4"
              >
                <div className="rounded-2xl border border-[#c5a059]/35 bg-[#171b22] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#c5a059]">
                        Банкеты и фуршеты
                      </p>
                      <h3 className="font-display mt-0.5 text-2xl font-bold text-[#f3e1b9]">
                        Найдено в банкетном меню (
                        {filteredData.banquetMatches.length})
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenBanquetMatch(
                          filteredData.banquetMatches[0].categoryId,
                          searchQuery.trim(),
                        )
                      }
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-xs font-semibold text-[#111317] transition-opacity hover:opacity-95"
                    >
                      <span>Перейти в банкетное меню</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-3.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {filteredData.banquetMatches.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          onOpenBanquetMatch(item.categoryId, item.name)
                        }
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#1c212b] px-3.5 py-2.5 text-left transition-colors hover:border-[#c5a059]/45"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-white/95">
                            {item.name}
                          </p>
                          {item.weight ? (
                            <p className="text-[11px] text-white/50 tabular-nums">
                              {item.weight}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-sm font-bold text-[#f3e1b9] tabular-nums">
                          {item.price.toLocaleString('ru-RU')} ₽
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            ) : null}
            </div>
          </div>
        )}
      </div>

      {/* Modals for Dish details (КБЖУ) & Variant selection */}
      <DishDetailModal
        item={detailItem}
        items={detailSiblingItems}
        cart={cart}
        isOrderLocked={detailItem?.sectionId === 'kitchen' && !isKitchenOpen}
        isOutOfStock={detailItem ? isItemStopped(detailItem.name) : false}
        kitchenOpensAtLabel={kitchenOpensAtLabel}
        onLockedOrderAttempt={onKitchenLockedAttempt}
        onSelectItem={setDetailItem}
        onClose={() => setDetailItem(null)}
        onOpenVariants={handleOpenVariants}
      />

      <VariantPickerModal
        item={variantItem}
        cart={cart}
        isOutOfStock={variantItem ? isItemStopped(variantItem.name) : false}
        onClose={() => setVariantItem(null)}
      />
    </div>
  );
}
