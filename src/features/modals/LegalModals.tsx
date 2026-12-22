import { useEffect, useState } from 'react';
import { Check, ShieldCheck } from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import {
  ADDRESS,
  CITY_NAME,
  LEGAL_INFO,
  VENUE_NAME,
} from '../../config/appConfig';
import type { CookieConsentChoice, LegalModalType } from '../../types/app';

interface LegalModalsProps {
  activeModal: LegalModalType;
  cookieChoice: CookieConsentChoice | null;
  onSaveCookieChoice: (choice: CookieConsentChoice) => void;
  onClose: () => void;
}

const MODAL_META: Record<
  Exclude<LegalModalType, null>,
  { title: string; subtitle: string }
> = {
  privacy: {
    title: 'Политика обработки ПДн',
    subtitle: 'В соответствии с Федеральным законом № 152-ФЗ',
  },
  consent: {
    title: 'Согласие на обработку ПДн',
    subtitle: 'Условия передачи данных в формах «Волна Лаундж»',
  },
  cookies: {
    title: 'Настройки cookie',
    subtitle: 'Управление локальным хранилищем и файлами cookie',
  },
};

export function LegalModals({
  activeModal,
  cookieChoice,
  onSaveCookieChoice,
  onClose,
}: LegalModalsProps) {
  const [analyticsEnabled, setAnalyticsEnabled] = useState(
    cookieChoice === 'all',
  );

  useEffect(() => {
    if (activeModal === 'cookies') {
      setAnalyticsEnabled(cookieChoice === 'all');
    }
  }, [activeModal, cookieChoice]);

  if (!activeModal) {
    return null;
  }

  const meta = MODAL_META[activeModal];

  return (
    <SheetModal
      isOpen={true}
      title={meta.title}
      subtitle={meta.subtitle}
      maxWidthClass="md:max-w-lg"
      onClose={onClose}
    >
      {activeModal === 'privacy' ? (
        <div className="space-y-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 text-[var(--ink-primary)]">
            <p className="font-semibold text-[var(--accent-gold-strong)]">
              Оператор данных
            </p>
            <p className="mt-1">{LEGAL_INFO}</p>
            <p className="mt-0.5 text-[var(--ink-muted)]">
              Адрес заведения: г. {CITY_NAME}, {ADDRESS} ({VENUE_NAME}, 18+)
            </p>
          </div>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              1. Общие положения
            </h3>
            <p>
              Настоящая Политика определяет порядок обработки и защиты
              персональных данных гостей онлайн-меню «Волна Лаундж» согласно
              Федеральному закону от 27.07.2006 № 152-ФЗ «О персональных данных».
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              2. Какие данные обрабатываются
            </h3>
            <p>
              Данные передаются только по инициативе гостя при заполнении заявки
              на расчёт банкета или формы обратной связи управляющему: имя,
              контактный телефон или аккаунт Telegram, номер стола и текст
              комментария/пожеланий.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              3. Цели обработки и хранение
            </h3>
            <p>
              Данные используются исключительно для связи с гостем по банкетной
              заявке, подтверждения даты и улучшения качества обслуживания.
              Содержимое блокнота заказа, сметы, черновик анкеты мероприятия,
              рекорд мини-игры и выбор cookie хранятся локально на устройстве
              гостя (localStorage) и не передаются третьим лицам без отправки
              заявки.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
              4. Права субъекта ПДн
            </h3>
            <p>
              Гость вправе запросить уточнение, блокирование или удаление своих
              персональных данных, направив обращение на электронную почту{' '}
              <a
                href="mailto:canopy@mail.ru"
                className="font-medium text-[var(--accent-gold-strong)] underline decoration-[var(--accent-gold)]/50 underline-offset-2"
              >
                canopy@mail.ru
              </a>
              .
            </p>
          </section>
        </div>
      ) : null}

      {activeModal === 'consent' ? (
        <div className="space-y-3.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
          <div className="flex items-start gap-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-3.5">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-gold)]"
              aria-hidden="true"
            />
            <p className="text-[var(--ink-primary)]">
              Подтверждая согласие в форме заявки на банкет или обратной связи,
              вы действуете свободно, своей волей и в своём интересе, а также
              подтверждаете достижение возраста 18 лет.
            </p>
          </div>

          <p>
            Я даю согласие оператору —{' '}
            <span className="font-semibold text-[var(--ink-primary)]">
              ИП Куропаткин Олег Николаевич (ОГРНИП 318352500005532)
            </span>{' '}
            — на обработку предоставленных мной персональных данных (имя, номер
            телефона или логин Telegram, номер стола, текст комментария и
            параметры банкетного запроса) с использованием средств автоматизации
            и без их использования.
          </p>

          <p>
            Обработка включает сбор, запись, систематизацию, хранение, уточнение,
            использование для обратной связи и удаление данных по достижении
            целей обработки.
          </p>

          <p>
            Согласие действует до момента достижения целей обработки либо до его
            отзыва путём направления письменного уведомления на адрес{' '}
            <a
              href="mailto:canopy@mail.ru"
              className="font-medium text-[var(--accent-gold-strong)] underline decoration-[var(--accent-gold)]/50 underline-offset-2"
            >
              canopy@mail.ru
            </a>
            .
          </p>
        </div>
      ) : null}

      {activeModal === 'cookies' ? (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
            Мы используем локальное хранилище браузера и технические cookie для
            удобной работы онлайн-меню «Волна Лаундж».
          </p>

          <div className="space-y-2.5">
            {/* Essential */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Обязательные (технические)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  Сохраняют ваш блокнот заказа, банкетную смету, черновик анкеты
                  мероприятия, настройки cookie и рекорд мини-игры на устройстве.
                </p>
              </div>
              <span className="shrink-0 rounded-lg border border-[var(--status-open)]/35 bg-[var(--status-open-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--status-open)]">
                Всегда вкл.
              </span>
            </div>

            {/* Optional / preferences & analytics */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Аналитика и улучшение сервиса
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  Помогают оценивать популярность разделов меню и ускорять
                  работу приложения.
                </p>
              </div>
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--accent-gold)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onSaveCookieChoice('essential');
                onClose();
              }}
              className="min-h-[46px] rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--accent-gold)]"
            >
              Только нужные
            </button>

            <button
              type="button"
              onClick={() => {
                onSaveCookieChoice(analyticsEnabled ? 'all' : 'essential');
                onClose();
              }}
              className="lounge-gold-cta flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
            >
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Сохранить выбор</span>
            </button>
          </div>
        </div>
      ) : null}
    </SheetModal>
  );
}
