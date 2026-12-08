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
          'Не удалось отправить сообщение. Проверьте соединение и попробуйте ещё раз.',
        );
        return;
      }

      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-4 py-2 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-[#34d399]/35 bg-[#34d399]/10">
          <CheckCircle2 className="h-7 w-7 text-[#34d399]" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-display text-2xl font-bold text-[#f3e1b9]">
            Спасибо за обратную связь
          </h3>
          <p className="text-sm leading-relaxed text-white/70">
            Ваш отзыв передан напрямую управляющему «Волна Лаундж». Мы внимательно
            разберёмся в ситуации и сделаем всё, чтобы следующий визит прошёл
            идеально.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[46px] w-full rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
        >
          Вернуться в меню
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Promo header + star picker */}
      <div className="rounded-xl border border-[#c5a059]/30 bg-[#171b22] p-4 text-center">
        <p className="text-sm font-semibold text-[#f3e1b9]">
          Как вам визит в «Волна Лаундж»?
        </p>
        <p className="mt-1 text-xs text-white/60">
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
                    ? 'border-[#c5a059]/60 bg-[#c5a059]/15 text-[#f3e1b9]'
                    : 'border-white/[0.08] bg-[#1c212b] text-white/30 hover:border-white/20 hover:text-white/60'
                }`}
              >
                <Star
                  className={`h-6 w-6 ${active ? 'fill-[#c5a059] text-[#c5a059]' : ''}`}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>

        {rating > 0 ? (
          <p className="mt-2.5 text-xs font-medium text-[#f3e1b9]">
            {RATING_LABELS[rating]}
          </p>
        ) : (
          <p className="mt-2.5 text-xs text-white/45">
            Нажмите на звёзды, чтобы выбрать оценку
          </p>
        )}
      </div>

      {/* 5 stars -> Map review links */}
      {rating === 5 ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-[#34d399]/25 bg-[#34d399]/[0.07] p-3.5 text-xs leading-relaxed text-white/80">
            <p className="font-semibold text-[#34d399]">
              Благодарим за высокую оценку!
            </p>
            <p className="mt-1">
              Оставьте короткий отзыв на любой удобной площадке и покажите
              опубликованный отзыв официанту до расчёта, чтобы получить скидку{' '}
              <span className="font-semibold text-[#f3e1b9]">−10%</span>.
            </p>
          </div>

          <div className="space-y-2">
            <a
              href={YANDEX_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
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
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-[#c5a059]/35 bg-[#171b22] px-4 text-sm font-medium text-[#f3e1b9] transition-colors hover:border-[#c5a059]/60 hover:bg-white/[0.04]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>Оставить отзыв в 2ГИС</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
            </a>

            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-between rounded-xl border border-white/[0.1] bg-[#171b22] px-4 text-sm font-medium text-white/90 transition-colors hover:border-[#c5a059]/40 hover:text-[#f3e1b9]"
            >
              <span className="flex items-center gap-2.5">
                <MapPin
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>Оставить отзыв в Google Картах</span>
              </span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-white/50"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="text-center text-xs text-white/45">
            Условия применения скидки уточняйте у официанта.
          </p>
        </div>
      ) : null}

      {/* 1-4 stars -> Direct manager feedback form */}
      {rating >= 1 && rating <= 4 ? (
        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          <div className="rounded-xl border border-white/[0.08] bg-[#171b22]/80 px-3.5 py-2.5 text-xs leading-relaxed text-white/70">
            Нам важно стать лучше. Напишите напрямую управляющему — сообщение
            уйдёт моментально, и мы разберёмся.
          </div>

          <div className="space-y-2">
            <p className="text-xs font-medium text-white/65">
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
                        ? 'border-[#c5a059] bg-[#c5a059]/20 text-[#f3e1b9]'
                        : 'border-white/[0.1] bg-[#171b22] text-white/75 hover:border-white/25'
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
              className="block text-xs font-medium text-white/65"
            >
              Комментарий
            </label>
            <textarea
              id="review-comment"
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Расскажите подробнее, что пошло не так..."
              className="w-full rounded-xl border border-white/[0.12] bg-[#171b22] px-3.5 py-2.5 text-base text-white placeholder:text-white/35 focus:border-[#c5a059] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="review-contact"
              className="block text-xs font-medium text-white/65"
            >
              Номер стола или контакт (по желанию)
            </label>
            <input
              id="review-contact"
              type="text"
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              placeholder="Например: стол 4 или +7 (900) ..."
              className="min-h-[46px] w-full rounded-xl border border-white/[0.12] bg-[#171b22] px-3.5 text-base text-white placeholder:text-white/35 focus:border-[#c5a059] focus:outline-none"
            />
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#171b22]/70 p-3">
            <input
              type="checkbox"
              checked={consent152fz}
              onChange={(e) => {
                setConsent152fz(e.target.checked);
                setErrorMsg(null);
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#c5a059]"
            />
            <span className="text-xs leading-relaxed text-white/65">
              Согласен(на) на обработку персональных данных в соответствии с{' '}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  onOpenLegalModal('consent');
                }}
                className="text-[#f3e1b9] underline decoration-[#c5a059]/50 underline-offset-2 hover:text-white"
              >
                152-ФЗ
              </button>
              .
            </span>
          </label>

          {errorMsg ? (
            <p
              role="alert"
              className="rounded-lg border border-[#f87171]/35 bg-[#f87171]/10 px-3 py-2 text-xs text-[#f87171]"
            >
              {errorMsg}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99] disabled:opacity-60"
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
