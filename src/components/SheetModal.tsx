import { useEffect, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { lockBodyScroll, unlockBodyScroll } from '../utils/bodyScrollLock';

interface SheetModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  disableEscape?: boolean;
  onClose: () => void;
  children: ReactNode;
}

export function SheetModal({
  isOpen,
  title,
  subtitle,
  maxWidthClass = 'md:max-w-md',
  disableEscape = false,
  onClose,
  children,
}: SheetModalProps) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    lockBodyScroll();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableEscape) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unlockBodyScroll();
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, disableEscape, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-modal-title"
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Закрыть окно"
        onClick={onClose}
        className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
      />

      {/* Sheet container */}
      <div
        className={`relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-3xl border-t border-white/[0.1] bg-[#1c212b] shadow-2xl shadow-black/60 pb-safe md:max-h-[86dvh] ${maxWidthClass} md:rounded-2xl md:border md:pb-0`}
      >
        {/* Mobile grab handle */}
        <div className="flex justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <div className="h-1 w-10 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] px-5 py-3.5">
          <div className="min-w-0">
            <h2
              id="sheet-modal-title"
              className="font-display text-2xl font-bold leading-tight text-[#f3e1b9]"
            >
              {title}
            </h2>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-white/55">{subtitle}</p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}
