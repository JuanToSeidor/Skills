import type { Core } from '@strapi/strapi';

/**
 * Multi-tenant scoping helpers.
 *
 * A user can only see the content of their own workspace. Users without a
 * workspace can only see the courses they are explicitly linked to.
 *
 * Workspaces use draft & publish, so a workspace has several DB rows (draft and
 * published) with different numeric ids. Always scope by `documentId`, which is
 * shared by all versions.
 */

export async function getUserWorkspaceDocId(strapi: Core.Strapi, userId: number): Promise<string | null> {
  const dbUser = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: userId },
    populate: { workspace: { select: ['documentId'] } },
  });
  return dbUser?.workspace?.documentId ?? null;
}

/** Filter (Document Service syntax) for the courses a user is allowed to see. */
export function courseScopeFilter(userId: number, workspaceDocId: string | null) {
  return workspaceDocId
    ? { workspaces: { documentId: workspaceDocId } }
    : { users: { id: userId } };
}

/** Filter (Document Service syntax) for the lessons a user is allowed to see. */
export function lessonScopeFilter(userId: number, workspaceDocId: string | null) {
  return { cursos: courseScopeFilter(userId, workspaceDocId) };
}

/** Combine the client's (already sanitized) filters with a mandatory server-side filter. */
export function andFilters(clientFilters: unknown, serverFilter: Record<string, unknown>) {
  if (!clientFilters || (typeof clientFilters === 'object' && Object.keys(clientFilters as object).length === 0)) {
    return serverFilter;
  }
  return { $and: [clientFilters, serverFilter] };
}
