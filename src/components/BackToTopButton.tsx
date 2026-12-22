import { useEffect, useRef, useState } from 'react';
import { ArrowUp } from 'lucide-react';

interface BackToTopButtonProps {
  hidden?: boolean;
}

const SCROLL_SHOW_THRESHOLD_PX = 360;

export function BackToTopButton({ hidden = false }: BackToTopButtonProps) {
  const [isVisible, setIsVisible] = useState(false);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const updateVisibility = () => {
      rafRef.current = null;
      const shouldShow = window.scrollY > SCROLL_SHOW_THRESHOLD_PX;
      setIsVisible((prev) => (prev === shouldShow ? prev : shouldShow));
    };

    const handleScroll = () => {
      if (rafRef.current !== null) {
        return;
      }
      rafRef.current = window.requestAnimationFrame(updateVisibility);
    };

    updateVisibility();
    window.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const showButton = isVisible && !hidden;

  const handleClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label="Вернуться к оглавлению меню"
      aria-hidden={!showButton}
      tabIndex={showButton ? 0 : -1}
      className={`fixed right-4 bottom-[calc(4.4rem+env(safe-area-inset-bottom,0px))] z-[var(--z-sticky)] flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]/92 px-3.5 py-2 text-xs font-semibold text-[var(--accent-gold-strong)] shadow-[var(--shadow-float)] backdrop-blur-md transition-[opacity,transform] duration-200 ease-out will-change-transform hover:bg-[var(--bg-surface)] active:scale-95 md:right-6 md:bottom-[5.25rem] ${
        showButton
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
    >
      <ArrowUp
        className="h-4 w-4 shrink-0 text-[var(--accent-gold)]"
        aria-hidden="true"
      />
      <span className="whitespace-nowrap">Наверх</span>
    </button>
  );
}
