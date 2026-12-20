export type LensCategory =
  | 'All'
  | 'History'
  | 'Geography'
  | 'Science'
  | 'Architecture'
  | 'Wonders';

export type ContentCategory = Exclude<LensCategory, 'All'>;

export type MotionPreset = 'zoom-in' | 'pan-right' | 'zoom-out';

export interface ReelScene {
  id: string;
  imageUrl: string;
  imageAlt: string;
  caption: string;
  chapterLabel: string;
  durationSec: number;
  motion: MotionPreset;
}

export interface GlimpseClip {
  /** Calendar key in MM-DD format, e.g. "12-19" or "07-20" */
  dateKey: string;
  month: number; // 1-12
  day: number;   // 1-31
  year: number;
  category: ContentCategory;
  title: string;
  hook: string;
  location: string;
  coordinates: string;
  sourceLabel: string;
  sourceUrl: string;
  youtubeUrl: string;
  tiktokUrl: string;
  totalDurationSec: number;
  mood: 'hearth' | 'lunar';
  /** Optional hosted MP4 URL (e.g. Backblaze B2 / Cloudflare R2 via videos.dateglimpse.com/MM-DD.mp4) */
  videoUrl?: string;
  scenes: ReelScene[];
}

export interface DateEventItem {
  id: string;
  year: number;
  category: ContentCategory;
  title: string;
  summary: string;
  location?: string;
  sourceUrl?: string;
  wikiSlug?: string;
  thumbnailUrl?: string;
}

export interface BirthdayPreference {
  month: number;
  day: number;
  birthYear?: number;
}

export type DayAccessStatus = 'featured' | 'birthday' | 'open' | 'locked';

export interface BirthYearMilestone {
  year: number;
  title: string;
  category: ContentCategory;
  summary: string;
}
