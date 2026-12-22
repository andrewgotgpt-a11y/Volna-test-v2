import type { ThemeTransitionPhase } from '../hooks/useDaylightTheme';
import type { AppTheme } from '../utils/sunlight';

interface ThemeTransitionOverlayProps {
  phase: ThemeTransitionPhase;
  targetTheme: AppTheme | null;
}

export function ThemeTransitionOverlay({
  phase,
  targetTheme,
}: ThemeTransitionOverlayProps) {
  if (phase === 'idle') {
    return null;
  }

  const animClass =
    phase === 'entering' ? 'theme-veil-entering' : 'theme-veil-exiting';
  const surfaceStyle =
    targetTheme === 'light'
      ? 'bg-[#f7f4ee]/[0.94]'
      : 'bg-[#0e1116]/[0.95]';

  return (
    <div
      aria-hidden="true"
      data-theme-lock="dark"
      className={`pointer-events-none fixed inset-0 z-[var(--z-theme-veil)] backdrop-blur-xl will-change-[opacity] ${surfaceStyle} ${animClass}`}
    >
      <div
        className={`h-full w-full ${
          targetTheme === 'light'
            ? 'bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(200,162,90,0.22),transparent_70%)]'
            : 'bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(24,41,66,0.55),transparent_70%)]'
        }`}
      />
    </div>
  );
}
