import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Clock,
  Copy,
  Gamepad2,
  HeartHandshake,
  MapPin,
  MessageCircle,
  Phone,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  ADDRESS,
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  CITY_NAME,
  CLOUDTIPS_URL,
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
} from '../types/app';
import type { MenuSectionId } from '../types/menu';
import { copyTextToClipboard } from '../utils/clipboard';
import { VENUE_SCHEDULE_ROWS } from '../utils/schedule';
import { SheetModal } from './SheetModal';

interface ActionSheetsProps {
  activeSheet: ActiveSheet;
  activeMode: AppMode;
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
    subtitle: 'Wi-Fi, мини-игра, КБЖУ, чаевые и установка меню',
  },
  sections: {
    title: 'Разделы меню',
    subtitle: 'Все 8 категорий основного меню',
  },
  order: {
    title: 'Блокнот заказа',
    subtitle: 'Ваш выбор в зале «Волна Лаундж»',
  },
};

export function ActionSheets({
  activeSheet,
  activeMode,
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
}: ActionSheetsProps) {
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

  return (
    <SheetModal
      isOpen={true}
      title={meta.title}
      subtitle={meta.subtitle}
      disableEscape={disableEscape}
      onClose={onClose}
    >
      {activeSheet === 'booking' ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#171b22] px-4 py-3">
            <div className="flex items-center gap-2 text-sm">
              <Clock
                className={`h-4 w-4 shrink-0 ${
                  schedule.isOpen ? 'text-[#34d399]' : 'text-[#f87171]'
                }`}
                aria-hidden="true"
              />
              <span
                className={`font-medium tabular-nums ${
                  schedule.isOpen ? 'text-[#34d399]' : 'text-[#f87171]'
                }`}
              >
                {schedule.statusLabel}
              </span>
            </div>
            <span className="text-xs text-white/45 tabular-nums">
              МСК {schedule.moscowTime}
            </span>
          </div>

          <div className="flex gap-2">
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
            >
              <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{BOOKING_PHONE_DISPLAY}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyPhone}
              aria-label="Скопировать номер телефона для брони"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-white/[0.1] bg-[#171b22] px-3 text-white/80 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
            >
              {copiedPhone ? (
                <Check
                  className="h-4.5 w-4.5 text-[#34d399]"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-4.5 w-4.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {copiedPhone ? (
            <p className="text-center text-xs text-[#34d399]">
              Номер телефона скопирован
            </p>
          ) : null}

          <a
            href={VK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-between rounded-xl border border-white/[0.1] bg-[#171b22] px-4 text-sm font-medium text-white/90 transition-colors hover:border-[#c5a059]/40 hover:text-[#f3e1b9]"
          >
            <span className="flex items-center gap-2.5">
              <MessageCircle
                className="h-4 w-4 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span>Забронировать через ВК ({VK_HANDLE})</span>
            </span>
            <ArrowUpRight
              className="h-4 w-4 shrink-0 text-[#c5a059]"
              aria-hidden="true"
            />
          </a>

          <div className="space-y-2.5 border-t border-white/[0.08] pt-3.5 text-sm">
            <div className="space-y-1.5">
              {VENUE_SCHEDULE_ROWS.map((row) => (
                <div
                  key={row.days}
                  className="flex items-center justify-between text-xs sm:text-sm"
                >
                  <span className="text-white/55">{row.days}</span>
                  <span className="font-medium text-white/90 tabular-nums">
                    {row.hours}
                  </span>
                </div>
              ))}
            </div>

            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-between rounded-xl border border-white/[0.08] bg-[#171b22] px-3.5 text-sm text-white/85 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
            >
              <span className="flex items-center gap-2">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>{ADDRESS}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs text-[#c5a059]">
                Яндекс Карты
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            </a>
          </div>

          {/* Banquet CTA at bottom instead of personal manager contacts */}
          <div className="border-t border-white/[0.08] pt-3.5">
            <button
              type="button"
              onClick={onGoToBanquet}
              className="flex min-h-[50px] w-full items-center justify-between gap-2 rounded-xl border border-[#c5a059]/45 bg-[#182942]/80 px-4 text-sm font-semibold text-[#f3e1b9] transition-colors hover:border-[#c5a059] hover:bg-[#182942] active:scale-[0.99]"
            >
              <span>🎉 Смотреть банкетное предложение →</span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      ) : null}

      {activeSheet === 'review' ? (
        <ReviewModalContent
          onOpenLegalModal={onOpenLegalModal}
          onClose={onClose}
        />
      ) : null}

      {activeSheet === 'services' ? (
        <div className="space-y-3">
          {/* 1. Guest Wi-Fi */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#c5a059]/30 bg-[#171b22] px-4 py-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#c5a059]/12 text-[#c5a059]">
                <Wifi className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#f3e1b9]">
                  📶 Гостевой Wi-Fi: {WIFI_SSID}
                </p>
                <p className="text-xs text-white/55">
                  Свободное подключение без пароля
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCopyWifi}
              aria-label="Скопировать название сети Wi-Fi Wave"
              className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#1c212b] px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
            >
              {copiedWifi ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[#34d399]"
                    aria-hidden="true"
                  />
                  <span className="text-[#34d399]">Скопировано</span>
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
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#171b22]">
            <button
              type="button"
              onClick={() => onOpenServiceModal('game')}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-3">
                <Gamepad2
                  className="h-5 w-5 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-white">
                    🎮 Мини-игра «Волна»
                  </span>
                  <span className="block text-xs text-white/50">
                    Проведите волну сквозь золотые ворота
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-white/45"
                aria-hidden="true"
              />
            </button>

            <a
              href={CLOUDTIPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[54px] items-center justify-between px-4 py-3 transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-3">
                <HeartHandshake
                  className="h-5 w-5 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-[#f3e1b9]">
                    💛 Чаевые команде
                  </span>
                  <span className="block text-xs text-white/50">
                    Безналичный перевод через CloudTips
                  </span>
                </span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
            </a>

            <button
              type="button"
              onClick={() => onOpenServiceModal('nutrition')}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-3">
                <BarChart3
                  className="h-5 w-5 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-white">
                    📊 Полная таблица КБЖУ
                  </span>
                  <span className="block text-xs text-white/50">
                    Калорийность и состав блюд кухни, фритюра и десертов
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-white/45"
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={onInstallPwaClick}
              className="flex min-h-[54px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-3">
                <Smartphone
                  className="h-5 w-5 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>
                  <span className="block text-sm font-semibold text-white">
                    📲 Установить меню на экран смартфона
                  </span>
                  <span className="block text-xs text-white/50">
                    {pwa.isStandalone
                      ? 'Приложение уже установлено'
                      : pwa.canNativePrompt
                        ? 'Быстрая установка в 1 нажатие (Android)'
                        : 'Инструкция для iPhone (Safari) и Android'}
                  </span>
                </span>
              </span>
              <ArrowRight
                className="h-4 w-4 shrink-0 text-white/45"
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Official lounge links (no personal contacts) */}
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-xl border border-white/[0.08] bg-[#171b22]">
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-white/90 transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-[#c5a059]" aria-hidden="true" />
                <span>Бронь столов</span>
              </span>
              <span className="text-xs font-medium text-[#f3e1b9] tabular-nums">
                {BOOKING_PHONE_DISPLAY}
              </span>
            </a>

            <a
              href={VK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-white/90 transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-2.5">
                <MessageCircle
                  className="h-4 w-4 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>Сообщество ВК ({VK_HANDLE})</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-white/45"
                aria-hidden="true"
              />
            </a>

            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[46px] items-center justify-between px-4 py-2.5 text-sm text-white/90 transition-colors hover:bg-white/[0.03]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 text-[#c5a059]" aria-hidden="true" />
                <span>Маршрут в Яндекс Картах</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 text-white/45"
                aria-hidden="true"
              />
            </a>
          </div>

          <div className="rounded-xl border border-white/[0.06] bg-[#171b22]/70 p-3.5 text-xs text-white/55">
            <div className="flex items-center justify-between text-white/75 tabular-nums">
              <span>Вс–Чт: 13:00–01:00</span>
              <span>Пт–Сб: 13:00–02:00</span>
            </div>
            <p className="mt-2.5 border-t border-white/[0.06] pt-2.5 leading-relaxed text-white/45">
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
          onClose={onClose}
        />
      ) : null}
    </SheetModal>
  );
}
