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
    <footer className="mt-8 border-t border-white/[0.08] bg-[#111317]/65">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-white/65">
            <span className="font-display text-sm font-bold tracking-[0.06em] text-[#f3e1b9]">
              {VENUE_NAME}
            </span>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              title="Открыть маршрут в Яндекс Картах"
              className="transition-colors hover:text-[#f3e1b9]"
            >
              г. {CITY_NAME}, {ADDRESS}
            </a>
            <span className="text-white/25" aria-hidden="true">
              ·
            </span>
            <a
              href={`tel:${BOOKING_PHONE_TEL}`}
              className="tabular-nums transition-colors hover:text-[#f3e1b9]"
            >
              {BOOKING_PHONE_DISPLAY}
            </a>
          </div>

          <span className="text-xs font-medium text-white/50 tabular-nums">
            {AGE_BADGE} · Вход строго с 18 лет
          </span>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-white/45">
          {LEGAL_INFO}
        </p>

        <p className="mt-1.5 text-[11px] leading-relaxed text-white/35">
          Информация на сайте предназначена строго для лиц старше 18 лет.
          Чрезмерное употребление алкоголя и никотиносодержащей продукции вредит
          вашему здоровью.
        </p>

        {/* 152-ФЗ legal & cookie buttons */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3.5">
          <button
            type="button"
            onClick={() => onOpenLegalModal('privacy')}
            className="min-h-[40px] rounded-xl border border-white/[0.08] bg-[#171b22]/80 px-3 text-xs text-white/65 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
          >
            Политика обработки ПДн
          </button>
          <button
            type="button"
            onClick={() => onOpenLegalModal('consent')}
            className="min-h-[40px] rounded-xl border border-white/[0.08] bg-[#171b22]/80 px-3 text-xs text-white/65 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
          >
            Согласие на обработку ПДн
          </button>
          <button
            type="button"
            onClick={() => onOpenLegalModal('cookies')}
            className="min-h-[40px] rounded-xl border border-white/[0.08] bg-[#171b22]/80 px-3 text-xs text-white/65 transition-colors hover:border-[#c5a059]/35 hover:text-[#f3e1b9]"
          >
            Настройки cookie
          </button>
        </div>
      </div>
    </footer>
  );
}
