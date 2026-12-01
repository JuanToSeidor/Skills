import type { Core } from '@strapi/strapi';

/**
 * Keeps every user linked to BOTH versions (draft and published) of their workspace.
 *
 * Workspaces use draft & publish. Publishing a workspace (from the Strapi admin or from the
 * campus "Personalización" page) rebuilds its published version from the draft's relations,
 * so a user linked only to the published version loses their workspace: they stop seeing its
 * courses and its admin stops seeing them. Strapi itself links both versions when a user is
 * assigned from the admin panel; users created by scripts or by older code may not be.
 *
 * Idempotent: only adds the missing links. Runs on every boot and after creating a user.
 */

const USER_UID = 'plugin::users-permissions.user';
const WORKSPACE_TABLE = 'workspaces';

function linkTable(strapi: Core.Strapi) {
  const attribute: any = strapi.db.metadata.get(USER_UID).attributes.workspace;
  const joinTable = attribute.joinTable;
  return {
    name: joinTable.name as string,
    userColumn: joinTable.joinColumn.name as string,
    workspaceColumn: joinTable.inverseJoinColumn.name as string,
    /** Position of the user in the workspace's `users` list. */
    orderColumn: (joinTable.inverseOrderColumnName ?? null) as string | null,
  };
}

/** Adds the missing draft/published workspace links of the given users (all users when omitted). */
export async function ensureUserWorkspaceLinks(strapi: Core.Strapi, userIds?: number[]) {
  const knex = strapi.db.connection;
  const table = linkTable(strapi);

  const query = knex(table.name)
    .join(WORKSPACE_TABLE, `${WORKSPACE_TABLE}.id`, `${table.name}.${table.workspaceColumn}`)
    .select(`${table.name}.${table.userColumn} as userId`, `${WORKSPACE_TABLE}.document_id as documentId`, `${WORKSPACE_TABLE}.id as workspaceId`);
  if (userIds) query.whereIn(`${table.name}.${table.userColumn}`, userIds);
  const links: { userId: number; documentId: string; workspaceId: number }[] = await query;
  if (links.length === 0) return 0;

  const rows: { id: number; document_id: string }[] = await knex(WORKSPACE_TABLE)
    .whereIn('document_id', [...new Set(links.map((l) => l.documentId))])
    .select('id', 'document_id');
  const rowsByDoc = new Map<string, number[]>();
  for (const row of rows) rowsByDoc.set(row.document_id, [...(rowsByDoc.get(row.document_id) ?? []), row.id]);

  const byUser = new Map<number, typeof links>();
  for (const link of links) byUser.set(link.userId, [...(byUser.get(link.userId) ?? []), link]);

  let added = 0;
  for (const [userId, userLinks] of byUser) {
    const docs = new Set(userLinks.map((l) => l.documentId));
    if (docs.size > 1) {
      // A user belongs to one workspace; do not guess which one is right.
      strapi.log.warn(`[security] User ${userId} is linked to ${docs.size} different workspaces; left unchanged.`);
      continue;
    }
    const linked = new Set(userLinks.map((l) => l.workspaceId));
    for (const workspaceId of rowsByDoc.get([...docs][0]) ?? []) {
      if (linked.has(workspaceId)) continue;
      const row: Record<string, unknown> = { [table.userColumn]: userId, [table.workspaceColumn]: workspaceId };
      if (table.orderColumn) {
        const max = await knex(table.name).where(table.workspaceColumn, workspaceId).max(`${table.orderColumn} as max`).first();
        row[table.orderColumn] = Number(max?.max ?? 0) + 1;
      }
      await knex(table.name).insert(row);
      added += 1;
    }
  }

  if (added > 0) strapi.log.info(`[security] Linked ${added} user(s) to the missing draft/published version of their workspace.`);
  return added;
}
