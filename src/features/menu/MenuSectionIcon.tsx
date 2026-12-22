import {
  Beer,
  CakeSlice,
  Coffee,
  Cookie,
  Flame,
  Gift,
  Utensils,
  Wind,
  Wine,
} from 'lucide-react';
import type { MenuSectionId } from '../../types/menu';

interface MenuSectionIconProps {
  sectionId: MenuSectionId;
  className?: string;
}

export function MenuSectionIcon({
  sectionId,
  className = 'h-4 w-4 shrink-0',
}: MenuSectionIconProps) {
  switch (sectionId) {
    case 'kitchen':
      return <Utensils className={className} aria-hidden="true" />;
    case 'fryer':
      return <Flame className={className} aria-hidden="true" />;
    case 'hookah':
      return <Wind className={className} aria-hidden="true" />;
    case 'tea-coffee':
      return <Coffee className={className} aria-hidden="true" />;
    case 'desserts':
      return <CakeSlice className={className} aria-hidden="true" />;
    case 'bar':
      return <Wine className={className} aria-hidden="true" />;
    case 'beer':
      return <Beer className={className} aria-hidden="true" />;
    case 'snacks':
      return <Cookie className={className} aria-hidden="true" />;
    case 'promos':
      return <Gift className={className} aria-hidden="true" />;
  }
}
