import { ADDRESS, CITY_NAME } from '../config/appConfig';
import { HERO_VENUE_PHOTO } from '../data/venueImages';

interface VenueHeroProps {
  isDaytimeHookahTariff: boolean;
}

export function VenueHero({ isDaytimeHookahTariff }: VenueHeroProps) {
  const facts = [
    '2 этажа и летняя веранда (в сезон)',
    isDaytimeHookahTariff ? 'Кальяны 800 ₽ до 18:00' : 'Кальяны от 800 ₽',
    'Кухня с 18:00',
  ];

  return (
    <section
      aria-label="О лаундж-баре Волна Лаундж"
      className="mx-auto w-full max-w-5xl px-4 pt-3 pb-0.5 sm:px-6 sm:pt-4"
    >
      <div
        data-theme-lock="dark"
        className="relative overflow-hidden rounded-2xl border border-[#c5a059]/30 bg-[#111317] shadow-[0_12px_32px_rgba(0,0,0,0.34)]"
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
          className="absolute inset-0 bg-gradient-to-r from-[#0e1116]/94 via-[#0e1116]/80 to-[#0e1116]/45 sm:via-[#0e1116]/72 sm:to-[#0e1116]/32"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0e1116]/88 via-transparent to-[#0e1116]/30"
        />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <p className="text-[11px] font-medium tracking-[0.06em] text-[#e7cb90] sm:text-xs">
            {CITY_NAME} · {ADDRESS} · 18+
          </p>

          <h2 className="font-display mt-1 max-w-2xl text-balance text-2xl font-bold leading-[1.12] text-[#fff6e5] sm:text-3xl">
            Двухэтажный лаундж-бар с кухней от шефа и банкетами
          </h2>

          {/* Concise full-width unboxed typographic facts line */}
          <p className="mt-2 w-full text-xs leading-relaxed text-[#e6e2da]/90 tabular-nums sm:text-[13px]">
            {facts.map((fact, index) => (
              <span key={fact}>
                {index > 0 ? (
                  <span
                    className="mx-1.5 text-[#c5a059]/75"
                    aria-hidden="true"
                  >
                    ·
                  </span>
                ) : null}
                <span>{fact}</span>
              </span>
            ))}
          </p>
        </div>
      </div>
    </section>
  );
}
