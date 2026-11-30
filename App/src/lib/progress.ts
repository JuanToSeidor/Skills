/**
 * Local cache of the user's progress.
 *
 * Lessons are identified by their Strapi `documentId` (the numeric `id`
 * changes every time a lesson is re-published). The backend is the source of
 * truth: this cache only bridges the gap until the next sync, and whatever the
 * server returns replaces it.
 *
 * Keys are versioned (`_v2`) so caches from the numeric-id era are ignored
 * instead of being sent back to the server.
 */

export type StudyTime = Record<string, number>;

const completedKey = (userId: number | string) => `completed_lessons_v2_${userId}`;
const studyTimeKey = (userId: number | string) => `study_time_sync_v2_${userId}`;

// Legacy keys of the form lesson_<numeric id> are no longer valid.
const LEGACY_LESSON_KEY = /^lesson_-?\d+$/;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the server still has the data.
  }
}

export function readCompletedLessons(userId: number | string): string[] {
  const value = readJson<unknown>(completedKey(userId), []);
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

export function writeCompletedLessons(userId: number | string, lessons: string[]) {
  writeJson(completedKey(userId), lessons);
}

export function readStudyTime(userId: number | string): StudyTime {
  const value = readJson<unknown>(studyTimeKey(userId), {});
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: StudyTime = {};
  for (const [key, seconds] of Object.entries(value as Record<string, unknown>)) {
    if (typeof seconds === "number" && Number.isFinite(seconds) && !LEGACY_LESSON_KEY.test(key)) {
      result[key] = seconds;
    }
  }
  return result;
}

export function writeStudyTime(userId: number | string, studyTime: StudyTime) {
  writeJson(studyTimeKey(userId), studyTime);
}

/** Server values win; local-only entries (not yet synced) are kept. Study time keeps the max per key. */
export function mergeProgress(
  server: { completedLessons?: string[]; studyTime?: StudyTime },
  local: { completedLessons: string[]; studyTime: StudyTime }
) {
  const completedLessons = Array.from(new Set([...(server.completedLessons || []), ...local.completedLessons]));
  const studyTime: StudyTime = { ...(server.studyTime || {}) };
  for (const [key, seconds] of Object.entries(local.studyTime)) {
    studyTime[key] = Math.max(studyTime[key] || 0, seconds);
  }
  return { completedLessons, studyTime };
}
