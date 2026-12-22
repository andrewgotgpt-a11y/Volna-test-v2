import {
  ADDRESS,
  AGE_BADGE,
  BOOKING_PHONE_DISPLAY,
  BOOKING_PHONE_TEL,
  CITY_NAME,
  LEGAL_INFO,
  VENUE_NAME,
  YANDEX_MAPS_URL,
} from '../config/appConfig';
import type { LegalModalType } from '../types/app';

interface FooterProps {
  onOpenLegalModal: (modal: Exclude<LegalModalType, null>) => void;
}

export function Footer({ onOpenLegalModal }: FooterProps) {
  return (
    <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--ink-secondary)]">
            <span className="font-display text-base font-bold tracking-[0.05em] text-[var(--accent-gold-strong)]">
              {VENUE_NAME}
            </span>
            <span className="text-[var(--ink-subtle)]" aria-hidden="true">
              ·
            </span>
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Открыть маршрут в Яндекс Картах"
              className="transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              г. {CITY_NAME}, {ADDRESS}
            </a>
            <span className="text-[var(--ink-subtle)]" aria-hidden="true">
              ·
            </span>
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="tabular-nums transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              {BOOKING_PHONE_DISPLAY}
            </a>
          </div>

          <span className="text-xs font-medium text-[var(--ink-muted)] tabular-nums">
            {AGE_BADGE} · Вход строго с 18 лет
          </span>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-[var(--ink-muted)]">
          {LEGAL_INFO}
        </p>

        <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--ink-subtle)]">
          Информация на сайте предназначена строго для лиц старше 18 лет.
          Чрезмерное употребление алкоголя и никотиносодержащей продукции вредит
          вашему здоровью.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--border-subtle)] pt-3.5 text-xs">
          <button
            type="button"
            onClick={() => onOpenLegalModal('privacy')}
            className="min-h-[36px] text-[var(--ink-secondary)] underline-offset-4 transition-colors hover:text-[var(--accent-gold-strong)] hover:underline"
          >
            Политика обработки ПДн
          </button>
          <button
            type="button"
            onClick={() => onOpenLegalModal('consent')}
            className="min-h-[36px] text-[var(--ink-secondary)] underline-offset-4 transition-colors hover:text-[var(--accent-gold-strong)] hover:underline"
          >
            Согласие на обработку ПДн
          </button>
          <button
            type="button"
            onClick={() => onOpenLegalModal('cookies')}
            className="min-h-[36px] text-[var(--ink-secondary)] underline-offset-4 transition-colors hover:text-[var(--accent-gold-strong)] hover:underline"
          >
            Настройки cookie
          </button>
        </div>
      </div>
    </footer>
  );
}
