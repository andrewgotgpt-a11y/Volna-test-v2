import { MENU_SECTIONS } from '../../data/menuCatalog';
import type { MenuSectionId } from '../../types/menu';
import { MenuSectionIcon } from './MenuSectionIcon';

interface SectionsCatalogGridProps {
  activeSectionId: MenuSectionId;
  onSelectSection: (sectionId: MenuSectionId) => void;
}

export function SectionsCatalogGrid({
  activeSectionId,
  onSelectSection,
}: SectionsCatalogGridProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5">
        {MENU_SECTIONS.map((section) => {
          const isActive = activeSectionId === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onSelectSection(section.id)}
              className={`flex min-h-[76px] flex-col items-start justify-between rounded-xl border p-3.5 text-left transition-colors active:scale-[0.98] ${
                isActive
                  ? 'border-[var(--border-accent)] bg-[var(--bg-accent-soft)] text-[var(--accent-gold-strong)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--border-accent)] hover:text-[var(--accent-gold-strong)]'
              }`}
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  isActive
                    ? 'bg-[var(--accent-gold)] text-[var(--ink-on-gold)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--accent-gold)]'
                }`}
              >
                <MenuSectionIcon sectionId={section.id} className="h-4 w-4" />
              </span>
              <span className="mt-2 text-sm font-semibold leading-tight">
                {section.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-[var(--ink-subtle)]">
        Нажмите на раздел для мгновенного перехода
      </p>
    </div>
  );
}
