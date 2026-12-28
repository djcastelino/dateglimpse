export type RoomId = 'today' | 'capsule' | 'objects' | 'dispatches' | 'races' | 'blunders' | 'daily';

export interface AppRoute {
  room: RoomId;
  slug: string | null;
  search: string;
}

/* ---------- Room 1: Object Dominoes ---------- */
export interface DominoStep {
  step: number;
  year: number;
  dateKey: string;
  displayDate: string;
  headline: string;
  detail: string;
  impactTag: string;
}

export interface ObjectDominoStory {
  slug: string;
  name: string;
  icon: string;
  theme?: string;
  era: string;
  accentColor: string;
  tagline: string;
  summary: string;
  dominoes: DominoStep[];
}

/* ---------- Room 2: Live Dispatches ---------- */
export type DispatchChannelType = 'telegraph' | 'radio' | 'letter' | 'cipher';

export interface DispatchMessage {
  id: string;
  timestamp: string;
  sender: string;
  role: string;
  text: string;
  hiddenContext: string;
  isKeyMoment: boolean;
  align?: 'left' | 'right' | 'system';
}

export interface LiveDispatch {
  slug: string;
  title: string;
  dateKey: string;
  displayDate: string;
  year: number;
  channelType: DispatchChannelType;
  channelLabel: string;
  summary: string;
  sourceCredit: string;
  sourceUrl: string;
  accentColor: string;
  messages: DispatchMessage[];
}

/* ---------- Room 3: Rise & Fall Races ---------- */
export interface RaceEntry {
  id: string;
  label: string;
  value: number;
  color: string;
  note: string;
}

export interface RaceFrame {
  year: number;
  label?: string;
  entries: RaceEntry[];
}

export interface HistoricalRace {
  slug: string;
  title: string;
  subtitle: string;
  category?: string;
  unit: string;
  unitShort: string;
  startYear: number;
  endYear: number;
  relatedDateKeys: string[];
  sourceCredit: string;
  frames: RaceFrame[];
}

/* ---------- Room 4: Near-Misses & Flops ---------- */
export type BlunderDiagramType =
  | 'orbiter'
  | 'submarine'
  | 'warship'
  | 'camera'
  | 'telescope'
  | 'bridge'
  | 'tower'
  | 'spacecraft'
  | 'radar'
  | 'storefront'
  | 'tank'
  | 'shuttle'
  | 'aircraft'
  | 'reactor'
  | 'ship'
  | 'rocket'
  | 'dam'
  | 'server';

export interface BlunderHotspot {
  id: string;
  x: number;
  y: number;
  r: number;
  label: string;
  isFatalFlaw: boolean;
  feedback: string;
}

export interface BlunderCase {
  slug: string;
  title: string;
  dateKey: string;
  displayDate: string;
  year: number;
  category?: string;
  tagline: string;
  disasterScore: number;
  disasterLabel: string;
  diagramType: BlunderDiagramType;
  blueprintViewBox: string;
  costStat: string;
  whatHappened: string;
  whatAlmostHappened: string;
  fatalFlawSummary: string;
  sourceUrl: string;
  hotspots: BlunderHotspot[];
}

/* ---------- Cross-Links & Daily Challenge ---------- */
export interface CrossLinkItem {
  id: string;
  room: Exclude<RoomId, 'today' | 'daily'>;
  roomLabel: string;
  title: string;
  subtitle: string;
  href: string;
  dateKey: string;
}

export interface DailyChallengeRecord {
  lastCompletedDate: string | null;
  streak: number;
  bestStreak: number;
  history: Record<string, { score: number; total: number; room: Exclude<RoomId, 'today' | 'daily'>; emojis: string }>;
}
