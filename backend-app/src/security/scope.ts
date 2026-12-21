import type { Core } from '@strapi/strapi';
import { ROLE_TYPES } from './roles';

/**
 * Multi-tenant scoping helpers.
 *
 * A user can only see the content of their own workspace. Users without a
 * workspace can only see the courses they are explicitly linked to. Course admins
 * see every course, of every workspace.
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

/** What a user may see: `all` (course admins) or their workspace / own courses. */
export interface UserScope {
  userId: number;
  workspaceDocId: string | null;
  all: boolean;
}

export async function getUserScope(strapi: Core.Strapi, userId: number): Promise<UserScope> {
  const dbUser = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: userId },
    populate: { workspace: { select: ['documentId'] }, role: { select: ['type'] } },
  });
  return {
    userId,
    workspaceDocId: dbUser?.workspace?.documentId ?? null,
    all: !!dbUser && !dbUser.blocked && dbUser.role?.type === ROLE_TYPES.courseAdmin,
  };
}

/** Filter (Document Service syntax) for the courses a user is allowed to see; empty for course admins. */
export function courseScopeFilter(scope: UserScope): Record<string, unknown> {
  if (scope.all) return {};
  return scope.workspaceDocId
    ? { workspaces: { documentId: scope.workspaceDocId } }
    : { users: { id: scope.userId } };
}

/** Filter (Document Service syntax) for the lessons a user is allowed to see; empty for course admins. */
export function lessonScopeFilter(scope: UserScope): Record<string, unknown> {
  const courses = courseScopeFilter(scope);
  return Object.keys(courses).length > 0 ? { cursos: courses } : {};
}

/** Combine the client's (already sanitized) filters with a mandatory server-side filter. */
export function andFilters(clientFilters: unknown, serverFilter: Record<string, unknown>) {
  if (Object.keys(serverFilter).length === 0) return clientFilters ?? {};
  if (!clientFilters || (typeof clientFilters === 'object' && Object.keys(clientFilters as object).length === 0)) {
    return serverFilter;
  }
  return { $and: [clientFilters, serverFilter] };
}
