import { MENU_SECTIONS } from '../../data/menuCatalog';
import type { MenuSectionId } from '../../types/menu';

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
                  ? 'border-[#c5a059]/55 bg-[#171b22] text-[#f3e1b9]'
                  : 'border-white/[0.08] bg-[#171b22] text-white/90 hover:border-[#c5a059]/35 hover:text-[#f3e1b9]'
              }`}
            >
              <span className="text-xl leading-none" aria-hidden="true">
                {section.icon}
              </span>
              <span className="mt-2 text-sm font-semibold leading-tight">
                {section.shortTitle}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs text-white/45">
        Нажмите на раздел для мгновенного перехода
      </p>
    </div>
  );
}
