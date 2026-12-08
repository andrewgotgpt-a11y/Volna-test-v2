import {
  ArrowUpRight,
  Check,
  Clock,
  Download,
  MapPin,
  Moon,
  Share2,
  Sun,
  X,
} from 'lucide-react';
import {
  ADDRESS_SHORT,
  AGE_BADGE,
  VENUE_NAME,
  YANDEX_MAPS_URL,
} from '../config/appConfig';
import type { DaylightThemeApi } from '../hooks/useDaylightTheme';
import type { PwaInstallState } from '../hooks/usePWAInstall';
import type { VenueScheduleStatus, VkAppModule } from '../types/app';
import { WaveLogo } from './WaveLogo';

interface HeaderProps {
  schedule: VenueScheduleStatus;
  pwa: PwaInstallState;
  daylightTheme: DaylightThemeApi;
  vkModule: VkAppModule;
  shareCopied?: boolean;
  onInstallClick: () => void;
  onShareClick?: () => void;
}

export function Header({
  schedule,
  pwa,
  daylightTheme,
  vkModule,
  shareCopied = false,
  onInstallClick,
  onShareClick,
}: HeaderProps) {
  const isLight = daylightTheme.theme === 'light';
  const isVkApp = vkModule !== 'web';
  const isVkBanquet = vkModule === 'vk-banquet';

  const themeTooltip = `${
    isLight ? 'Переключить на тёмную тему' : 'Переключить на светлую тему'
  }${
    isVkApp
      ? ' · По умолчанию синхронизируется с темой ВКонтакте'
      : ` · Светлый день в Череповце: ${daylightTheme.daylight.sunriseLabel}–${daylightTheme.daylight.sunsetLabel}`
  }`;

  return (
    <header className="pt-safe border-b border-white/[0.08] bg-[#111317]/75 backdrop-blur-md transition-colors duration-200">
      {/* Non-aggressive, dismissible PWA install strip (web browser only, hidden in VK Mini Apps) */}
      {!isVkApp && pwa.showHeaderStrip ? (
        <div className="border-b border-white/[0.06] bg-[#171b22]/90">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-1 sm:px-6">
            <button
              type="button"
              onClick={onInstallClick}
              className="flex min-h-[40px] min-w-0 flex-1 items-center gap-2 text-left text-xs text-white/80 transition-colors hover:text-[#f3e1b9]"
            >
              <Download
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="truncate">
                Установите меню «Волна» на экран смартфона
              </span>
              <span className="shrink-0 font-semibold text-[#f3e1b9]">
                Установить →
              </span>
            </button>

            <button
              type="button"
              onClick={pwa.dismissHeaderStrip}
              aria-label="Скрыть предложение об установке"
              className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white/45 transition-colors hover:bg-white/[0.05] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="flex items-center justify-between gap-2.5 sm:gap-3">
          {/* Left: Circular Logo + Title + Live Status / Banquet context */}
          <div className="flex min-w-0 items-center gap-3">
            <WaveLogo className="h-11 w-11 shrink-0 sm:h-12 sm:w-12" />

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display truncate text-xl font-bold tracking-[0.06em] text-[#f3e1b9] sm:text-2xl">
                  {VENUE_NAME}
                </h1>
                <span
                  aria-label="Только для гостей старше 18 лет"
                  className="shrink-0 rounded-md border border-[#c5a059]/35 bg-[#1c212b] px-1.5 py-0.5 text-[11px] font-semibold leading-none text-[#f3e1b9] tabular-nums"
                >
                  {AGE_BADGE}
                </span>
              </div>

              {isVkBanquet ? (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/65">
                  <span className="font-medium text-[#c5a059]">
                    Банкеты и закрытие зала
                  </span>
                  <span className="hidden text-white/25 sm:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="hidden sm:inline">{ADDRESS_SHORT}</span>
                </div>
              ) : (
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                      schedule.isOpen ? 'text-[#34d399]' : 'text-[#f87171]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">
                      {schedule.statusLabel}
                    </span>
                  </span>

                  <span
                    className="hidden text-white/20 sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>

                  <a
                    href={YANDEX_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Открыть маршрут в Яндекс Картах"
                    className="hidden min-h-[28px] items-center gap-1 text-white/70 transition-colors hover:text-[#f3e1b9] sm:inline-flex"
                  >
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap">{ADDRESS_SHORT}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 opacity-75"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Right: Desktop schedule note + optional VK Share + Theme toggle */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!isVkBanquet ? (
              <div className="hidden text-right md:block">
                <p className="text-[11px] text-white/45">Режим работы (МСК)</p>
                <p className="mt-0.5 text-xs font-medium text-white/80 tabular-nums">
                  Вс–Чт 13:00–01:00 · Пт–Сб 13:00–02:00
                </p>
              </div>
            ) : null}

            {isVkApp && onShareClick ? (
              <button
                type="button"
                onClick={onShareClick}
                title={
                  shareCopied
                    ? 'Ссылка скопирована'
                    : 'Поделиться мини-приложением'
                }
                aria-label="Поделиться мини-приложением"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c5a059]/35 bg-[#171b22] text-[#f3e1b9] transition-all hover:border-[#c5a059]/70 hover:bg-[#1c212b] active:scale-95"
              >
                {shareCopied ? (
                  <Check
                    className="h-4.5 w-4.5 text-[#34d399]"
                    aria-hidden="true"
                  />
                ) : (
                  <Share2
                    className="h-4.5 w-4.5 text-[#c5a059]"
                    aria-hidden="true"
                  />
                )}
              </button>
            ) : null}

            <button
              type="button"
              onClick={daylightTheme.toggleTheme}
              title={themeTooltip}
              aria-label={
                isLight
                  ? 'Включить тёмную тему'
                  : 'Включить светлую тему'
              }
              aria-pressed={isLight}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c5a059]/35 bg-[#171b22] text-[#f3e1b9] transition-all hover:border-[#c5a059]/70 hover:bg-[#1c212b] active:scale-95"
            >
              {isLight ? (
                <Moon className="h-4.5 w-4.5 text-[#c5a059]" aria-hidden="true" />
              ) : (
                <Sun className="h-4.5 w-4.5 text-[#f3e1b9]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile address link row with full >=40px tap height (hidden in compact VK Banquet mode) */}
        {!isVkBanquet ? (
          <div className="mt-1.5 flex items-center sm:hidden">
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Открыть маршрут в Яндекс Картах"
              className="inline-flex min-h-[40px] items-center gap-1.5 text-[13px] font-medium text-white/75 transition-colors active:text-[#f3e1b9]"
            >
              <span aria-hidden="true">📍</span>
              <span className="truncate">{ADDRESS_SHORT}</span>
              <span className="text-[#c5a059]" aria-hidden="true">
                ↗
              </span>
            </a>
          </div>
        ) : null}
      </div>
    </header>
  );
}
