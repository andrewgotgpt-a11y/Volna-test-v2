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
    <header className="pt-safe border-b border-[var(--border-subtle)] bg-[var(--bg-canvas-frosted)] backdrop-blur-md transition-colors duration-200">
      {/* Slim dismissible PWA install strip (web only, never stacked with extra mobile address rows) */}
      {!isVkApp && pwa.showHeaderStrip ? (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/90">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-0.5 sm:px-6">
            <button
              type="button"
              onClick={onInstallClick}
              className="flex min-h-[38px] min-w-0 flex-1 items-center gap-2 text-left text-xs text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              <Download
                className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span className="truncate">
                Установите «Волну» на экран — меню всегда под рукой офлайн
              </span>
              <span className="shrink-0 font-semibold whitespace-nowrap text-[var(--accent-gold-strong)]">
                Установить
              </span>
            </button>

            <button
              type="button"
              onClick={pwa.dismissHeaderStrip}
              aria-label="Скрыть предложение об установке"
              className="-mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="mx-auto max-w-5xl px-4 py-2.5 sm:px-6 sm:py-3">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Logo + Wordmark + Compact Live Status */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <WaveLogo className="h-10 w-10 shrink-0 sm:h-11 sm:w-11" />

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-display truncate text-xl font-bold tracking-[0.05em] text-[var(--accent-gold-strong)] sm:text-2xl">
                  {VENUE_NAME}
                </h1>
                <span
                  aria-label="Только для гостей старше 18 лет"
                  className="shrink-0 text-[11px] font-semibold tracking-wide text-[var(--ink-muted)] tabular-nums"
                >
                  {AGE_BADGE}
                </span>
              </div>

              {isVkBanquet ? (
                <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <span className="font-medium text-[var(--accent-gold)]">
                    Банкеты и закрытие зала
                  </span>
                  <span
                    className="hidden text-[var(--ink-subtle)] sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                  <span className="hidden sm:inline">{ADDRESS_SHORT}</span>
                </div>
              ) : (
                <div className="mt-0.5 flex items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                      schedule.isOpen
                        ? 'text-[var(--status-open)]'
                        : 'text-[var(--status-closed)]'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">
                      {schedule.statusLabel}
                    </span>
                  </span>

                  <span
                    className="hidden text-[var(--ink-subtle)] sm:inline"
                    aria-hidden="true"
                  >
                    ·
                  </span>

                  <a
                    href={YANDEX_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Открыть маршрут в Яндекс Картах"
                    className="hidden items-center gap-1 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)] sm:inline-flex"
                  >
                    <MapPin
                      className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
                      aria-hidden="true"
                    />
                    <span className="whitespace-nowrap">{ADDRESS_SHORT}</span>
                    <ArrowUpRight
                      className="h-3 w-3 shrink-0 opacity-70"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Right: Desktop Hours + Utility Action Buttons */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {!isVkBanquet ? (
              <div className="hidden text-right md:block">
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Режим работы (МСК)
                </p>
                <p className="mt-0.5 text-xs font-medium text-[var(--ink-secondary)] tabular-nums">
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] text-[var(--accent-gold-strong)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] active:scale-95"
              >
                {shareCopied ? (
                  <Check
                    className="h-4.5 w-4.5 text-[var(--status-open)]"
                    aria-hidden="true"
                  />
                ) : (
                  <Share2
                    className="h-4.5 w-4.5 text-[var(--accent-gold)]"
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
                isLight ? 'Включить тёмную тему' : 'Включить светлую тему'
              }
              aria-pressed={isLight}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] text-[var(--accent-gold-strong)] transition-colors duration-150 hover:bg-[var(--bg-elevated)] active:scale-95"
            >
              {isLight ? (
                <Moon
                  className="h-4.5 w-4.5 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
              ) : (
                <Sun
                  className="h-4.5 w-4.5 text-[var(--accent-gold-strong)]"
                  aria-hidden="true"
                />
              )}
            </button>
          </div>
        </div>

        {/* Compact mobile address link (restored familiar navigation cue) */}
        {!isVkBanquet ? (
          <div className="mt-1.5 flex items-center justify-between gap-2 border-t border-[var(--border-subtle)]/70 pt-1.5 text-[11px] sm:hidden">
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-w-0 items-center gap-1 text-[var(--ink-secondary)] transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              <MapPin
                className="h-3 w-3 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span className="truncate">{ADDRESS_SHORT}</span>
              <ArrowUpRight
                className="h-3 w-3 shrink-0 opacity-70"
                aria-hidden="true"
              />
            </a>
            <span className="shrink-0 text-[var(--ink-muted)] tabular-nums">
              13:00–01:00 / Пт–Сб до 02:00
            </span>
          </div>
        ) : null}
      </div>
    </header>
  );
}
