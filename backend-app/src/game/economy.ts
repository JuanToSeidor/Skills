/**
 * Game economy rules. Single source of truth: the frontend only displays the
 * values the server returns.
 */

/** XP granted the first time a user completes a lesson. */
export const XP_PER_LESSON = 10;

/** Bolts granted the first time a user completes a lesson (not on replays). */
export const BOLTS_PER_LESSON = 10;

/** Bolts balance of a user who never played. */
export const INITIAL_BOLTS = 100;

/** Lives per section (a section is a top-level lesson and its child lessons). */
export const MAX_HEARTS = 5;

/** Free full recharges (by completing the theory) per section and per day. */
export const FREE_RECHARGES_PER_DAY = 3;

/** Lives pack that can be bought with Bolts. */
export const HEART_PACK_SIZE = 3;
export const HEART_PACK_COST = 15;

export const boltsOf = (user: { bolts?: number | null } | null | undefined): number =>
  typeof user?.bolts === 'number' ? user.bolts : INITIAL_BOLTS;

/** Current UTC day, used for the daily free-recharge counter. */
export const todayUtc = (): string => new Date().toISOString().slice(0, 10);
