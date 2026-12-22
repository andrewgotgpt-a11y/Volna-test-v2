export interface VenueEvent {
  id: string;
  title: string;
  dateLabel: string;
  isoDate?: string;
  summary: string;
  fullText: string;
  imageUrl?: string;
  vkPostUrl: string;
  tag?: string;
  pinned?: boolean;
}

export interface WeeklyScheduleDay {
  /** 1 = Понедельник ... 7 = Воскресенье */
  dayIndex: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  shortDay: string;
  dayLabel: string;
  hours: string;
  title: string;
  description: string;
  accentTag?: string;
}

export type EventsModalTab = 'events' | 'schedule';
