/**
 * Lives per section, managed by the server.
 *
 * A "section" is a top-level lesson (its child lessons share its lives),
 * identified by the lesson documentId. Only custom routes are exposed (no core
 * CRUD), so users cannot write their own lives.
 */
import {
  FREE_RECHARGES_PER_DAY,
  HEART_PACK_COST,
  HEART_PACK_SIZE,
  MAX_HEARTS,
  boltsOf,
  todayUtc,
} from '../../../game/economy';
import { getUserWorkspaceDocId, lessonScopeFilter } from '../../../security/scope';
import { withUserLock } from '../../../security/user-lock';

const VIDA_UID = 'api::vida.vida' as any;
const USER_UID = 'plugin::users-permissions.user';
const SECTION_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** The section must be a published lesson visible to the user (same workspace). */
async function isValidSection(strapi: any, userId: number, sectionDocId: string): Promise<boolean> {
  if (!SECTION_ID.test(sectionDocId)) return false;
  const workspaceDocId = await getUserWorkspaceDocId(strapi, userId);
  const lesson = await strapi.documents('api::leccion.leccion').findFirst({
    status: 'published',
    fields: ['documentId'],
    filters: { documentId: sectionDocId, ...lessonScopeFilter(userId, workspaceDocId) },
  });
  return !!lesson;
}

/** Returns the user's lives row for the section, creating it on first access and applying the daily reset. */
async function getOrCreateLife(strapi: any, userId: number, sectionDocId: string) {
  const today = todayUtc();
  let life = await strapi.db.query(VIDA_UID).findOne({ where: { user: userId, seccion: sectionDocId } });

  if (!life) {
    life = await strapi.db.query(VIDA_UID).create({
      data: { user: userId, seccion: sectionDocId, hearts: MAX_HEARTS, freeRechargesToday: 0, lastRechargeDate: today },
    });
  } else if (life.lastRechargeDate !== today) {
    life = await strapi.db.query(VIDA_UID).update({
      where: { id: life.id },
      data: { freeRechargesToday: 0, lastRechargeDate: today },
    });
  }
  return life;
}

async function getBolts(strapi: any, userId: number): Promise<number> {
  const user = await strapi.db.query(USER_UID).findOne({ where: { id: userId }, select: ['bolts'] });
  return boltsOf(user);
}

const toResponse = (life: any, bolts: number, extra: Record<string, unknown> = {}) => ({
  section: life.seccion,
  hearts: life.hearts,
  maxHearts: MAX_HEARTS,
  freeRechargesToday: life.freeRechargesToday,
  maxFreeRecharges: FREE_RECHARGES_PER_DAY,
  bolts,
  heartPackSize: HEART_PACK_SIZE,
  heartPackCost: HEART_PACK_COST,
  ...extra,
});

/**
 * Shared wrapper: auth + section validation + per-user lock + error handling.
 * `action` returns the response body, or a { error, status } object.
 */
function lifeAction(action: (ctx: any, userId: number, section: string) => Promise<any>) {
  return async (ctx: any) => {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    const section = String(ctx.params.section || '');
    try {
      if (!(await isValidSection(strapi, user.id, section))) {
        return ctx.notFound('Section not found');
      }
      const result = await withUserLock(user.id, () => action(ctx, user.id, section));
      if (result?.error) {
        ctx.status = result.status || 400;
        ctx.body = { error: { status: ctx.status, message: result.error }, ...result.body };
        return;
      }
      ctx.body = result;
    } catch (err) {
      strapi.log.error('[vida]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to update lives' };
    }
  };
}

export default {
  /** GET /lives/:section */
  get: lifeAction(async (_ctx, userId, section) => {
    const life = await getOrCreateLife(strapi, userId, section);
    return toResponse(life, await getBolts(strapi, userId));
  }),

  /** POST /lives/:section/lose — a wrong answer costs one life. */
  lose: lifeAction(async (_ctx, userId, section) => {
    const life = await getOrCreateLife(strapi, userId, section);
    const updated = life.hearts > 0
      ? await strapi.db.query(VIDA_UID).update({ where: { id: life.id }, data: { hearts: life.hearts - 1 } })
      : life;
    return toResponse(updated, await getBolts(strapi, userId));
  }),

  /** POST /lives/:section/recharge — free full recharge after completing the theory (limited per day). */
  recharge: lifeAction(async (_ctx, userId, section) => {
    const life = await getOrCreateLife(strapi, userId, section);
    const bolts = await getBolts(strapi, userId);

    if (life.hearts >= MAX_HEARTS) {
      return toResponse(life, bolts, { recharged: false, reason: 'full' });
    }
    if (life.freeRechargesToday >= FREE_RECHARGES_PER_DAY) {
      return toResponse(life, bolts, { recharged: false, reason: 'daily_limit' });
    }

    const updated = await strapi.db.query(VIDA_UID).update({
      where: { id: life.id },
      data: { hearts: MAX_HEARTS, freeRechargesToday: life.freeRechargesToday + 1, lastRechargeDate: todayUtc() },
    });
    return toResponse(updated, bolts, { recharged: true });
  }),

  /** POST /lives/:section/buy — exchange Bolts for a pack of lives. */
  buy: lifeAction(async (_ctx, userId, section) => {
    const life = await getOrCreateLife(strapi, userId, section);
    const bolts = await getBolts(strapi, userId);

    if (life.hearts >= MAX_HEARTS) {
      return { error: 'Tus vidas ya están completas.', status: 400, body: toResponse(life, bolts) };
    }
    if (bolts < HEART_PACK_COST) {
      return { error: `Necesitas al menos ${HEART_PACK_COST} Bolts.`, status: 400, body: toResponse(life, bolts) };
    }

    const newBolts = bolts - HEART_PACK_COST;
    await strapi.db.query(USER_UID).update({ where: { id: userId }, data: { bolts: newBolts } });
    const updated = await strapi.db.query(VIDA_UID).update({
      where: { id: life.id },
      data: { hearts: Math.min(MAX_HEARTS, life.hearts + HEART_PACK_SIZE) },
    });
    return toResponse(updated, newBolts, { bought: true });
  }),
};
