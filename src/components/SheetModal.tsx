import {
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import { X } from 'lucide-react';
import { lockBodyScroll, unlockBodyScroll } from '../utils/bodyScrollLock';

interface SheetModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  maxWidthClass?: string;
  disableEscape?: boolean;
  scrollResetKey?: string | number;
  footer?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}

const DISMISS_DISTANCE_PX = 90;
const DISMISS_VELOCITY_PX_PER_MS = 0.45;
const DRAG_ACTIVATION_PX = 6;

export function SheetModal({
  isOpen,
  title,
  subtitle,
  maxWidthClass = 'md:max-w-md',
  disableEscape = false,
  scrollResetKey,
  footer,
  onClose,
  children,
}: SheetModalProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const backdropRef = useRef<HTMLButtonElement | null>(null);
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const closeTimeoutRef = useRef<number | null>(null);

  const dragStateRef = useRef<{
    active: boolean;
    lockedToDrag: boolean;
    startedInHeader: boolean;
    startY: number;
    startX: number;
    currentY: number;
    startTime: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
  }>({
    active: false,
    lockedToDrag: false,
    startedInHeader: false,
    startY: 0,
    startX: 0,
    currentY: 0,
    startTime: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
  });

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
      if (closeTimeoutRef.current !== null) {
        window.clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = null;
      }
    };
  }, [isOpen, disableEscape, onClose]);

  useEffect(() => {
    if (isOpen && bodyRef.current) {
      bodyRef.current.scrollTop = 0;
    }
  }, [isOpen, scrollResetKey]);

  const applyDragVisuals = useCallback((offsetY: number) => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.animation = 'none';
      sheet.style.transition = 'none';
      sheet.style.transform = `translate3d(0, ${offsetY}px, 0)`;
    }
    if (backdrop) {
      const progress = Math.min(1, offsetY / 320);
      backdrop.style.animation = 'none';
      backdrop.style.transition = 'none';
      backdrop.style.opacity = String(Math.max(0.12, 1 - progress * 0.88));
    }
  }, []);

  const resetDragVisuals = useCallback(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (sheet) {
      sheet.style.animation = 'none';
      sheet.style.transition =
        'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)';
      sheet.style.transform = 'translate3d(0, 0, 0)';
    }
    if (backdrop) {
      backdrop.style.animation = 'none';
      backdrop.style.transition = 'opacity 220ms ease';
      backdrop.style.opacity = '1';
    }
  }, []);

  const handleTouchStart = useCallback(
    (event: ReactTouchEvent<HTMLDivElement>, fromHeader: boolean) => {
      if (event.touches.length !== 1) {
        return;
      }

      const bodyEl = bodyRef.current;
      if (!fromHeader && bodyEl && bodyEl.scrollTop > 1) {
        return;
      }

      const touch = event.touches[0];
      if (!touch) {
        return;
      }

      const now = performance.now();
      dragStateRef.current = {
        active: true,
        lockedToDrag: false,
        startedInHeader: fromHeader,
        startY: touch.clientY,
        startX: touch.clientX,
        currentY: 0,
        startTime: now,
        lastY: touch.clientY,
        lastTime: now,
        velocityY: 0,
      };
    },
    [],
  );

  // Attach native non-passive touchmove so browser rubber-band scroll cannot hijack downward swipe
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const sheetEl = sheetRef.current;
    if (!sheetEl) {
      return;
    }

    const handleNativeTouchMove = (event: TouchEvent) => {
      const drag = dragStateRef.current;
      if (!drag.active || event.touches.length !== 1) {
        return;
      }

      const touch = event.touches[0];
      if (!touch) {
        return;
      }

      const deltaY = touch.clientY - drag.startY;
      const deltaX = touch.clientX - drag.startX;

      if (!drag.lockedToDrag) {
        // Cancel drag if user scrolls upward inside body or swipes horizontally
        if (deltaY <= 0 || Math.abs(deltaX) > Math.abs(deltaY) * 1.1) {
          if (!drag.startedInHeader) {
            drag.active = false;
          }
          return;
        }
        const bodyEl = bodyRef.current;
        if (!drag.startedInHeader && bodyEl && bodyEl.scrollTop > 1) {
          drag.active = false;
          return;
        }
        if (deltaY < DRAG_ACTIVATION_PX) {
          return;
        }
        drag.lockedToDrag = true;
      }

      // Prevent page/sheet native scroll bounce while actively dragging the sheet down
      if (event.cancelable) {
        event.preventDefault();
      }

      const clampedOffset = Math.max(0, deltaY);
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      drag.velocityY = (touch.clientY - drag.lastY) / dt;
      drag.lastY = touch.clientY;
      drag.lastTime = now;
      drag.currentY = clampedOffset;

      applyDragVisuals(clampedOffset);
    };

    sheetEl.addEventListener('touchmove', handleNativeTouchMove, {
      passive: false,
    });

    return () => {
      sheetEl.removeEventListener('touchmove', handleNativeTouchMove);
    };
  }, [isOpen, applyDragVisuals]);

  const handleTouchEnd = useCallback(() => {
    const drag = dragStateRef.current;
    if (!drag.active) {
      return;
    }

    const { currentY, velocityY, lockedToDrag } = drag;
    drag.active = false;
    drag.lockedToDrag = false;

    if (!lockedToDrag || currentY <= 0) {
      return;
    }

    const shouldDismiss =
      currentY >= DISMISS_DISTANCE_PX ||
      (currentY >= 36 && velocityY >= DISMISS_VELOCITY_PX_PER_MS);

    if (shouldDismiss) {
      const sheet = sheetRef.current;
      const backdrop = backdropRef.current;
      const sheetHeight = sheet ? sheet.getBoundingClientRect().height : 420;
      if (sheet) {
        sheet.style.animation = 'none';
        sheet.style.transition =
          'transform 190ms cubic-bezier(0.32, 0.72, 0, 1)';
        sheet.style.transform = `translate3d(0, ${Math.ceil(sheetHeight + 24)}px, 0)`;
      }
      if (backdrop) {
        backdrop.style.animation = 'none';
        backdrop.style.transition = 'opacity 190ms ease';
        backdrop.style.opacity = '0';
      }
      closeTimeoutRef.current = window.setTimeout(() => {
        closeTimeoutRef.current = null;
        onClose();
      }, 185);
    } else {
      resetDragVisuals();
    }
  }, [onClose, resetDragVisuals]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-modal-title"
    >
      {/* Backdrop */}
      <button
        ref={backdropRef}
        type="button"
        aria-label="Закрыть окно"
        onClick={onClose}
        className="sheet-backdrop-enter fixed inset-0 bg-[var(--bg-backdrop)] backdrop-blur-xs transition-opacity"
      />

      {/* Sheet container */}
      <div
        ref={sheetRef}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        className={`sheet-panel-enter relative z-10 flex max-h-[88dvh] w-full flex-col rounded-t-3xl border-t border-[var(--border-subtle)] bg-[var(--bg-sheet)] text-[var(--ink-primary)] shadow-[var(--shadow-sheet)] will-change-transform ${
          footer ? '' : 'pb-safe md:pb-0'
        } md:max-h-[86dvh] ${maxWidthClass} md:rounded-2xl md:border`}
      >
        {/* Interactive swipe handle + Header zone */}
        <div
          onTouchStart={(event) => handleTouchStart(event, true)}
          className="shrink-0 touch-none select-none"
        >
          {/* Mobile grab handle */}
          <div
            className="flex justify-center pt-2.5 pb-1 md:hidden"
            aria-hidden="true"
          >
            <div className="h-1.5 w-11 rounded-full bg-[var(--border-strong)] transition-colors" />
          </div>

          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5">
            <div className="min-w-0">
              <h2
                id="sheet-modal-title"
                className="font-display text-2xl font-bold leading-tight text-[var(--accent-gold-strong)]"
              >
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                  {subtitle}
                </p>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Закрыть"
              className="-mr-2 -mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[var(--ink-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--ink-primary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable body (also allows swipe-down when scrolled to top) */}
        <div
          ref={bodyRef}
          onTouchStart={(event) => handleTouchStart(event, false)}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
        >
          {children}
        </div>

        {/* Optional pinned bottom action bar */}
        {footer ? (
          <div className="shrink-0 border-t border-[var(--border-subtle)] bg-[var(--bg-sheet)] px-5 pt-3 pb-[calc(0.875rem+env(safe-area-inset-bottom,0px))] md:rounded-b-2xl md:py-3.5">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
