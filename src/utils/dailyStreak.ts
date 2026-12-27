import {DailyChallengeRecord} from '../types/playground';

export const DAILY_STORAGE_KEY = 'dateglimpse.daily.v1';

export function loadDailyRecord(): DailyChallengeRecord {
  try {
    const raw = localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return {lastCompletedDate: null, streak: 0, bestStreak: 0, history: {}};
    const parsed = JSON.parse(raw) as DailyChallengeRecord;
    return {
      lastCompletedDate: parsed.lastCompletedDate ?? null,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      history: parsed.history && typeof parsed.history === 'object' ? parsed.history : {},
    };
  } catch {
    return {lastCompletedDate: null, streak: 0, bestStreak: 0, history: {}};
  }
}
