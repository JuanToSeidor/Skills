import type { Core } from '@strapi/strapi';

/**
 * One-off, idempotent data migration: user progress used to reference lessons
 * by numeric `id`, which changes every time a lesson is re-published in
 * Strapi 5. Converts `completedLessons`, `expAwardedLessons` and the
 * `lesson_<id>` keys of `studyTime` to lesson `documentId`s.
 *
 * Numeric ids are looked up among ALL lesson rows (draft and published).
 * Ids whose row no longer exists cannot be recovered and are dropped
 * (that progress was already invisible to the user).
 *
 * Runs on every boot but only touches users that still have numeric entries.
 */

const USER_UID = 'plugin::users-permissions.user';
const LESSON_UID = 'api::leccion.leccion';

const isNumericId = (v: unknown): v is number => Number.isSafeInteger(v) && (v as number) > 0;
const NUMERIC_LESSON_KEY = /^lesson_(\d+)$/;

export async function migrateProgressToDocumentIds(strapi: Core.Strapi) {
  const users = await strapi.db.query(USER_UID).findMany({
    select: ['id', 'completedLessons', 'expAwardedLessons', 'studyTime'],
  });

  const needsMigration = (u: any) =>
    (Array.isArray(u.completedLessons) && u.completedLessons.some(isNumericId)) ||
    (Array.isArray(u.expAwardedLessons) && u.expAwardedLessons.some(isNumericId)) ||
    (u.studyTime && typeof u.studyTime === 'object' && Object.keys(u.studyTime).some((k) => NUMERIC_LESSON_KEY.test(k)));

  const pending = users.filter(needsMigration);
  if (pending.length === 0) return;

  // Map every lesson row id (draft or published) to its documentId.
  const lessonRows = await strapi.db.query(LESSON_UID).findMany({ select: ['id', 'documentId'] });
  const docIdById = new Map<number, string>(lessonRows.map((l: any) => [l.id, l.documentId]));

  const convertList = (value: unknown, lost: Set<number>): string[] | null => {
    if (!Array.isArray(value)) return null;
    const result = new Set<string>();
    for (const v of value) {
      if (typeof v === 'string') {
        result.add(v);
      } else if (isNumericId(v)) {
        const docId = docIdById.get(v);
        if (docId) result.add(docId);
        else lost.add(v);
      }
    }
    return [...result];
  };

  for (const user of pending) {
    const lost = new Set<number>();
    const data: Record<string, unknown> = {};

    const completed = convertList(user.completedLessons, lost);
    if (completed) data.completedLessons = completed;

    const awarded = convertList(user.expAwardedLessons, new Set());
    if (awarded) data.expAwardedLessons = awarded;

    if (user.studyTime && typeof user.studyTime === 'object') {
      const studyTime: Record<string, number> = {};
      for (const [key, seconds] of Object.entries(user.studyTime as Record<string, number>)) {
        const match = key.match(NUMERIC_LESSON_KEY);
        if (!match) {
          studyTime[key] = (studyTime[key] || 0) + seconds;
          continue;
        }
        const docId = docIdById.get(Number(match[1]));
        if (!docId) continue;
        // Draft and published rows map to the same document: add their times up.
        const newKey = `lesson_${docId}`;
        studyTime[newKey] = (studyTime[newKey] || 0) + seconds;
      }
      data.studyTime = studyTime;
    }

    await strapi.db.query(USER_UID).update({ where: { id: user.id }, data });
    strapi.log.info(
      `[migration] User ${user.id}: progress converted to lesson documentIds` +
        (lost.size > 0 ? ` (${lost.size} completed lesson id(s) no longer exist and were dropped: ${[...lost].join(', ')})` : '')
    );
  }
}
