/**
 * Serializes read-modify-write operations per user (XP, Bolts, lives) so
 * parallel requests cannot spend or earn the same thing twice.
 *
 * In-process only: if the backend is ever scaled to several instances, move
 * this to a DB-level guarantee (transactions / row locks).
 */
const userLocks = new Map<number, Promise<unknown>>();

export async function withUserLock<T>(userId: number, fn: () => Promise<T>): Promise<T> {
  const previous = userLocks.get(userId) ?? Promise.resolve();
  const run = previous.catch(() => undefined).then(fn);
  userLocks.set(userId, run);
  try {
    return await run;
  } finally {
    if (userLocks.get(userId) === run) userLocks.delete(userId);
  }
}
