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
      ? 'bg-[#f5f1e8]/[0.93]'
      : 'bg-[#111317]/[0.94]';

  return (
    <div
      aria-hidden="true"
      data-theme-lock="dark"
      className={`pointer-events-none fixed inset-0 z-[100] backdrop-blur-xl will-change-[opacity] ${surfaceStyle} ${animClass}`}
    >
      <div
        className={`h-full w-full ${
          targetTheme === 'light'
            ? 'bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(197,160,89,0.22),transparent_70%)]'
            : 'bg-[radial-gradient(ellipse_80%_45%_at_50%_0%,rgba(24,41,66,0.55),transparent_70%)]'
        }`}
      />
    </div>
  );
}
