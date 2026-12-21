/**
 * Course preview from the campus course editor: a course_admin may read the saved drafts
 * of any course (`?status=draft`), outside the workspace scope. Everyone else always reads
 * the published version, scoped as usual.
 */

import { ROLE_TYPES } from './roles';

export async function canPreviewDrafts(strapi: any, ctx: any, user: any): Promise<boolean> {
  if (ctx.query?.status !== 'draft' || !user) return false;
  const full = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: user.id },
    populate: ['role'],
  });
  return !!full && !full.blocked && full.role?.type === ROLE_TYPES.courseAdmin;
}
