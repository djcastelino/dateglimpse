export const MONTH_SLUGS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const;

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

const DAYS_IN_LEAP_YEAR_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** Convert 'MM-DD' (e.g. '12-27') to URL slug (e.g. 'december-27'). */
export function dateKeyToSlug(dateKey: string): string {
  const m = /^(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return 'december-19';
  const monthIdx = Number(m[1]) - 1;
  const day = Number(m[2]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > DAYS_IN_LEAP_YEAR_MONTH[monthIdx]) {
    return 'december-19';
  }
  return `${MONTH_SLUGS[monthIdx]}-${day}`;
}

/** Parse URL slug (e.g. 'december-27' or 'february-29') back to 'MM-DD', or null if invalid. */
export function slugToDateKey(slug: string): string | null {
  const m = /^([a-z]+)-(\d{1,2})$/i.exec(slug.trim());
  if (!m) return null;
  const monthIdx = MONTH_SLUGS.indexOf(m[1].toLowerCase() as (typeof MONTH_SLUGS)[number]);
  if (monthIdx < 0) return null;
  const day = Number(m[2]);
  if (!Number.isInteger(day) || day < 1 || day > DAYS_IN_LEAP_YEAR_MONTH[monthIdx]) {
    return null;
  }
  return `${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Convert 'MM-DD' to readable date (e.g. 'December 27'). */
export function dateKeyToReadable(dateKey: string): string {
  const m = /^(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return 'December 19';
  const monthIdx = Number(m[1]) - 1;
  const day = Number(m[2]);
  if (monthIdx < 0 || monthIdx > 11 || day < 1 || day > DAYS_IN_LEAP_YEAR_MONTH[monthIdx]) {
    return 'December 19';
  }
  return `${MONTH_NAMES[monthIdx]} ${day}`;
}

/** Convert 'MM-DD' to canonical route path (e.g. '/on-this-day/december-27'). */
export function dateKeyToPath(dateKey: string): string {
  return `/on-this-day/${dateKeyToSlug(dateKey)}`;
}
