import {
  ADDRESS,
  AGE_BADGE,
  CITY_NAME,
  LEGAL_INFO,
  PHONE_DISPLAY,
  SITE_ORIGIN_DISPLAY,
  VENUE_NAME,
} from '../../config/appConfig';
import {
  BANQUET_ALCOHOL_AND_OPTIONS,
  BANQUET_BOOKING_TERMS,
  BANQUET_EXTENSION_PRICE_PER_HOUR,
  BANQUET_FORMATS,
  BANQUET_INCLUDED_IN_RENT,
  BANQUET_PRESETS,
} from '../../data/banquetMenu';
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface BanquetPrintSheetProps {
  banquet: BanquetApi;
}

function formatTodayRu(): string {
  return new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());
}

export function BanquetPrintSheet({ banquet }: BanquetPrintSheetProps) {
  const { state, totals } = banquet;

  const formatMeta =
    BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
  const presetMeta =
    BANQUET_PRESETS.find((p) => p.id === state.presetId) ?? BANQUET_PRESETS[1];

  const todayLabel = formatTodayRu();
  const dateLabel = formatRuDate(state.selectedDate);

  return (
    <article
      aria-label="Печатный бланк банкетной сметы"
      className="banquet-print-sheet hidden print:block bg-white text-[#181d27]"
    >
      {/* Document Header */}
      <header className="flex items-end justify-between gap-6 border-b-2 border-[#9a7432] pb-3.5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.14em] text-[#9a7432] uppercase">
            Предварительная смета банкета
          </p>
          <h1 className="font-display mt-0.5 text-[30px] font-bold leading-none tracking-[0.05em] text-[#181d27]">
            {VENUE_NAME}
          </h1>
          <p className="mt-1.5 text-[11px] text-[#4b5563]">
            г. {CITY_NAME}, {ADDRESS} ({AGE_BADGE}) · {SITE_ORIGIN_DISPLAY}
          </p>
        </div>

        <div className="text-right text-[11px] leading-relaxed text-[#4b5563] tabular-nums">
          <p className="font-semibold text-[#181d27]">
            Сформировано: {todayLabel}
          </p>
          <p>Управляющий: Евгений</p>
          <p className="font-medium text-[#181d27]">{PHONE_DISPLAY}</p>
        </div>
      </header>

      {/* Event Parameters 4-column Strip */}
      <section className="mt-4 grid grid-cols-4 gap-3 rounded-lg border border-[#dfd3bc] bg-[#faf7f0] px-4 py-3">
        <div>
          <p className="text-[10px] font-medium text-[#6b7280]">
            Формат площадки
          </p>
          <p className="mt-0.5 text-[12px] font-bold text-[#181d27]">
            {formatMeta.title}
          </p>
          <p className="text-[10px] text-[#4b5563]">{formatMeta.capacityShort}</p>
        </div>

        <div>
          <p className="text-[10px] font-medium text-[#6b7280]">
            Дата и начало
          </p>
          <p className="mt-0.5 text-[12px] font-bold text-[#181d27] tabular-nums">
            {dateLabel}
          </p>
          <p className="text-[10px] text-[#4b5563] tabular-nums">
            Начало в {state.startTime}
          </p>
        </div>

        <div>
          <p className="text-[10px] font-medium text-[#6b7280]">Гости</p>
          <p className="mt-0.5 text-[12px] font-bold text-[#181d27] tabular-nums">
            {state.guests} чел.
          </p>
          <p className="text-[10px] text-[#4b5563]">{state.occasion}</p>
        </div>

        <div>
          <p className="text-[10px] font-medium text-[#6b7280]">Длительность</p>
          <p className="mt-0.5 text-[12px] font-bold text-[#181d27] tabular-nums">
            {state.hours} ч
          </p>
          <p className="text-[10px] text-[#4b5563] tabular-nums">
            {totals.extraHours > 0
              ? `База 6 ч + продление ${totals.extraHours} ч`
              : 'Базовый пакет 6 часов'}
          </p>
        </div>
      </section>

      {/* Section 1: Venue Rent */}
      <section className="mt-5">
        <h2 className="border-b border-[#e5dfd2] pb-1.5 text-[13px] font-bold text-[#181d27]">
          1. Аренда и закрытие площадки
        </h2>
        <table className="mt-2 w-full border-collapse text-[12px]">
          <tbody>
            <tr className="border-b border-[#f0ece4]">
              <td className="py-1.5 pr-3 text-[#181d27]">
                {formatMeta.title} — базовое закрытие (6 часов)
              </td>
              <td className="py-1.5 text-right font-semibold text-[#181d27] tabular-nums whitespace-nowrap">
                {totals.baseRent.toLocaleString('ru-RU')} ₽
              </td>
            </tr>
            {totals.extraHours > 0 ? (
              <tr className="border-b border-[#f0ece4]">
                <td className="py-1.5 pr-3 text-[#181d27]">
                  Продление мероприятия ({totals.extraHours} ч ×{' '}
                  {BANQUET_EXTENSION_PRICE_PER_HOUR.toLocaleString('ru-RU')} ₽/ч)
                </td>
                <td className="py-1.5 text-right font-semibold text-[#181d27] tabular-nums whitespace-nowrap">
                  {totals.extraRent.toLocaleString('ru-RU')} ₽
                </td>
              </tr>
            ) : null}
            <tr>
              <td className="pt-2 pr-3 font-bold text-[#181d27]">
                Итого по аренде ({state.hours} ч)
              </td>
              <td className="pt-2 text-right font-bold text-[#181d27] tabular-nums whitespace-nowrap">
                {totals.totalRent.toLocaleString('ru-RU')} ₽
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Section 2: Banquet Kitchen */}
      <section className="mt-5">
        <h2 className="border-b border-[#e5dfd2] pb-1.5 text-[13px] font-bold text-[#181d27]">
          2. Кухня Антона Чистякова
        </h2>

        {state.kitchenMode === 'preset' ? (
          <table className="mt-2 w-full border-collapse text-[12px]">
            <tbody>
              <tr className="border-b border-[#f0ece4]">
                <td className="py-1.5 pr-3 text-[#181d27]">
                  <span className="font-semibold">
                    Ориентир «{presetMeta.title}»
                  </span>{' '}
                  <span className="text-[#4b5563]">
                    ({presetMeta.outputPerGuest} · ~
                    {presetMeta.pricePerGuest.toLocaleString('ru-RU')} ₽ ×{' '}
                    {state.guests} гост.)
                  </span>
                  <p className="mt-0.5 text-[11px] text-[#6b7280]">
                    {presetMeta.description}
                  </p>
                </td>
                <td className="py-1.5 text-right align-top font-bold text-[#181d27] tabular-nums whitespace-nowrap">
                  {totals.kitchenCost.toLocaleString('ru-RU')} ₽
                </td>
              </tr>
            </tbody>
          </table>
        ) : totals.selectedLines.length > 0 ? (
          <table className="mt-2 w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="border-b border-[#d4c4a3] text-left text-[10.5px] font-semibold text-[#6b7280]">
                <th className="py-1.5 pr-2 w-7">№</th>
                <th className="py-1.5 pr-2">Блюдо</th>
                <th className="py-1.5 pr-2 whitespace-nowrap">Выход</th>
                <th className="py-1.5 pr-2 text-right whitespace-nowrap">
                  Цена
                </th>
                <th className="py-1.5 pr-2 text-right whitespace-nowrap">
                  Кол-во
                </th>
                <th className="py-1.5 text-right whitespace-nowrap">Сумма</th>
              </tr>
            </thead>
            <tbody>
              {totals.selectedLines.map((line, index) => (
                <tr
                  key={line.item.id}
                  className="banquet-print-row border-b border-[#f0ece4]"
                >
                  <td className="py-1.5 pr-2 text-[#6b7280] tabular-nums">
                    {index + 1}
                  </td>
                  <td className="py-1.5 pr-2 font-medium text-[#181d27]">
                    {line.item.name}
                  </td>
                  <td className="py-1.5 pr-2 text-[#4b5563] whitespace-nowrap">
                    {line.item.weight ?? '—'}
                  </td>
                  <td className="py-1.5 pr-2 text-right text-[#4b5563] tabular-nums whitespace-nowrap">
                    {line.item.price.toLocaleString('ru-RU')} ₽
                  </td>
                  <td className="py-1.5 pr-2 text-right font-medium text-[#181d27] tabular-nums whitespace-nowrap">
                    {line.quantity}
                  </td>
                  <td className="py-1.5 text-right font-semibold text-[#181d27] tabular-nums whitespace-nowrap">
                    {line.lineTotal.toLocaleString('ru-RU')} ₽
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan={4}
                  className="pt-2 pr-2 font-bold text-[#181d27]"
                >
                  Итого по банкетному меню
                </td>
                <td className="pt-2 pr-2 text-right font-bold text-[#181d27] tabular-nums whitespace-nowrap">
                  {totals.customItemsCount} порц.
                </td>
                <td className="pt-2 text-right font-bold text-[#181d27] tabular-nums whitespace-nowrap">
                  {totals.kitchenCost.toLocaleString('ru-RU')} ₽
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <p className="mt-2 text-[11.5px] text-[#4b5563]">
            Блюда банкетного меню не выбраны — состав стола можно согласовать с
            управляющим позднее (без минимального чека по кухне).
          </p>
        )}
      </section>

      {/* Financial Totals Block */}
      <section className="banquet-print-block mt-5 rounded-lg border border-[#9a7432] bg-[#faf7f0] px-4 py-3.5">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <p className="text-[13px] font-bold text-[#181d27]">
              Итого по предварительной смете
            </p>
            <p className="mt-0.5 text-[11px] text-[#4b5563] tabular-nums">
              Ориентир на одного гостя: ~{' '}
              {totals.perGuestCost.toLocaleString('ru-RU')} ₽ / чел.
            </p>
          </div>
          <p className="font-display text-[28px] font-bold leading-none text-[#7d5918] tabular-nums whitespace-nowrap">
            {totals.totalCost.toLocaleString('ru-RU')} ₽
          </p>
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-4 border-t border-[#dfd3bc] pt-2.5 text-[12px]">
          <span className="font-medium text-[#181d27]">
            Предоплата для фиксации даты (50% от стоимости аренды)
          </span>
          <span className="font-bold text-[#181d27] tabular-nums whitespace-nowrap">
            {totals.prepay.toLocaleString('ru-RU')} ₽
          </span>
        </div>
      </section>

      {/* Included & Alcohol Terms */}
      <section className="banquet-print-block mt-5 grid grid-cols-2 gap-4 text-[10.5px] leading-relaxed text-[#374151]">
        <div>
          <h3 className="font-bold text-[#181d27]">
            Включено в стоимость аренды
          </h3>
          <ul className="mt-1.5 space-y-1">
            {BANQUET_INCLUDED_IN_RENT.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-bold text-[#181d27]">
            Напитки, свой алкоголь и опции
          </h3>
          <ul className="mt-1.5 space-y-1">
            {BANQUET_ALCOHOL_AND_OPTIONS.map((line) => (
              <li key={line}>• {line}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Footer */}
      <footer className="banquet-print-block mt-5 border-t border-[#e5dfd2] pt-2.5 text-[10px] leading-relaxed text-[#6b7280]">
        <p>{BANQUET_BOOKING_TERMS}</p>
        <p className="mt-1">
          {LEGAL_INFO} · Для подтверждения даты и бронирования: Евгений,{' '}
          {PHONE_DISPLAY}
        </p>
      </footer>
    </article>
  );
}
