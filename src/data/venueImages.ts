import buildingExteriorImg from '../assets/venue/building-exterior.jpg';
import floor1BarImg from '../assets/venue/floor1-bar.jpg';
import floor1VipImg from '../assets/venue/floor1-vip.jpg';
import floor2BanquetImg from '../assets/venue/floor2-banquet.jpg';
import floor2HallImg from '../assets/venue/floor2-hall.jpg';
import heroLoungeImg from '../assets/venue/hero-lounge.jpg';
import summerVerandaImg from '../assets/venue/summer-veranda.jpg';
import type { BanquetFormatId } from '../types/banquet';

export interface VenuePhoto {
  id: string;
  src: string;
  caption: string;
  alt: string;
}

export const HERO_VENUE_PHOTO: VenuePhoto = {
  id: 'hero-lounge',
  src: heroLoungeImg,
  caption: '1-й этаж · Бар и кальянная зона «Волна Лаундж»',
  alt: 'Вечерний зал и барная стойка лаундж-бара «Волна Лаундж» в Череповце',
};

export const BANQUET_VENUE_GALLERIES: Record<BanquetFormatId, readonly VenuePhoto[]> = {
  floor2: [
    {
      id: 'floor2-banquet',
      src: floor2BanquetImg,
      caption: '2-й этаж · Банкетная рассадка и сервировка',
      alt: 'Накрытые банкетные столы на втором этаже «Волна Лаундж»',
    },
    {
      id: 'floor2-hall',
      src: floor2HallImg,
      caption: '2-й этаж · Общий зал с диванами и проектором',
      alt: 'Просторный зал второго этажа «Волна Лаундж» с мягкими диванами и проектором',
    },
  ],
  full: [
    {
      id: 'building-exterior',
      src: buildingExteriorImg,
      caption: 'Отдельно стоящее 2-этажное здание · Социалистическая, 33',
      alt: 'Фасад отдельно стоящего здания лаундж-бара «Волна Лаундж» в Череповце',
    },
    {
      id: 'floor1-bar',
      src: floor1BarImg,
      caption: '1-й этаж · Барная стойка и кальянная станция',
      alt: 'Барная стойка с красной подсветкой на первом этаже «Волна Лаундж»',
    },
    {
      id: 'floor1-vip',
      src: floor1VipImg,
      caption: '1-й этаж · Уютная диванная зона с PlayStation 5',
      alt: 'Диванная лаунж-зона первого этажа «Волна Лаундж»',
    },
    {
      id: 'summer-veranda',
      src: summerVerandaImg,
      caption: 'Крытая летняя веранда (доступна в тёплый сезон)',
      alt: 'Крытая деревянная летняя веранда «Волна Лаундж» с мягкими диванами',
    },
  ],
};
