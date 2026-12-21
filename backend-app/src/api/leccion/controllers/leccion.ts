/**
 * leccion controller
 *
 * Lessons are only visible if their course is visible to the user
 * (same workspace, or explicitly linked when the user has no workspace).
 */

import { factories } from '@strapi/strapi';
import { andFilters, getUserWorkspaceDocId, lessonScopeFilter } from '../../../security/scope';
import { canPreviewDrafts } from '../../../security/preview';

const UID = 'api::leccion.leccion';

export default factories.createCoreController(UID, ({ strapi }) => ({
  async find(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);
    const workspaceDocId = await getUserWorkspaceDocId(strapi, user.id);
    // Course editor preview: a course admin reads the saved drafts of any course.
    const preview = await canPreviewDrafts(strapi, ctx, user);

    const { results, pagination } = await strapi.service(UID).find({
      ...sanitizedQuery,
      status: preview ? 'draft' : 'published',
      filters: preview ? sanitizedQuery.filters : andFilters(sanitizedQuery.filters, lessonScopeFilter(user.id, workspaceDocId)),
    });

    const sanitizedResults = await this.sanitizeOutput(results, ctx);
    return this.transformResponse(sanitizedResults, { pagination });
  },

  async findOne(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);
    const workspaceDocId = await getUserWorkspaceDocId(strapi, user.id);
    // Course editor preview: a course admin reads the saved drafts of any course.
    const preview = await canPreviewDrafts(strapi, ctx, user);

    const entity = await strapi.documents(UID).findFirst({
      ...sanitizedQuery,
      status: preview ? 'draft' : 'published',
      filters: preview ? { documentId: ctx.params.id } : { documentId: ctx.params.id, ...lessonScopeFilter(user.id, workspaceDocId) },
    });
    if (!entity) return ctx.notFound();

    const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
    return this.transformResponse(sanitizedEntity);
  },
}));
