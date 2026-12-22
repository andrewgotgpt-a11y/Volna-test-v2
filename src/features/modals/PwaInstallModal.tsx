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
          <div className="flex items-start gap-3 rounded-xl border border-[var(--status-open)]/30 bg-[var(--status-open-bg)] p-4">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-open)]"
              aria-hidden="true"
            />
            <div className="text-sm text-[var(--ink-primary)]">
              <p className="font-semibold text-[var(--status-open)]">
                Меню уже установлено
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Вы уже открыли «Волна Лаундж» в полноэкранном режиме приложения.
              </p>
            </div>
          </div>
        ) : null}

        {pwa.canNativePrompt ? (
          <div className="space-y-2.5 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center gap-2.5 text-[var(--accent-gold-strong)]">
              <Smartphone
                className="h-5 w-5 shrink-0 text-[var(--accent-gold)]"
                aria-hidden="true"
              />
              <p className="text-sm font-semibold">
                Быстрая установка в 1 нажатие
              </p>
            </div>
            <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
              Иконка «Волна» появится на рабочем столе смартфона — меню откроется
              мгновенно и будет доступно даже без интернета.
            </p>
            <button
              type="button"
              onClick={handleInstallClick}
              className="lounge-gold-cta flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-opacity hover:opacity-95 active:scale-[0.99]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Установить меню на экран</span>
            </button>
          </div>
        ) : null}

        {promptFeedback ? (
          <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-center text-xs text-[var(--accent-gold-strong)]">
            {promptFeedback}
          </p>
        ) : null}

        {/* iOS Safari instructions */}
        <div
          className={`space-y-3 rounded-xl border p-4 ${
            pwa.isIos
              ? 'border-[var(--border-accent)] bg-[var(--bg-surface)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
              Для iPhone (Safari)
            </p>
            {pwa.isIos ? (
              <span className="rounded-md border border-[var(--border-accent)] bg-[var(--bg-accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-gold-strong)]">
                Ваше устройство
              </span>
            ) : null}
          </div>

          <ol className="space-y-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                1
              </span>
              <span className="pt-0.5">
                Нажмите кнопку{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
                  <Share className="inline h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  «Поделиться»
                </span>{' '}
                в нижней панели Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                2
              </span>
              <span className="pt-0.5">
                Пролистайте список вниз и выберите{' '}
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--ink-primary)]">
                  <PlusSquare className="inline h-3.5 w-3.5 text-[var(--accent-gold)]" />
                  «На экран „Домой“»
                </span>
                .
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-elevated)] font-semibold text-[var(--accent-gold-strong)] tabular-nums">
                3
              </span>
              <span className="pt-0.5">
                Нажмите{' '}
                <span className="font-semibold text-[var(--ink-primary)]">
                  «Добавить»
                </span>{' '}
                в правом верхнем углу — ярлык «Волна» появится рядом с приложениями.
              </span>
            </li>
          </ol>
        </div>

        {/* Android manual fallback */}
        {!pwa.isIos && !pwa.canNativePrompt && !pwa.isStandalone ? (
          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-sm font-semibold text-[var(--accent-gold-strong)]">
              Для Android (Chrome / Яндекс Браузер)
            </p>
            <ol className="space-y-2 text-xs leading-relaxed text-[var(--ink-secondary)]">
              <li>1. Нажмите на меню браузера (три точки в углу экрана).</li>
              <li>
                2. Выберите пункт{' '}
                <span className="font-semibold text-[var(--ink-primary)]">
                  «Установить приложение»
                </span>{' '}
                или{' '}
                <span className="font-semibold text-[var(--ink-primary)]">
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
