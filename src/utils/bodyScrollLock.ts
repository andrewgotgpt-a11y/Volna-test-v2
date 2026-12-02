let activeLockCount = 0;
let savedOverflow = '';

/**
 * Счётчик блокировки прокрутки body.
 * Гарантирует, что при переключении между модалками скролл никогда не «залипнет».
 */
export function lockBodyScroll(): void {
  if (typeof document === 'undefined') {
    return;
  }
  if (activeLockCount === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  activeLockCount += 1;
}

export function unlockBodyScroll(): void {
  if (typeof document === 'undefined' || activeLockCount === 0) {
    return;
  }
  activeLockCount -= 1;
  if (activeLockCount === 0) {
    document.body.style.overflow = savedOverflow;
  }
}
