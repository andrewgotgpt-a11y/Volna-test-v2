import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  MessageCircle,
  Phone,
  Send,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { SheetModal } from '../../components/SheetModal';
import {
  PHONE_DISPLAY,
  PHONE_TEL,
  TG_MANAGER,
  VK_MANAGER,
} from '../../config/appConfig';
import { BANQUET_FORMATS, BANQUET_PRESETS } from '../../data/banquetMenu';
import { submitBanquetLead } from '../../services/api';
import type { VkAppModule } from '../../types/app';
import type { BanquetLeadPayload } from '../../types/banquet';
import { copyTextToClipboard } from '../../utils/clipboard';
import { formatRuDate, type BanquetApi } from './useBanquetState';

interface BanquetLeadModalProps {
  isOpen: boolean;
  banquet: BanquetApi;
  defaultGuestName?: string;
  vkModule?: VkAppModule;
  isVkApp?: boolean;
  shareCopied?: boolean;
  onShareClick?: () => void;
  onClose: () => void;
}

function generateEstimateCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#WL-${num}`;
}

export function BanquetLeadModal({
  isOpen,
  banquet,
  defaultGuestName = '',
  vkModule = 'web',
  isVkApp = false,
  shareCopied = false,
  onShareClick,
  onClose,
}: BanquetLeadModalProps) {
  const [code, setCode] = useState<string>(() => generateEstimateCode());
  const [name, setName] = useState(defaultGuestName);
  const [contact, setContact] = useState('');
  const [wishes, setWishes] = useState('');
  const [consent152fz, setConsent152fz] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const userEditedNameRef = useRef(false);

  // Sync VK profile name into input if guest hasn't manually edited it yet
  useEffect(() => {
    if (defaultGuestName && !userEditedNameRef.current) {
      setName((current) => (current.trim().length === 0 ? defaultGuestName : current));
    }
  }, [defaultGuestName]);

  // Fresh code and reset submission state each time modal opens
  useEffect(() => {
    if (isOpen) {
      setCode(generateEstimateCode());
      setSubmitted(false);
      setCopied(false);
      setValidationError(null);
      if (defaultGuestName && !userEditedNameRef.current) {
        setName((current) => (current.trim().length === 0 ? defaultGuestName : current));
      }
    }
  }, [isOpen, defaultGuestName]);

  const { state, totals } = banquet;

  const estimateText = useMemo(
    () => banquet.formatEstimateText(code, { name, contact, wishes }),
    [banquet, code, name, contact, wishes],
  );

  const hasPersonalInput =
    name.trim().length > 0 ||
    contact.trim().length > 0 ||
    wishes.trim().length > 0;

  const handleCopyEstimate = async () => {
    const ok = await copyTextToClipboard(estimateText);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleSubmit = async () => {
    if (hasPersonalInput && !consent152fz) {
      setValidationError(
        'Отметьте согласие на обработку персональных данных (152-ФЗ), чтобы отправить контакты или пожелания.',
      );
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);

    const formatMeta =
      BANQUET_FORMATS.find((f) => f.id === state.format) ?? BANQUET_FORMATS[0];
    const presetMeta =
      BANQUET_PRESETS.find((p) => p.id === state.presetId) ??
      BANQUET_PRESETS[1];

    const sourceLabel =
      vkModule === 'vk-banquet'
        ? 'VK Mini App (Банкеты)'
        : vkModule === 'vk-menu'
          ? 'VK Mini App (Меню)'
          : 'Сайт волна-лаундж.рф';

    const itemsText =
      state.kitchenMode === 'preset'
        ? `Ориентир «${presetMeta.title}» (~${presetMeta.pricePerGuest.toLocaleString('ru-RU')} ₽/гость × ${state.guests} чел.)`
        : totals.selectedLines.length > 0
          ? totals.selectedLines
              .map(
                (line, idx) =>
                  `${idx + 1}. ${line.item.name}${line.item.weight ? ` (${line.item.weight})` : ''} × ${line.quantity} — ${line.lineTotal.toLocaleString('ru-RU')} ₽`,
              )
              .join('\n')
          : 'Меню уточним вместе с менеджером (0 ₽)';

    const payload: BanquetLeadPayload = {
      type: 'banquet',
      source: vkModule,
      sourceLabel,
      code,
      format: state.format,
      formatLabel: formatMeta.title,
      date: formatRuDate(state.selectedDate),
      dateIso: state.selectedDate ?? '',
      guests: state.guests,
      hours: state.hours,
      startTime: state.startTime,
      occasion: state.occasion,
      kitchenMode: state.kitchenMode,
      kitchenSummary:
        state.kitchenMode === 'preset'
          ? `${presetMeta.title} (~${presetMeta.pricePerGuest} ₽/гость)`
          : totals.customItemsCount > 0
            ? `Собранное меню (${totals.customItemsCount} порц.)`
            : 'Уточним с менеджером (0 ₽)',
      baseRent: totals.baseRent,
      extraHours: totals.extraHours,
      extraRent: totals.extraRent,
      rentCost: totals.totalRent,
      kitchenCost: totals.kitchenCost,
      totalCost: totals.totalCost,
      perGuestCost: totals.perGuestCost,
      prepay: totals.prepay,
      customItemsCount: totals.customItemsCount,
      name: name.trim(),
      contact: contact.trim(),
      wishes: wishes.trim(),
      consent152fz: hasPersonalInput ? consent152fz : true,
      items: totals.selectedLines.map((line) => ({
        id: line.item.id,
        name: line.item.name,
        weight: line.item.weight,
        price: line.item.price,
        quantity: line.quantity,
        total: line.lineTotal,
      })),
      itemsText,
      text: estimateText,
    };

    const [, copyOk] = await Promise.all([
      submitBanquetLead(payload),
      copyTextToClipboard(estimateText),
    ]);

    setIsSubmitting(false);
    setCopied(copyOk);
    setSubmitted(true);
  };

  // Telegram deep-link ?text= has practical URL length limits (~2000 chars);
  // keep the full estimate in clipboard and GAS bot while capping the URL text safely.
  const safeTelegramText =
    estimateText.length > 1600
      ? `${estimateText.slice(0, 1520).trimEnd()}\n…\n(Полный список блюд скопирован в буфер обмена и отправлен в бот)`
      : estimateText;
  const telegramShareUrl = `${TG_MANAGER}?text=${encodeURIComponent(safeTelegramText)}`;

  return (
    <SheetModal
      isOpen={isOpen}
      title={submitted ? `Смета ${code} готова` : `Смета ${code}`}
      subtitle={
        submitted
          ? 'Выберите удобный способ связи с Евгением'
          : 'Предпросмотр расчёта и бронирование даты'
      }
      onClose={onClose}
    >
      {submitted ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#34d399]/35 bg-[#34d399]/10 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#34d399]">
              <Check className="h-4.5 w-4.5 shrink-0" aria-hidden="true" />
              <span>Заявка {code} отправлена</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-white/80">
              {copied
                ? 'Полный текст сметы автоматически скопирован в буфер обмена — вы можете сразу отправить его управляющему Евгению.'
                : 'Заявка зафиксирована. Свяжитесь с управляющим Евгением, чтобы подтвердить дату и условия.'}
            </p>
          </div>

          <div className="space-y-2">
            <a
              href={telegramShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95"
            >
              <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Отправить Евгению в Telegram</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={VK_MANAGER}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#171b22] px-3 text-sm font-medium text-white/90 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
              >
                <MessageCircle
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>ВКонтакте</span>
              </a>

              <a
                href={`tel:${PHONE_TEL}`}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-white/[0.1] bg-[#171b22] px-3 text-sm font-medium text-white/90 transition-colors hover:border-[#c5a059]/45 hover:text-[#f3e1b9]"
              >
                <Phone
                  className="h-4 w-4 shrink-0 text-[#c5a059]"
                  aria-hidden="true"
                />
                <span>Позвонить</span>
              </a>
            </div>

            <button
              type="button"
              onClick={handleCopyEstimate}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#171b22] px-4 text-xs font-medium text-white/80 transition-colors hover:border-[#c5a059]/40 hover:text-[#f3e1b9]"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#34d399]" aria-hidden="true" />
                  <span>Текст сметы скопирован</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#c5a059]" aria-hidden="true" />
                  <span>Скопировать текст сметы</span>
                </>
              )}
            </button>

            {isVkApp && onShareClick ? (
              <button
                type="button"
                onClick={onShareClick}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-[#171b22] px-4 text-xs font-medium text-white/80 transition-colors hover:border-[#c5a059]/40 hover:text-[#f3e1b9]"
              >
                {shareCopied ? (
                  <>
                    <Check
                      className="h-4 w-4 text-[#34d399]"
                      aria-hidden="true"
                    />
                    <span>Ссылка на калькулятор скопирована</span>
                  </>
                ) : (
                  <>
                    <Share2
                      className="h-4 w-4 text-[#c5a059]"
                      aria-hidden="true"
                    />
                    <span>Поделиться калькулятором в ВК</span>
                  </>
                )}
              </button>
            ) : null}
          </div>

          <p className="text-center text-xs text-white/45 tabular-nums">
            Евгений • Управляющий • {PHONE_DISPLAY}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Estimate preview */}
          <div className="rounded-xl border border-[#c5a059]/30 bg-[#171b22] p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#c5a059]">
                Предпросмотр сметы
              </span>
              <span className="text-xs font-bold text-[#f3e1b9] tabular-nums">
                {code}
              </span>
            </div>
            <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-white/80">
              {estimateText}
            </pre>
          </div>

          {/* Guest fields (all >= 16px for iOS Safari) */}
          <div className="space-y-2.5">
            <div>
              <label
                htmlFor="banquet-guest-name"
                className="mb-1 block text-xs font-medium text-white/65"
              >
                Ваше имя
              </label>
              <input
                id="banquet-guest-name"
                type="text"
                value={name}
                onChange={(event) => {
                  userEditedNameRef.current = true;
                  setName(event.target.value);
                }}
                placeholder="Например, Анна"
                autoComplete="name"
                className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#171b22] px-3.5 text-[16px] text-white placeholder:text-white/35 focus:border-[#c5a059]/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="banquet-guest-contact"
                className="mb-1 block text-xs font-medium text-white/65"
              >
                Телефон или Telegram
              </label>
              <input
                id="banquet-guest-contact"
                type="text"
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                placeholder="+7 (911) ... или @username"
                autoComplete="tel"
                className="min-h-[44px] w-full rounded-xl border border-white/[0.1] bg-[#171b22] px-3.5 text-[16px] text-white placeholder:text-white/35 focus:border-[#c5a059]/60 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="banquet-guest-wishes"
                className="mb-1 block text-xs font-medium text-white/65"
              >
                Пожелания к мероприятию
              </label>
              <textarea
                id="banquet-guest-wishes"
                rows={2}
                value={wishes}
                onChange={(event) => setWishes(event.target.value)}
                placeholder="Кальянный безлимит, DJ, декор, торт или свой алкоголь..."
                className="w-full rounded-xl border border-white/[0.1] bg-[#171b22] px-3.5 py-2.5 text-[16px] text-white placeholder:text-white/35 focus:border-[#c5a059]/60 focus:outline-none"
              />
            </div>
          </div>

          {/* 152-FZ Consent Checkbox */}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#171b22]/80 p-3 text-xs leading-relaxed text-white/70">
            <input
              type="checkbox"
              checked={consent152fz}
              onChange={(event) => {
                setConsent152fz(event.target.checked);
                if (event.target.checked) {
                  setValidationError(null);
                }
              }}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#c5a059]"
            />
            <span>
              <span className="inline-flex items-center gap-1 font-medium text-white/90">
                <ShieldCheck
                  className="h-3.5 w-3.5 text-[#c5a059]"
                  aria-hidden="true"
                />
                Согласие 152-ФЗ
                {hasPersonalInput ? (
                  <span className="text-[#f87171]">*</span>
                ) : null}
              </span>
              <span className="mt-0.5 block text-[11px] text-white/55">
                Даю согласие ИП Куропаткин О. Н. на обработку указанных данных
                исключительно для расчёта и бронирования банкета.
              </span>
            </span>
          </label>

          {validationError ? (
            <p className="text-xs font-medium text-[#f87171]">
              {validationError}
            </p>
          ) : null}

          {/* Submit */}
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSubmit()}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-b from-[#c5a059] to-[#9a7432] px-4 text-sm font-semibold text-[#111317] transition-opacity hover:opacity-95 active:scale-[0.99] disabled:opacity-65"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Отправляем смету...</span>
              </>
            ) : (
              <>
                <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Отправить смету и перейти к связи</span>
              </>
            )}
          </button>
        </div>
      )}
    </SheetModal>
  );
}
