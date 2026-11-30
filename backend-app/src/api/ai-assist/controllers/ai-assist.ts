import { ROLE_TYPES } from '../../../security/roles';
import { AiAssistError, createToken, listTokens, revokeToken } from '../../../ai-assist/linked-admin';

/** The route permission already limits this to course_admin; this is a second check. */
async function loadCourseAdmin(ctx: any) {
  const user = ctx.state.user;
  if (!user) {
    ctx.unauthorized();
    return null;
  }
  const full = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: user.id },
    populate: ['role'],
  });
  if (!full || full.blocked || full.role?.type !== ROLE_TYPES.courseAdmin) {
    ctx.forbidden();
    return null;
  }
  return full;
}

async function run(ctx: any, action: (user: any) => Promise<unknown>) {
  const user = await loadCourseAdmin(ctx);
  if (!user) return;
  try {
    const data = await action(user);
    ctx.body = { data };
  } catch (error) {
    if (error instanceof AiAssistError) {
      ctx.status = error.status;
      ctx.body = { error: { status: error.status, message: error.message } };
      return;
    }
    throw error;
  }
}

export default {
  async listTokens(ctx: any) {
    await run(ctx, (user) => listTokens(strapi, user));
  },

  async createToken(ctx: any) {
    await run(ctx, async (user) => {
      const token = await createToken(strapi, user, ctx.request.body ?? {});
      ctx.status = 201;
      return token;
    });
  },

  async revokeToken(ctx: any) {
    const id = Number(ctx.params.id);
    if (!Number.isInteger(id) || id <= 0) return ctx.badRequest('Invalid token id');
    await run(ctx, async (user) => {
      await revokeToken(strapi, user, id);
      return { id };
    });
  },
};
