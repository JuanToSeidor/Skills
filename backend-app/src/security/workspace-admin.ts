import { ROLE_TYPES } from './roles';

export interface WorkspaceAdmin {
  id: number;
  workspace: { id: number; documentId: string; slug: string };
}

/**
 * Loads the logged-in workspace admin and their workspace, or answers 401/403 and returns null.
 *
 * The route permission already limits these endpoints to workspace_admin; this is a second
 * check, and it also refuses an admin with no workspace (nothing to scope to).
 */
export async function loadWorkspaceAdmin(ctx: any): Promise<WorkspaceAdmin | null> {
  const user = ctx.state.user;
  if (!user) {
    ctx.unauthorized();
    return null;
  }
  const full = await strapi.db.query('plugin::users-permissions.user').findOne({
    where: { id: user.id },
    select: ['id', 'blocked'],
    populate: { role: { select: ['type'] }, workspace: { select: ['id', 'documentId', 'slug'] } },
  });
  if (!full || full.blocked || full.role?.type !== ROLE_TYPES.workspaceAdmin) {
    ctx.forbidden();
    return null;
  }
  if (!full.workspace?.documentId) {
    ctx.forbidden('Tu usuario no tiene un workspace asignado.');
    return null;
  }
  return { id: full.id, workspace: full.workspace };
}
