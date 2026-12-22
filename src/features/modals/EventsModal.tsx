import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
} from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import {
  GOOGLE_MAPS_URL,
  MAP_2GIS_URL,
  VK_HANDLE,
  VK_URL,
  YANDEX_MAPS_URL,
} from '../../config/appConfig';
import type {
  EventsModalTab,
  VenueEvent,
  WeeklyScheduleDay,
} from '../../types/events';

interface EventsModalProps {
  isOpen: boolean;
  initialTab?: EventsModalTab;
  events: readonly VenueEvent[];
  weeklySchedule: readonly WeeklyScheduleDay[];
  todayDayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  onBookTable: () => void;
  onClose: () => void;
}

export function EventsModal({
  isOpen,
  initialTab = 'events',
  events,
  weeklySchedule,
  todayDayIndex,
  onBookTable,
  onClose,
}: EventsModalProps) {
  const [activeTab, setActiveTab] = useState<EventsModalTab>(initialTab);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  return (
    <SheetModal
      isOpen={isOpen}
      title="Афиша и расписание"
      subtitle="События из ВК и стандартный график недели (МСК)"
      maxWidthClass="md:max-w-2xl"
      onClose={onClose}
    >
      <div className="space-y-4">
        {/* Segmented tab switcher */}
        <div
          role="tablist"
          aria-label="Раздел афиши и расписания"
          className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'events'}
            onClick={() => setActiveTab('events')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
              activeTab === 'events'
                ? 'lounge-gold-cta'
                : 'text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            Афиша из ВК{events.length > 0 ? ` (${events.length})` : ''}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'schedule'}
            onClick={() => setActiveTab('schedule')}
            className={`min-h-[42px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm ${
              activeTab === 'schedule'
                ? 'lounge-gold-cta'
                : 'text-[var(--ink-secondary)] hover:text-[var(--accent-gold-strong)]'
            }`}
          >
            Расписание недели
          </button>
        </div>

        {/* Tab 1: Live VK Events */}
        {activeTab === 'events' ? (
          events.length > 0 ? (
            <div className="space-y-3">
              {events.map((event) => {
                const showImage =
                  Boolean(event.imageUrl) && !failedImages[event.id];
                return (
                  <article
                    key={event.id}
                    className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
                  >
                    {showImage ? (
                      <div className="aspect-[16/9] w-full overflow-hidden bg-[var(--bg-elevated)]">
                        <img
                          src={event.imageUrl}
                          alt={event.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [event.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : null}

                    <div className="p-4">
                      <p className="text-xs font-medium text-[var(--accent-gold)] tabular-nums">
                        {event.dateLabel}
                        {event.tag ? ` · ${event.tag}` : ''}
                      </p>

                      <h3 className="font-display mt-1 text-2xl font-bold leading-tight text-[var(--accent-gold-strong)]">
                        {event.title}
                      </h3>

                      <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                        {event.fullText}
                      </p>

                      <div className="mt-3.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={onBookTable}
                          className="lounge-gold-cta inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-95"
                        >
                          <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Забронировать стол</span>
                        </button>

                        <a
                          href={event.vkPostUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
                        >
                          <span>Открыть в ВК</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)] text-[var(--accent-gold)]">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display mt-3 text-2xl font-bold text-[var(--accent-gold-strong)]">
                Свежие анонсы — в нашем ВК
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-muted)] sm:text-sm">
                Все предстоящие тусовки, диджей-сеты и тематические вечера
                публикуются в сообществе {VK_HANDLE} и автоматически появляются
                в этом разделе.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <a
                  href={VK_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="lounge-gold-cta inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold whitespace-nowrap transition-opacity hover:opacity-95 sm:text-sm"
                >
                  <span>Открыть ВК ({VK_HANDLE})</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onBookTable}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] sm:text-sm"
                >
                  <Phone
                    className="h-4 w-4 text-[var(--accent-gold)]"
                    aria-hidden="true"
                  />
                  <span>Забронировать стол</span>
                </button>
              </div>
            </div>
          )
        ) : (
          /* Tab 2: Weekly Schedule (Mon-Sun) */
          <div className="space-y-2">
            {weeklySchedule.map((day) => {
              const isToday = day.dayIndex === todayDayIndex;
              return (
                <div
                  key={day.dayIndex}
                  className={`rounded-xl border px-3.5 py-3 transition-colors ${
                    isToday
                      ? 'border-[var(--border-accent)] bg-[var(--bg-elevated)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-sm font-semibold text-[var(--accent-gold-strong)]">
                        {day.dayLabel}
                      </span>
                      {isToday ? (
                        <span className="text-[11px] font-semibold text-[var(--status-open)]">
                          · Сегодня
                        </span>
                      ) : null}
                      {day.accentTag ? (
                        <span className="text-[11px] text-[var(--accent-gold)]">
                          · {day.accentTag}
                        </span>
                      ) : null}
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[var(--ink-muted)] tabular-nums">
                      {day.hours}
                    </span>
                  </div>

                  <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                    {day.title}
                  </p>
                  {day.description ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-[var(--ink-muted)]">
                      {day.description}
                    </p>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}

        {/* Unified social & maps links hub */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-gold-strong)]">
              <CalendarDays
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Мы на картах и в соцсетях</span>
            </p>
            <button
              type="button"
              onClick={onBookTable}
              className="text-xs font-medium text-[var(--accent-gold)] transition-colors hover:text-[var(--accent-gold-strong)]"
            >
              Забронировать →
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <a
              href={VK_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <MessageCircle
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>ВКонтакте</span>
            </a>

            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <MapPin
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Яндекс Карты</span>
            </a>

            <a
              href={MAP_2GIS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <MapPin
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>2ГИС</span>
            </a>

            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium whitespace-nowrap text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <MapPin
                className="h-3.5 w-3.5 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <span>Google Карты</span>
            </a>
          </div>
        </div>
      </div>
    </SheetModal>
  );
}
