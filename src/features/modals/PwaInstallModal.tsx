import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  PlusSquare,
  Share,
  Smartphone,
} from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import type { PwaInstallState } from '../../hooks/usePWAInstall';

interface PwaInstallModalProps {
  isOpen: boolean;
  pwa: PwaInstallState;
  onClose: () => void;
}

export function PwaInstallModal({
  isOpen,
  pwa,
  onClose,
}: PwaInstallModalProps) {
  const [promptFeedback, setPromptFeedback] = useState<string | null>(null);

  const handleInstallClick = async () => {
    setPromptFeedback(null);
    const outcome = await pwa.triggerNativeInstall();
    if (outcome === 'accepted') {
      setPromptFeedback('Приложение добавлено на экран смартфона!');
    } else if (outcome === 'dismissed') {
      setPromptFeedback(
        'Установку можно запустить повторно в любой момент из раздела «Сервисы».',
      );
    }
  };

  return (
    <SheetModal
      isOpen={isOpen}
      title="Установить на смартфон"
      subtitle="Быстрый доступ к меню и банкетам как в приложении"
      onClose={onClose}
    >
      <div className="space-y-4">
        {pwa.isStandalone ? (
          <div className="flex items-start gap-3 rounded-xl border border-[#34d399]/30 bg-[#34d399]/10 p-4">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[#34d399]"
              aria-hidden="true"
            />
            <div className="text-sm text-white/85">
              <p className="font-semibold text-[#34d399]">
                Меню уже установлено
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Вы уже открыли «Волна Лаундж» в полноэкранном режиме приложения.
              </p>
            </div>
          </div>
        ) : null}

        {pwa.canNativePrompt ? (
          <div className="space-y-2.5 rounded-xl border border-[#c5a059]/35 bg-[#171b22] p-4">
            <div className="flex items-center gap-2.5 text-[#f3e1b9]">
              <Smartphone
                className="h-5 w-5 shrink-0 text-[#c5a059]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold">
                Быстрая установка в 1 нажатие
              </p>
            </div>
            <p className="text-xs leading-relaxed text-white/65">
              Иконка «Волна» появится на рабочем столе смартфона — меню откроется
              мгновенно и без лишних вкладок браузера.
            </p>
            <button
              type="button"
              onClick={handleInstallClick}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Установить меню на экран</span>
            </button>
          </div>
        ) : null}

        {promptFeedback ? (
          <p className="rounded-xl border border-white/[0.08] bg-[#171b22] px-3.5 py-2.5 text-center text-xs text-[#f3e1b9]">
            {promptFeedback}
          </p>
        ) : null}

        {/* iOS Safari instructions */}
        <div
          className={`space-y-3 rounded-xl border p-4 ${
            pwa.isIos
              ? 'border-[#c5a059]/45 bg-[#171b22]'
              : 'border-white/[0.08] bg-[#171b22]/80'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[#f3e1b9]">
              Для iPhone (Safari)
            </p>
            {pwa.isIos ? (
              <span className="rounded-md border border-[#c5a059]/35 bg-[#c5a059]/15 px-2 py-0.5 text-[11px] font-medium text-[#f3e1b9]">
                Ваше устройство
              </span>
            ) : null}
          </div>

          <ol className="space-y-2.5 text-xs leading-relaxed text-white/80">
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] font-semibold text-[#f3e1b9] tabular-nums">
                1
              </span>
              <span className="pt-0.5">
                Нажмите кнопку{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-white">
                  <Share className="inline h-3.5 w-3.5 text-[#c5a059]" />
                  «Поделиться»
                </span>{' '}
                в нижней панели Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] font-semibold text-[#f3e1b9] tabular-nums">
                2
              </span>
              <span className="pt-0.5">
                Пролистайте список вниз и выберите{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-white">
                  <PlusSquare className="inline h-3.5 w-3.5 text-[#c5a059]" />
                  «На экран „Домой“»
                </span>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/[0.07] font-semibold text-[#f3e1b9] tabular-nums">
                3
              </span>
              <span className="pt-0.5">
                Нажмите <span className="font-semibold text-white">«Добавить»</span>{' '}
                в правом верхнем углу — ярлык «Волна» появится рядом с приложениями.
              </span>
            </li>
          </ol>
        </div>

        {/* Android manual fallback */}
        {!pwa.isIos && !pwa.canNativePrompt && !pwa.isStandalone ? (
          <div className="space-y-2.5 rounded-xl border border-white/[0.08] bg-[#171b22]/80 p-4">
            <p className="text-sm font-semibold text-[#f3e1b9]">
              Для Android (Chrome / Яндекс Браузер)
            </p>
            <ol className="space-y-2 text-xs leading-relaxed text-white/75">
              <li>1. Нажмите на меню браузера (три точки в углу экрана).</li>
              <li>
                2. Выберите пункт{' '}
                <span className="font-semibold text-white">
                  «Установить приложение»
                </span>{' '}
                или{' '}
                <span className="font-semibold text-white">
                  «Добавить на главный экран»
                </span>
                .
              </li>
              <li>3. Подтвердите установку — ярлык появится на рабочем столе.</li>
            </ol>
          </div>
        ) : null}
      </div>
    </SheetModal>
  );
}
