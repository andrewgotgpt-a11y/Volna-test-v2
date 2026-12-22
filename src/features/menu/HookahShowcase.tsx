import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Plus,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  getDailyMixIndex,
  HOOKAH_BUILDER_TARIFFS,
  HOOKAH_DAILY_MIXES,
  HOOKAH_FLAVOR_PROFILES,
  HOOKAH_STRENGTHS,
} from '../../data/hookah';
import type { HookahStrength } from '../../types/menu';
import type { HallCartApi } from '../cart/useHallCart';

interface HookahShowcaseProps {
  cart: HallCartApi;
  isDaytimeHookahTariff: boolean;
  isItemStopped?: (name: string) => boolean;
}

export function HookahShowcase({
  cart,
  isDaytimeHookahTariff,
  isItemStopped,
}: HookahShowcaseProps) {
  const defaultTariffId = isDaytimeHookahTariff
    ? HOOKAH_BUILDER_TARIFFS[0].id
    : HOOKAH_BUILDER_TARIFFS[1].id;

  const initialDailyIndex = useMemo(() => getDailyMixIndex(), []);
  const [mixIndex, setMixIndex] = useState<number>(initialDailyIndex);
  const [mixTariffId, setMixTariffId] = useState<string>(defaultTariffId);
  const mixTariffTouchedRef = useRef(false);
  const [mixAddedFeedback, setMixAddedFeedback] = useState(false);

  const [builderOpen, setBuilderOpen] = useState(false);
  const [strength, setStrength] = useState<HookahStrength>('Средняя');
  const [selectedProfiles, setSelectedProfiles] = useState<string[]>([
    'Ягодный',
    'Свежий / Мята',
  ]);
  const [builderTariffId, setBuilderTariffId] =
    useState<string>(defaultTariffId);
  const builderTariffTouchedRef = useRef(false);
  const [builderAddedFeedback, setBuilderAddedFeedback] = useState(false);

  useEffect(() => {
    if (!mixTariffTouchedRef.current) {
      setMixTariffId(defaultTariffId);
    }
    if (!builderTariffTouchedRef.current) {
      setBuilderTariffId(defaultTariffId);
    }
  }, [defaultTariffId]);

  const currentMix = HOOKAH_DAILY_MIXES[mixIndex] ?? HOOKAH_DAILY_MIXES[0];
  const isTodayDefaultMix = mixIndex === initialDailyIndex;
  const isCurrentMixStopped = Boolean(isItemStopped?.(currentMix.name));

  const activeMixTariff =
    HOOKAH_BUILDER_TARIFFS.find((t) => t.id === mixTariffId) ??
    (isDaytimeHookahTariff
      ? HOOKAH_BUILDER_TARIFFS[0]
      : HOOKAH_BUILDER_TARIFFS[1]);

  const activeBuilderTariff =
    HOOKAH_BUILDER_TARIFFS.find((t) => t.id === builderTariffId) ??
    (isDaytimeHookahTariff
      ? HOOKAH_BUILDER_TARIFFS[0]
      : HOOKAH_BUILDER_TARIFFS[1]);

  const handleNextMix = () => {
    setMixIndex((prev) => (prev + 1) % HOOKAH_DAILY_MIXES.length);
  };

  const handlePrevMix = () => {
    setMixIndex(
      (prev) =>
        (prev - 1 + HOOKAH_DAILY_MIXES.length) % HOOKAH_DAILY_MIXES.length,
    );
  };

  const handleAddDailyMix = () => {
    if (isCurrentMixStopped) {
      return;
    }
    cart.addCustomItem({
      key: `hookah-mix::${currentMix.id}::${activeMixTariff.id}`,
      itemId: `hookah-mix-${currentMix.id}`,
      name: `Микс «${currentMix.name}»`,
      variantLabel: activeMixTariff.label,
      note: `${currentMix.strength} · ${currentMix.flavors}`,
      price: activeMixTariff.price,
      sectionId: 'hookah',
    });
    setMixAddedFeedback(true);
    window.setTimeout(() => setMixAddedFeedback(false), 1800);
  };

  const toggleProfile = (profile: string) => {
    setSelectedProfiles((prev) => {
      if (prev.includes(profile)) {
        if (prev.length === 1) {
          return prev;
        }
        return prev.filter((p) => p !== profile);
      }
      if (prev.length >= 2) {
        return [prev[1], profile];
      }
      return [...prev, profile];
    });
  };

  const handleAddCustomBuild = () => {
    const profileText = selectedProfiles.join(' + ');
    const key = `hookah-custom::${strength}::${profileText}::${activeBuilderTariff.id}`;
    cart.addCustomItem({
      key,
      itemId: 'hookah-custom-build',
      name: `Кальян по вкусу (${strength})`,
      variantLabel: activeBuilderTariff.label,
      note: profileText,
      price: activeBuilderTariff.price,
      sectionId: 'hookah',
    });
    setBuilderAddedFeedback(true);
    window.setTimeout(() => setBuilderAddedFeedback(false), 1800);
  };

  return (
    <div className="mb-4 space-y-3">
      {isDaytimeHookahTariff ? (
        <div className="flex items-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-3.5 py-2 text-xs font-medium text-[var(--accent-gold-strong)]">
          <Clock
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
            aria-hidden="true"
          />
          <span>
            Сейчас действует дневной тариф будней до 18:00 МСК — классика от{' '}
            <strong className="tabular-nums">800 ₽</strong> (выбран
            автоматически)
          </span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Mix of the Day Card (14 master builds rotation) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)]">
                <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isTodayDefaultMix
                    ? 'Микс дня от мастеров'
                    : 'Авторская сборка'}
                </span>
                <span className="text-[var(--ink-subtle)]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[var(--ink-muted)] tabular-nums">
                  {mixIndex + 1} / {HOOKAH_DAILY_MIXES.length}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMix}
                  aria-label="Предыдущий микс"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleNextMix}
                  aria-label="Другой микс"
                  className="flex h-9 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="whitespace-nowrap">Другой</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <h4 className="font-display mt-2.5 text-2xl font-bold text-[var(--accent-gold-strong)]">
              {currentMix.name}
            </h4>

            <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
              {currentMix.flavors}
            </p>

            <p className="mt-1 text-xs text-[var(--ink-muted)]">
              Крепость: {currentMix.strength} · Профиль: {currentMix.profile}
            </p>

            {currentMix.masterNote ? (
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                {currentMix.masterNote}
              </p>
            ) : null}
          </div>

          <div className="mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-center">
            <select
              aria-label="Тариф для микса дня"
              value={mixTariffId}
              onChange={(event) => {
                mixTariffTouchedRef.current = true;
                setMixTariffId(event.target.value);
              }}
              className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
            >
              {HOOKAH_BUILDER_TARIFFS.map((tariff) => (
                <option key={tariff.id} value={tariff.id}>
                  {tariff.shortLabel} — {tariff.price} ₽
                </option>
              ))}
            </select>

            {isCurrentMixStopped ? (
              <span className="flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-[color-mix(in_srgb,var(--status-closed)_35%,transparent)] bg-[var(--status-closed-bg)] px-4 text-xs font-semibold text-[var(--status-closed)]">
                Нет в наличии
              </span>
            ) : (
              <button
                type="button"
                onClick={handleAddDailyMix}
                className="lounge-gold-cta flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.98]"
              >
                {mixAddedFeedback ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Добавлено</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span className="tabular-nums">
                      В выбор · {activeMixTariff.price} ₽
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Taste Mini-Builder Card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-gold)]">
                <SlidersHorizontal
                  className="h-3.5 w-3.5 shrink-0"
                  aria-hidden="true"
                />
                <span>Мини-конструктор вкуса</span>
              </div>

              <button
                type="button"
                onClick={() => setBuilderOpen((open) => !open)}
                className="flex min-h-[36px] items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)] lg:hidden"
              >
                {builderOpen ? 'Свернуть' : 'Собрать вкус'}
              </button>
            </div>

            <h4 className="font-display mt-2 text-2xl font-bold text-[var(--accent-gold-strong)]">
              Соберите свою чашу
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Выберите крепость, до 2 вкусовых направлений и тариф — сборка
              сразу попадёт в блокнот заказа для мастера.
            </p>

            <div
              className={`mt-3.5 space-y-3 ${builderOpen ? 'block' : 'hidden lg:block'}`}
            >
              {/* Strength */}
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  Крепость
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {HOOKAH_STRENGTHS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setStrength(item)}
                      className={`min-h-[40px] rounded-xl border px-2 text-xs font-medium transition-colors ${
                        strength === item
                          ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Flavor profiles (up to 2) */}
              <div>
                <p className="mb-1.5 text-[11px] font-medium text-[var(--ink-muted)]">
                  Направление вкуса (1–2 ноты)
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {HOOKAH_FLAVOR_PROFILES.map((profile) => {
                    const selected = selectedProfiles.includes(profile);
                    return (
                      <button
                        key={profile}
                        type="button"
                        onClick={() => toggleProfile(profile)}
                        className={`min-h-[38px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                        }`}
                      >
                        {profile}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div
            className={`mt-4 flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3 sm:flex-row sm:items-center ${
              builderOpen ? 'flex' : 'hidden lg:flex'
            }`}
          >
            <select
              aria-label="Тариф для конструктора вкуса"
              value={builderTariffId}
              onChange={(event) => {
                builderTariffTouchedRef.current = true;
                setBuilderTariffId(event.target.value);
              }}
              className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-3 text-[var(--ink-primary)] focus:border-[var(--border-accent)] focus:outline-none"
            >
              {HOOKAH_BUILDER_TARIFFS.map((tariff) => (
                <option key={tariff.id} value={tariff.id}>
                  {tariff.shortLabel} — {tariff.price} ₽
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleAddCustomBuild}
              className="lounge-gold-cta flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.98]"
            >
              {builderAddedFeedback ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Добавлено</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span className="tabular-nums">
                    В выбор · {activeBuilderTariff.price} ₽
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
