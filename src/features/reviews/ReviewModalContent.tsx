import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Send,
  Star,
} from 'lucide-react';
import {
  GOOGLE_MAPS_URL,
  MAP_2GIS_URL,
  YANDEX_MAPS_URL,
} from '../../config/appConfig';
import { submitReview } from '../../services/api';
import { trackMetrikaGoal } from '../../utils/analytics';
import type {
  LegalModalType,
  ReviewCriterion,
  VkAppModule,
} from '../../types/app';

const REVIEW_CRITERIA: readonly ReviewCriterion[] = [
  'Кухня',
  'Кальян',
  'Бар',
  'Обслуживание',
  'Атмосфера',
  'Чистота',
] as const;

const RATING_LABELS: Record<number, string> = {
  1: 'Очень плохо',
  2: 'Есть серьёзные замечания',
  3: 'Нормально, но можно лучше',
  4: 'Хорошо, но есть нюансы',
  5: 'Отлично! Всё понравилось',
};

interface ReviewModalContentProps {
  vkModule?: VkAppModule;
  onOpenLegalModal: (type: Exclude<LegalModalType, null>) => void;
  onClose: () => void;
}

function generateReviewId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#RV-${num}`;
}

function formatMoscowDateTime(date: Date): string {
  const formatted = new Intl.DateTimeFormat('ru-RU', {
    timeZone: 'Europe/Moscow',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
  return `${formatted} МСК`;
}

export function ReviewModalContent({
  vkModule = 'web',
  onOpenLegalModal,
  onClose,
}: ReviewModalContentProps) {
  const [rating, setRating] = useState<number>(0);
  const [selectedCriteria, setSelectedCriteria] = useState<ReviewCriterion[]>(
    [],
  );
  const [comment, setComment] = useState('');
  const [contact, setContact] = useState('');
  const [consent152fz, setConsent152fz] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleCriterion = (criterion: ReviewCriterion) => {
    setSelectedCriteria((prev) =>
      prev.includes(criterion)
        ? prev.filter((item) => item !== criterion)
        : [...prev, criterion],
    );
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    if (rating < 1 || rating > 4) {
      setErrorMsg('Выберите оценку от 1 до 4 звёзд.');
      return;
    }

    if (selectedCriteria.length === 0 && !comment.trim()) {
      setErrorMsg('Отметьте хотя бы один пункт или напишите короткий комментарий.');
      return;
    }

    if (!consent152fz) {
      setErrorMsg('Подтвердите согласие на обработку персональных данных (152-ФЗ).');
      return;
    }

    const now = new Date();
    const reviewId = generateReviewId();
    const sourceLabel =
      vkModule === 'vk-banquet'
        ? 'VK Mini App (Банкеты)'
        : vkModule === 'vk-menu'
          ? 'VK Mini App (Меню)'
          : 'Сайт волна-лаундж.рф';

    setSubmitting(true);
    try {
      const result = await submitReview({
        type: 'review',
        reviewId,
        rating,
        ratingLabel: RATING_LABELS[rating] ?? `${rating} из 5`,
        criteria: selectedCriteria,
        comment: comment.trim(),
        contact: contact.trim(),
        consent152fz: true,
        source: vkModule,
        sourceLabel,
        moscowTime: formatMoscowDateTime(now),
        createdAt: now.toISOString(),
      });

      if (!result.ok) {
        setErrorMsg(
          result.deliveryMode === 'offline'
            ? 'Нет подключения к интернету. Как только связь восстановится, нажмите «Отправить» ещё раз.'
            : 'Не удалось отправить сообщение. Проверьте соединение и попробуйте ещё раз.',
        );
        return;
      }

      trackMetrikaGoal('review_submit', { rating });
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[var(--status-open)]/35 bg-[var(--status-open-bg)]">
          <CheckCircle2
            className="h-7 w-7 text-[var(--status-open)]"
            aria-hidden="true"
          />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display text-2xl font-bold text-[var(--accent-gold-strong)]">
            Спасибо за обратную связь
          </h3>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            Ваш отзыв передан напрямую управляющему «Волна Лаундж». Мы внимательно
            разберёмся в ситуации и сделаем всё, чтобы следующий визит прошёл
            идеально.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="lounge-gold-cta min-h-[46px] w-full rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          Вернуться в меню
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Promo header + star picker */}
      <div className="rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4 text-center">
        <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
          Как вам визит в «Волна Лаундж»?
        </p>
        <p className="mt-1 text-xs text-[var(--ink-muted)]">
          Дарим скидку −10% за отзыв на картах — оцените впечатления от 1 до 5
        </p>

        <div
          className="mt-3.5 flex items-center justify-center gap-1.5"
          role="radiogroup"
          aria-label="Оценка от 1 до 5 звёзд"
        >
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= rating;
            return (
              <button
                key={star}
                type="button"
                role="radio"
                aria-checked={rating === star}
                aria-label={`Оценка ${star} из 5`}
                onClick={() => {
                  setRating(star);
                  setErrorMsg(null);
                }}
                className={`flex h-12 w-12 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                  active
                    ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--ink-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--ink-secondary)]'
                }`}
              >
                <Star
                  className={`h-6 w-6 ${active ? 'fill-[var(--accent-gold)] text-[var(--accent-gold)]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {rating > 0 ? (
          <p className="mt-2.5 text-xs font-medium text-[var(--accent-gold-strong)]">
            {RATING_LABELS[rating]}
          </p>
        ) : (
          <p className="mt-2.5 text-xs text-[var(--ink-muted)]">
            Нажмите на звёзды, чтобы выбрать оценку
          </p>
        )}
      </div>

      {/* 5 stars -> Map review links */}
      {rating === 5 ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-[var(--status-open)]/30 bg-[var(--status-open-bg)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
            <p className="font-semibold text-[var(--status-open)]">
              Благодарим за высокую оценку!
            </p>
            <p className="mt-1">
              Оставьте короткий отзыв на любой удобной площадке и покажите
              опубликованный отзыв официанту до расчёта, чтобы получить скидку{' '}
              <span className="font-semibold text-[var(--accent-gold-strong)]">
                −10%
              </span>
              .
            </p>
          </div>

          <div className="space-y-2">
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="lounge-gold-cta flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Оставить отзыв на Яндекс Картах</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>

            <a
              href={MAP_2GIS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--accent-gold-strong)] transition-colors hover:border-[var(--accent-gold)] hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Оставить отзыв в 2ГИС</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
            </a>

            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
                  aria-hidden="true"
                />
                <span>Оставить отзыв в Google Картах</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[var(--ink-muted)]"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="text-center text-xs text-[var(--ink-muted)]">
            Условия применения скидки уточняйте у официанта.
          </p>
        </div>
      ) : null}

      {/* 1-4 stars -> Direct manager feedback form */}
      {rating >= 1 && rating <= 4 ? (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Нам важно стать лучше. Напишите напрямую управляющему — сообщение
            уйдёт моментально, и мы разберёмся.
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Что именно можно улучшить?
            </p>
            <div className="flex flex-wrap gap-2">
              {REVIEW_CRITERIA.map((criterion) => {
                const isSelected = selectedCriteria.includes(criterion);
                return (
                  <button
                    key={criterion}
                    type="button"
                    onClick={() => toggleCriterion(criterion)}
                    className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-gold)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {criterion}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="review-comment"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Комментарий
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Расскажите подробнее, что пошло не так..."
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="review-contact"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Номер стола или контакт (по желанию)
            </label>
            <input
              id="review-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Например: стол 4 или +7 (900) ..."
              className="min-h-[46px] w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-base text-[var(--ink-primary)] placeholder:text-[var(--ink-subtle)] focus:border-[var(--accent-gold)] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
            <input
              type="checkbox"
              checked={consent152fz}
              onChange={(e) => {
                setConsent152fz(e.target.checked);
                setErrorMsg(null);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--accent-gold)]"
            />
            <span className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Согласен(на) на обработку персональных данных в соответствии с{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalModal('consent');
                }}
                className="font-medium text-[var(--accent-gold-strong)] underline decoration-[var(--accent-gold)]/50 underline-offset-2 hover:text-[var(--ink-primary)]"
              >
                152-ФЗ
              </button>
              .
            </span>
          </label>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-lg border border-[var(--status-closed)]/35 bg-[var(--status-closed-bg)] px-3 py-2 text-xs text-[var(--status-closed)]"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="lounge-gold-cta flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Отправляем управляющему...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>Отправить управляющему</span>
              </>
            )}
          </button>
        </form>
      ) : null}
    </div>
  );
}
