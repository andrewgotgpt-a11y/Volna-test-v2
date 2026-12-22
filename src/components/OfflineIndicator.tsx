import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed top-3 left-1/2 z-[var(--z-toast)] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-[var(--border-accent)] bg-[var(--bg-elevated)]/95 px-3.5 py-2 text-xs font-medium text-[var(--ink-primary)] shadow-lg backdrop-blur-md"
    >
      <WifiOff
        className="h-3.5 w-3.5 shrink-0 text-[var(--accent-gold)]"
        aria-hidden="true"
      />
      <span className="truncate">
        Офлайн-режим: меню работает, даты обновятся при подключении к сети
      </span>
    </div>
  );
}
