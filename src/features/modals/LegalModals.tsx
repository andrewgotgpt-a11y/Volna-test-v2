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
        <div className="space-y-3.5 text-xs leading-relaxed text-white/75">
          <div className="rounded-xl border border-white/[0.08] bg-[#171b22] p-3.5 text-white/85">
            <p className="font-semibold text-[#f3e1b9]">Оператор данных</p>
            <p className="mt-1">{LEGAL_INFO}</p>
            <p className="mt-0.5 text-white/60">
              Адрес заведения: г. {CITY_NAME}, {ADDRESS} ({VENUE_NAME}, 18+)
            </p>
          </div>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
              1. Общие положения
            </h3>
            <p>
              Настоящая Политика определяет порядок обработки и защиты
              персональных данных гостей онлайн-меню «Волна Лаундж» согласно
              Федеральному закону от 27.07.2006 № 152-ФЗ «О персональных данных».
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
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
            <h3 className="text-sm font-semibold text-white">
              3. Цели обработки и хранение
            </h3>
            <p>
              Данные используются исключительно для связи с гостем по банкетной
              заявке, подтверждения даты и улучшения качества обслуживания.
              Содержимое блокнота заказа, сметы, рекорда мини-игры и выбора
              cookie хранится локально на устройстве гостя (localStorage) и не
              передаётся третьим лицам без отправки заявки.
            </p>
          </section>

          <section className="space-y-1">
            <h3 className="text-sm font-semibold text-white">
              4. Права субъекта ПДн
            </h3>
            <p>
              Гость вправе запросить уточнение, блокирование или удаление своих
              персональных данных, направив обращение на электронную почту{' '}
              <a
                href="mailto:canopy@mail.ru"
                className="text-[#f3e1b9] underline decoration-[#c5a059]/50 underline-offset-2"
              >
                canopy@mail.ru
              </a>
              .
            </p>
          </section>
        </div>
      ) : null}

      {activeModal === 'consent' ? (
        <div className="space-y-3.5 text-xs leading-relaxed text-white/75">
          <div className="flex items-start gap-2.5 rounded-xl border border-[#c5a059]/30 bg-[#171b22] p-3.5">
            <ShieldCheck
              className="mt-0.5 h-5 w-5 shrink-0 text-[#c5a059]"
              aria-hidden="true"
            />
            <p className="text-white/85">
              Подтверждая согласие в форме заявки на банкет или обратной связи,
              вы действуете свободно, своей волей и в своём интересе, а также
              подтверждаете достижение возраста 18 лет.
            </p>
          </div>

          <p>
            Я даю согласие оператору —{' '}
            <span className="font-medium text-white">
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
              className="text-[#f3e1b9] underline decoration-[#c5a059]/50 underline-offset-2"
            >
              canopy@mail.ru
            </a>
            .
          </p>
        </div>
      ) : null}

      {activeModal === 'cookies' ? (
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-white/70">
            Мы используем локальное хранилище браузера и технические cookie для
            удобной работы онлайн-меню «Волна Лаундж».
          </p>

          <div className="space-y-2.5">
            {/* Essential */}
            <div className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#171b22] p-3.5">
              <div>
                <p className="text-sm font-semibold text-white">
                  Обязательные (технические)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/55">
                  Сохраняют ваш блокнот заказа, банкетную смету, настройки
                  cookie и рекорд мини-игры на устройстве.
                </p>
              </div>
              <span className="shrink-0 rounded-lg border border-[#34d399]/35 bg-[#34d399]/10 px-2.5 py-1 text-[11px] font-semibold text-[#34d399]">
                Всегда вкл.
              </span>
            </div>

            {/* Optional / preferences & analytics */}
            <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#171b22] p-3.5">
              <div>
                <p className="text-sm font-semibold text-white">
                  Аналитика и улучшение сервиса
                </p>
                <p className="mt-1 text-xs leading-relaxed text-white/55">
                  Помогают оценивать популярность разделов меню и ускорять
                  работу приложения.
                </p>
              </div>
              <input
                type="checkbox"
                checked={analyticsEnabled}
                onChange={(e) => setAnalyticsEnabled(e.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[#c5a059]"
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
              className="min-h-[46px] rounded-xl border border-white/[0.12] bg-[#171b22] px-4 text-sm font-medium text-white/85 transition-colors hover:border-white/25 hover:text-white"
            >
              Только нужные
            </button>

            <button
              type="button"
              onClick={() => {
                onSaveCookieChoice(analyticsEnabled ? 'all' : 'essential');
                onClose();
              }}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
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
