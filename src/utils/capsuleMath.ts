export interface CapsuleDate {
  year: number;
  month: number; // 1..12
  day: number;   // 1..31
  dateKey: string; // 'MM-DD'
  iso: string;     // 'YYYY-MM-DD'
  utcDate: Date;
}

export interface MoonPhaseInfo {
  phaseRatio: number; // 0..1 (0 = New, 0.25 = First Q, 0.5 = Full, 0.75 = Last Q)
  phaseName: string;
  illuminationPct: number; // 0..100
  isWaxing: boolean;
}

export interface MilestoneInfo {
  daysElapsed: number;
  isFuture: boolean;
  nextMilestoneDays: number | null;
  nextMilestoneDate: string | null; // readable 'Month D, YYYY'
  daysUntilMilestone: number | null;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];

const MILESTONES = [
  100, 500, 1000, 2500, 5000, 7500, 10000, 12500, 15000, 20000, 25000, 30000,
  36525, 40000, 50000, 60000, 75000, 100000,
];

const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

export function getTodayIsoLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseCapsuleDate(raw: string | null | undefined): CapsuleDate | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return null;
  const iso = raw.trim();
  const [yStr, mStr, dStr] = iso.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  const day = Number(dStr);

  if (year < 1800 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  if (iso > getTodayIsoLocal()) return null;

  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null;
  }

  return {
    year,
    month,
    day,
    dateKey: `${mStr}-${dStr}`,
    iso,
    utcDate,
  };
}

export function formatCapsuleDateLong(d: CapsuleDate): string {
  return `${MONTH_NAMES[d.month - 1]} ${d.day}, ${d.year}`;
}

export function getDayOfWeek(year: number, month: number, day: number): string {
  const dt = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return WEEKDAYS[dt.getUTCDay()];
}

/**
 * Accurate mean synodic moon phase calculation anchored to the
 * 2000-01-06 18:14 UTC New Moon (synodic period 29.53058867 days).
 */
export function getMoonPhase(year: number, month: number, day: number): MoonPhaseInfo {
  const refMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const targetMs = Date.UTC(year, month - 1, day, 12, 0, 0);
  const synodicDays = 29.53058867;
  const elapsedDays = (targetMs - refMs) / 86400000;
  let phaseRatio = (elapsedDays % synodicDays) / synodicDays;
  if (phaseRatio < 0) phaseRatio += 1;

  const illumination = 0.5 * (1 - Math.cos(2 * Math.PI * phaseRatio));
  const illuminationPct = Math.round(illumination * 100);
  const isWaxing = phaseRatio < 0.5;

  let phaseName: string;
  if (phaseRatio < 0.03 || phaseRatio > 0.97) phaseName = 'New Moon';
  else if (phaseRatio < 0.22) phaseName = 'Waxing Crescent';
  else if (phaseRatio < 0.28) phaseName = 'First Quarter';
  else if (phaseRatio < 0.47) phaseName = 'Waxing Gibbous';
  else if (phaseRatio < 0.53) phaseName = 'Full Moon';
  else if (phaseRatio < 0.72) phaseName = 'Waning Gibbous';
  else if (phaseRatio < 0.78) phaseName = 'Last Quarter';
  else phaseName = 'Waning Crescent';

  return {phaseRatio, phaseName, illuminationPct, isWaxing};
}

export function getDaysElapsedAndMilestone(year: number, month: number, day: number): MilestoneInfo {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const targetUtc = Date.UTC(year, month - 1, day);
  const diffDays = Math.round((todayUtc - targetUtc) / 86400000);

  if (diffDays < 0) {
    return {
      daysElapsed: 0,
      isFuture: true,
      nextMilestoneDays: null,
      nextMilestoneDate: null,
      daysUntilMilestone: null,
    };
  }

  const nextMilestoneDays = MILESTONES.find((m) => m > diffDays) ?? null;
  if (nextMilestoneDays === null) {
    return {
      daysElapsed: diffDays,
      isFuture: false,
      nextMilestoneDays: null,
      nextMilestoneDate: null,
      daysUntilMilestone: null,
    };
  }

  const milestoneDate = new Date(targetUtc + nextMilestoneDays * 86400000);
  const nextMilestoneDate = `${MONTH_NAMES[milestoneDate.getUTCMonth()]} ${milestoneDate.getUTCDate()}, ${milestoneDate.getUTCFullYear()}`;
  return {
    daysElapsed: diffDays,
    isFuture: false,
    nextMilestoneDays,
    nextMilestoneDate,
    daysUntilMilestone: nextMilestoneDays - diffDays,
  };
}

export function getEraLabel(year: number): string {
  const century = Math.floor((year - 1) / 100) + 1;
  const suffix =
    century % 100 >= 11 && century % 100 <= 13
      ? 'th'
      : century % 10 === 1
      ? 'st'
      : century % 10 === 2
      ? 'nd'
      : century % 10 === 3
      ? 'rd'
      : 'th';

  let era = 'Modern Era';
  if (year < 1850) era = 'Early Industrial Age';
  else if (year < 1900) era = 'Steam & Telegraph Era';
  else if (year < 1920) era = 'Dawn of Aviation';
  else if (year < 1940) era = 'Radio & Art Deco Era';
  else if (year < 1957) era = 'Post-War Atomic Era';
  else if (year < 1975) era = 'Space Age';
  else if (year < 1995) era = 'Personal Computing Era';
  else if (year < 2010) era = 'Early Web Era';
  else if (year < 2020) era = 'Mobile & Cloud Era';
  else era = 'AI & Deep Space Era';

  return `${century}${suffix} Century · ${era}`;
}

export function getDecadeKey(year: number): string {
  if (year < 1920) return 'pre-1920s';
  if (year >= 2020) return '2020s';
  const dec = Math.floor(year / 10) * 10;
  return `${dec}s`;
}

export function readCapsuleCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`dg.capsule.${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {ts: number; data: T};
    if (!parsed || typeof parsed.ts !== 'number') return null;
    if (Date.now() - parsed.ts > CACHE_TTL_MS) {
      localStorage.removeItem(`dg.capsule.${key}`);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export function writeCapsuleCache<T>(key: string, data: T): void {
  try {
    localStorage.setItem(
      `dg.capsule.${key}`,
      JSON.stringify({ts: Date.now(), data})
    );
  } catch {
    // Storage full or disabled — fail silently
  }
}
