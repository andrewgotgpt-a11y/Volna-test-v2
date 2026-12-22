import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  Check,
  ClipboardList,
  Clock,
  Copy,
  Gamepad2,
  MapPin,
  MessageCircle,
  PartyPopper,
  Phone,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  ADDRESS,
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  CITY_NAME,
  LEGAL_INFO,
  VK_HANDLE,
  VK_URL,
  WIFI_SSID,
  YANDEX_MAPS_URL,
} from '../config/appConfig';
import { OrderNotepadContent } from '../features/cart/OrderNotepadContent';
import type { HallCartApi } from '../features/cart/useHallCart';
import { SectionsCatalogGrid } from '../features/menu/SectionsCatalogGrid';
import { ReviewModalContent } from '../features/reviews/ReviewModalContent';
import type { PwaInstallState } from '../hooks/usePWAInstall';
import type {
  ActiveSheet,
  AppMode,
  LegalModalType,
  ServiceModalType,
  VenueScheduleStatus,
  VkAppModule,
} from '../types/app';
import type { MenuSectionId } from '../types/menu';
import { copyTextToClipboard } from '../utils/clipboard';
import { VENUE_SCHEDULE_ROWS } from '../utils/schedule';
import { SheetModal } from './SheetModal';

interface ActionSheetsProps {
  activeSheet: ActiveSheet;
  activeMode: AppMode;
  vkModule: VkAppModule;
  activeSectionId: MenuSectionId;
  schedule: VenueScheduleStatus;
  cart: HallCartApi;
  pwa: PwaInstallState;
  disableEscape?: boolean;
  onClose: () => void;
  onJumpToSection: (sectionId: MenuSectionId) => void;
  onGoToBanquet: () => void;
  onOpenServiceModal: (modal: Exclude<ServiceModalType, null>) => void;
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
  onInstallPwaClick: () => void;
  onKitchenLockedAttempt: () => void;
}

const SHEET_META: Record<
  Exclude<ActiveSheet, null>,
  { title: string; subtitle: string }
> = {
  booking: {
    title: 'Бронирование стола',
    subtitle: `${CITY_NAME}, ${ADDRESS}`,
  },
  review: {
    title: 'Отзыв = скидка −10%',
    subtitle: 'Поделитесь впечатлением о «Волна Лаундж»',
  },
  services: {
    title: 'Сервисы',
    subtitle: 'Wi-Fi, афиша, анкета мероприятия, КБЖУ и мини-игра',
  },
  sections: {
    title: 'Разделы меню',
    subtitle: 'Все 9 категорий основного меню',
  },
  order: {
    title: 'Блокнот заказа',
    subtitle: 'Ваш выбор в зале «Волна Лаундж»',
  },
};

export function ActionSheets({
  activeSheet,
  activeMode,
  vkModule,
  activeSectionId,
  schedule,
  cart,
  pwa,
  disableEscape = false,
  onClose,
  onJumpToSection,
  onGoToBanquet,
  onOpenServiceModal,
  onOpenLegalModal,
  onInstallPwaClick,
  onKitchenLockedAttempt,
}: ActionSheetsProps) {
  const isVkApp = vkModule !== 'web';
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedWifi, setCopiedWifi] = useState(false);

  const handleCopyPhone = async () => {
    const ok = await copyTextToClipboard(BOOKING_PHONE_DISPLAY);
    if (ok) {
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const handleCopyWifi = async () => {
    const ok = await copyTextToClipboard(WIFI_SSID);
    if (ok) {
      setCopiedWifi(true);
      window.setTimeout(() => setCopiedWifi(false), 2000);
    }
  };

  if (!activeSheet) {
    return null;
  }

  const meta = SHEET_META[activeSheet];
  const resolvedSubtitle =
    activeSheet === 'services' && isVkApp
      ? 'Wi-Fi, афиша, КБЖУ, мини-игра и контакты'
      : meta.subtitle;

  return (
    <SheetModal
      isOpen={true}
      title={meta.title}
      subtitle={resolvedSubtitle}
      disableEscape={disableEscape}
      onClose={onClose}
    >
      {activeSheet === 'booking' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Clock
                className={`h-4 w-4 shrink-0 ${
                  schedule.isOpen
                    ? 'text-[var(--status-open)]'
                    : 'text-[var(--status-closed)]'
                }`}
                aria-hidden="true"
              />
              <span
                className={`font-medium tabular-nums ${
                  schedule.isOpen
                    ? 'text-[var(--status-open)]'
                    : 'text-[var(--status-closed)]'
                }`}
              >
                {schedule.statusLabel}
              </span>
            </div>
            <span className="text-xs text-[var(--ink-muted)] tabular-nums">
              МСК {schedule.moscowTime}
            </span>
          </div>

          <div className="flex gap-2">
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="lounge-gold-cta flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-opacity active:scale-[0.99]"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{BOOKING_PHONE_DISPLAY}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyPhone}
              aria-label="Скопировать номер телефона для брони"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              {copiedPhone ? (
                <Check
                  className="h-4.5 w-4.5 text-[var(--status-open)]"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {copiedPhone ? (
            <p className="text-center text-xs text-[var(--status-open)]">
              Номер телефона скопирован
            </p>
          ) : null}

          <a
            href={VK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
          >
            <span className="flex items-center gap-2.5">
              <MessageCircle
                className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Забронировать через ВК ({VK_HANDLE})</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
          </a>

          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-3.5 text-sm">
            <div className="space-y-1.5">
              {VENUE_SCHEDULE_ROWS.map((row) => (
                <div
                  key={row.days}
                  className="flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="text-[var(--ink-muted)]">{row.days}</span>
                  <span className="font-medium text-[var(--ink-primary)] tabular-nums">
                    {row.hours}
                  </span>
                </div>
              ))}
            </div>

            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <span className="flex items-center gap-2">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>{ADDRESS}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--accent-gold)]">
                Яндекс Карты
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>

          {vkModule === 'web' ? (
            <div className="border-t border-[var(--border-subtle)] pt-3.5">
              <button
                type="button"
                onClick={onGoToBanquet}
                className="flex min-h-[50px] w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-panel)] px-4 text-sm font-semibold text-[var(--accent-gold-strong)] transition-colors hover:bg-[var(--bg-accent-soft)] active:scale-[0.99]"
              >
                <span className="flex items-center gap-2.5">
                  <PartyPopper
                    className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Смотреть банкетное предложение</span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {activeSheet === 'review' ? (
        <ReviewModalContent
          vkModule={vkModule}
          onOpenLegalModal={onOpenLegalModal}
          onClose={onClose}
        />
      ) : null}

      {activeSheet === 'services' ? (
        <div className="space-y-3">
          {/* 1. Guest Wi-Fi */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-accent-soft)] text-[var(--accent-gold)]">
                <Wifi className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                  Гостевой Wi-Fi: {WIFI_SSID}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">
                  Свободное подключение без пароля
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyWifi}
              aria-label="Скопировать название сети Wi-Fi Wave"
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              {copiedWifi ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[var(--status-open)]"
                    aria-hidden="true"
                  />
                  <span className="text-[var(--status-open)]">Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Копировать</span>
                </>
              )}
            </button>
          </div>

          {/* 2–5. Primary services */}
          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => onOpenServiceModal('events')}
              className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-3">
                <CalendarDays
                  className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                    Афиша и расписание недели
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)]">
                    Ближайшие тусовки из ВК и график работы по дням
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </button>

            {vkModule !== 'vk-menu' ? (
              <button
                type="button"
                onClick={() => onOpenServiceModal('brief')}
                className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span className="flex items-center gap-3">
                  <ClipboardList
                    className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                      Анкета мероприятия
                    </span>
                    <span className="block text-xs text-[var(--ink-muted)]">
                      Подробный опросник для заказчика банкета (25 вопросов)
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onOpenServiceModal('game')}
              className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-3">
                <Gamepad2
                  className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                    Мини-игра «Поймай Волну»
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)]">
                    Короткая аркада, чтобы скрасить ожидание заказа
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => onOpenServiceModal('nutrition')}
              className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-3">
                <BarChart3
                  className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                    Полная таблица КБЖУ
                  </span>
                  <span className="block text-xs text-[var(--ink-muted)]">
                    Калорийность и состав меню зала и банкетного меню
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </button>

            {!isVkApp ? (
              <button
                type="button"
                onClick={onInstallPwaClick}
                className="flex min-h-[56px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span className="flex items-center gap-3">
                  <Smartphone
                    className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-[var(--ink-primary)]">
                      Установить меню на экран смартфона
                    </span>
                    <span className="block text-xs text-[var(--ink-muted)]">
                      {pwa.isStandalone
                        ? 'Приложение уже установлено и работает офлайн'
                        : pwa.canNativePrompt
                          ? 'Быстрая установка в 1 нажатие + офлайн-доступ'
                          : 'Инструкция для iPhone (Safari) и Android'}
                    </span>
                  </span>
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
              </button>
            ) : null}
          </div>

          {/* Official lounge links */}
          <div className="divide-y divide-[var(--border-subtle)] overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2.5">
                <Phone
                  className="h-4 w-4 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Бронь столов</span>
              </span>
              <span className="text-xs font-medium text-[var(--accent-gold-strong)] tabular-nums">
                {BOOKING_PHONE_DISPLAY}
              </span>
            </a>

            <a
              href={VK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2.5">
                <MessageCircle
                  className="h-4 w-4 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Сообщество ВК ({VK_HANDLE})</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </a>

            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-[var(--ink-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Маршрут в Яндекс Картах</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </a>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/75 p-3.5 text-xs text-[var(--ink-muted)]">
            <div className="flex items-center justify-between text-[var(--ink-secondary)] tabular-nums">
              <span>Вс–Чт: 13:00–01:00</span>
              <span>Пт–Сб: 13:00–02:00</span>
            </div>
            <p className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5 leading-relaxed text-[var(--ink-muted)]">
              {LEGAL_INFO}
            </p>
          </div>
        </div>
      ) : null}

      {activeSheet === 'sections' ? (
        <SectionsCatalogGrid
          activeSectionId={activeSectionId}
          onSelectSection={onJumpToSection}
        />
      ) : null}

      {activeSheet === 'order' ? (
        <OrderNotepadContent
          activeMode={activeMode}
          cart={cart}
          isKitchenOpen={schedule.isKitchenOpen}
          onLockedOrderAttempt={onKitchenLockedAttempt}
          onClose={onClose}
        />
      ) : null}
    </SheetModal>
  );
}
