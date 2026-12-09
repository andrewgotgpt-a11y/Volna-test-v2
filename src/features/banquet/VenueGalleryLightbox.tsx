import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { VenuePhoto } from '../../data/venueImages';

interface VenueGalleryLightboxProps {
  title: string;
  photos: readonly VenuePhoto[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

export function VenueGalleryLightbox({
  title,
  photos,
  activeIndex,
  onIndexChange,
  onClose,
}: VenueGalleryLightboxProps) {
  const safeIndex = Math.max(0, Math.min(photos.length - 1, activeIndex));
  const current = photos[safeIndex];

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'ArrowRight' && photos.length > 1) {
        onIndexChange((safeIndex + 1) % photos.length);
      } else if (event.key === 'ArrowLeft' && photos.length > 1) {
        onIndexChange((safeIndex - 1 + photos.length) % photos.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, onIndexChange, photos.length, safeIndex]);

  if (!current) {
    return null;
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Фотографии площадки: ${title}`}
      data-theme-lock="dark"
      className="fixed inset-0 z-[120] flex flex-col justify-between bg-[#0a0c10]/95 p-4 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      {/* Top header */}
      <div
        className="mx-auto flex w-full max-w-4xl items-center justify-between gap-3"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#f3e1b9]">
            {title}
          </p>
          <p className="text-xs text-[#d1ccc4] tabular-nums">
            Фото {safeIndex + 1} из {photos.length}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть просмотр фото"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#171b22] text-white transition-colors hover:border-[#c5a059]/60 hover:text-[#f3e1b9]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Main image stage */}
      <div
        className="relative mx-auto my-4 flex w-full max-w-4xl flex-1 items-center justify-center"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          src={current.src}
          alt={current.alt}
          className="max-h-[72dvh] w-auto max-w-full rounded-2xl border border-white/12 object-contain shadow-2xl"
        />

        {photos.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() =>
                onIndexChange((safeIndex - 1 + photos.length) % photos.length)
              }
              aria-label="Предыдущее фото"
              className="absolute left-2 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9] sm:left-3"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onIndexChange((safeIndex + 1) % photos.length)}
              aria-label="Следующее фото"
              className="absolute right-2 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#111317]/80 text-white backdrop-blur-sm transition-colors hover:border-[#c5a059] hover:text-[#f3e1b9] sm:right-3"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>

      {/* Caption & thumbnail switcher */}
      <div
        className="mx-auto w-full max-w-4xl space-y-3 text-center"
        onClick={(event) => event.stopPropagation()}
      >
        <p className="text-sm font-medium text-[#f5efe4]">{current.caption}</p>

        {photos.length > 1 ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {photos.map((photo, idx) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => onIndexChange(idx)}
                aria-label={`Показать фото ${idx + 1}: ${photo.caption}`}
                className={`overflow-hidden rounded-lg border transition-all ${
                  idx === safeIndex
                    ? 'border-[#c5a059] ring-2 ring-[#c5a059]/45'
                    : 'border-white/15 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  className="h-11 w-16 object-cover"
                />
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}
