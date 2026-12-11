import { ArrowDown, ArrowRight, Building2, Flame, UtensilsCrossed, Wine } from 'lucide-react';
import { ADDRESS, CITY_NAME } from '../config/appConfig';
import { HERO_VENUE_PHOTO } from '../data/venueImages';

interface VenueHeroProps {
  isDaytimeHookahTariff: boolean;
  onJumpToMenu: () => void;
  onGoToBanquet: () => void;
}

export function VenueHero({
  isDaytimeHookahTariff,
  onJumpToMenu,
  onGoToBanquet,
}: VenueHeroProps) {
  return (
    <section
      aria-label="О лаундж-баре Волна Лаундж"
      className="mx-auto w-full max-w-5xl px-4 pt-3 pb-1 sm:px-6"
    >
      <div
        data-theme-lock="dark"
        className="relative overflow-hidden rounded-2xl border border-[#c5a059]/30 bg-[#111317] shadow-[0_14px_38px_rgba(0,0,0,0.38)]"
      >
        {/* Background real interior photography */}
        <img
          src={HERO_VENUE_PHOTO.src}
          alt={HERO_VENUE_PHOTO.alt}
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        {/* Atmospheric dark gradient scrim for crisp text legibility in both dark & daylight themes */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0e1116]/95 via-[#0e1116]/82 to-[#0e1116]/45 sm:via-[#0e1116]/76 sm:to-[#0e1116]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0e1116]/90 via-transparent to-[#0e1116]/35"
        />

        <div className="relative z-10 p-4 sm:p-6">
          <p className="text-[11px] font-semibold tracking-[0.08em] text-[#e7cb90] uppercase sm:text-xs">
            {CITY_NAME} · {ADDRESS} · 18+
          </p>

          <h2 className="font-display mt-1.5 max-w-xl text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-4xl">
            Двухэтажный лаундж-бар с кухней от шефа и банкетами
          </h2>

          <p className="mt-2 max-w-lg text-xs leading-relaxed text-[#e6e2da] sm:text-sm">
            Отдельно стоящее здание в центре города без соседей: авторские
            блюда, паровые коктейли, игровые зоны с PS5 и закрытие этажа под
            ваше событие.
          </p>

          {/* 4 concise factual USP highlights (clean hairline grid, zero pill clutter) */}
          <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-[#f5efe4] sm:grid-cols-4 sm:gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#111317]/65 px-2.5 py-2 backdrop-blur-sm">
              <Building2
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="leading-tight">
                2 этажа + веранда (летом)
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#111317]/65 px-2.5 py-2 backdrop-blur-sm">
              <Flame
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="leading-tight tabular-nums">
                {isDaytimeHookahTariff
                  ? 'Кальяны 800 ₽ до 18:00'
                  : 'Кальяны от 800 ₽'}
              </span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#111317]/65 px-2.5 py-2 backdrop-blur-sm">
              <UtensilsCrossed
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="leading-tight">Кухня с 18:00 МСК</span>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-white/12 bg-[#111317]/65 px-2.5 py-2 backdrop-blur-sm">
              <Wine
                className="h-3.5 w-3.5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <span className="leading-tight">Свой алкоголь на банкет</span>
            </div>
          </div>

          {/* Primary CTAs */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onJumpToMenu}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-xs font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.98] sm:px-5 sm:text-sm"
            >
              <span>К меню зала</span>
              <ArrowDown className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onGoToBanquet}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#c5a059]/55 bg-[#111317]/75 px-4 text-xs font-semibold text-[#f3e1b9] backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:bg-[#182942]/85 active:scale-[0.98] sm:px-5 sm:text-sm"
            >
              <span>Рассчитать банкет</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
