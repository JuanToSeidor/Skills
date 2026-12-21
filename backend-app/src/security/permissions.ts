import type { Core } from '@strapi/strapi';
import { ROLE_TYPES } from './roles';

/**
 * Logged-in roles. Each one gets the same base permissions and restrictions as
 * `authenticated`, because a user only receives the permissions of their own role.
 */
const LOGGED_IN_ROLES = ['authenticated', ROLE_TYPES.courseAdmin, ROLE_TYPES.workspaceAdmin];

/**
 * Permissions that must NEVER be granted, enforced on every boot.
 *
 * Permissions live in the database and can be toggled from the admin panel,
 * so they are easy to enable by accident. This list is revoked at startup to
 * keep every environment consistent. To intentionally grant one of these
 * again, remove it from this list first.
 *
 * The admin roles also keep these restrictions: the generic CRUD endpoints have
 * no workspace/ownership checks, so admin features must use dedicated endpoints.
 */
const BASE_FORBIDDEN: string[] = [
  // Account takeover: lets any user change any other user's email/password/Exp.
  'plugin::users-permissions.user.update',
  // Leaks every user's email across workspaces. The app only needs /users/me.
  'plugin::users-permissions.user.find',
  'plugin::users-permissions.user.findOne',
  'plugin::users-permissions.user.count',
  'plugin::users-permissions.user.create',
  'plugin::users-permissions.user.destroy',
  'plugin::users-permissions.role.find',
  'plugin::users-permissions.role.findOne',
  'plugin::users-permissions.permissions.getPermissions',
  // Lets any user edit any course.
  'api::curso.curso.create',
  'api::curso.curso.update',
  'api::curso.curso.delete',
  'api::leccion.leccion.create',
  'api::leccion.leccion.update',
  'api::leccion.leccion.delete',
  'api::certificado.certificado.create',
  'api::certificado.certificado.update',
  'api::certificado.certificado.delete',
  'api::marca.marca.create',
  'api::marca.marca.update',
  'api::marca.marca.delete',
  'api::workspace.workspace.create',
  'api::workspace.workspace.update',
  'api::workspace.workspace.delete',
  // XP is now granted server-side when a lesson is completed.
  'api::ranking.ranking.addExp',
  'plugin::users-permissions.auth.register',
];

const BASE_REQUIRED: string[] = [
  'plugin::users-permissions.user.me',
  'api::ranking.ranking.getRanking',
  'api::ranking.ranking.getProgress',
  'api::ranking.ranking.updateProgress',
  'api::ranking.ranking.startCourse',
  'api::ranking.ranking.updateProfile',
  'api::ranking.ranking.resetCourse',
  'api::vida.vida.get',
  'api::vida.vida.lose',
  'api::vida.vida.recharge',
  'api::vida.vida.buy',
  'api::curso.curso.find',
  'api::curso.curso.findOne',
  'api::leccion.leccion.find',
  'api::leccion.leccion.findOne',
  'api::certificado.certificado.find',
  'api::certificado.certificado.findOne',
  'api::certificado.certificado.verify',
  'api::workspace.workspace.find',
  'api::workspace.workspace.findOne',
  'api::help.help.find',
  'api::help.help.findOne',
  'api::marca.marca.find',
  'api::marca.marca.findOne',
];

/** Campus course admin endpoints: only course_admin gets them. */
const COURSE_ADMIN_ACTIONS: string[] = [
  'api::curso.curso.adminList',
  'api::curso.curso.adminGet',
  'api::curso.curso.adminCreate',
  'api::curso.curso.adminUpdate',
  'api::curso.curso.adminLessons',
  'api::curso.curso.adminReorderLessons',
  'api::curso.curso.adminUpdateLesson',
  'api::curso.curso.adminGetLesson',
  'api::curso.curso.adminCreateLesson',
  'api::curso.curso.adminDeleteLesson',
  'api::curso.curso.adminExport',
  'api::curso.curso.adminImport',
  'api::curso.curso.adminImportInto',
  'api::curso.curso.adminDelete',
  'api::curso.curso.adminSetVisibility',
  'api::marca.marca.adminList',
  'api::marca.marca.adminCreate',
  'api::marca.marca.adminUpdate',
  // AI assist: MCP tokens for the course admin (src/ai-assist/linked-admin.ts).
  'api::ai-assist.ai-assist.listTokens',
  'api::ai-assist.ai-assist.createToken',
  'api::ai-assist.ai-assist.revokeToken',
];

/**
 * Issued certificates list: both admin roles. The controller scopes it, so a
 * workspace_admin only gets the students of their own workspace.
 */
const CERTIFICATE_ADMIN_ACTIONS: string[] = [
  'api::certificado.certificado.adminList',
  'api::certificado.certificado.adminFilters',
];

/** Campus workspace admin endpoints, scoped to the admin's own workspace: only workspace_admin gets them. */
const WORKSPACE_ADMIN_ACTIONS: string[] = [
  'api::workspace-admin.workspace-admin.summary',
  'api::workspace-admin.workspace-admin.listUsers',
  'api::workspace-admin.workspace-admin.createUser',
  'api::workspace-admin.workspace-admin.updateUser',
  'api::workspace-admin.workspace-admin.listCourses',
  'api::workspace-admin.workspace-admin.setCourseEnabled',
  'api::workspace-admin.workspace-admin.getBranding',
  'api::workspace-admin.workspace-admin.updateBranding',
];

const FORBIDDEN_PERMISSIONS: Record<string, string[]> = {
  ...Object.fromEntries(LOGGED_IN_ROLES.map((role) => [role, BASE_FORBIDDEN])),
  authenticated: [...BASE_FORBIDDEN, ...COURSE_ADMIN_ACTIONS, ...CERTIFICATE_ADMIN_ACTIONS, ...WORKSPACE_ADMIN_ACTIONS],
  [ROLE_TYPES.courseAdmin]: [...BASE_FORBIDDEN, ...WORKSPACE_ADMIN_ACTIONS],
  [ROLE_TYPES.workspaceAdmin]: [...BASE_FORBIDDEN, ...COURSE_ADMIN_ACTIONS],
  public: [
    ...COURSE_ADMIN_ACTIONS,
    ...CERTIFICATE_ADMIN_ACTIONS,
    ...WORKSPACE_ADMIN_ACTIONS,
    // Course content (including game answers) must require login.
    'api::curso.curso.find',
    'api::curso.curso.findOne',
    'api::leccion.leccion.find',
    'api::leccion.leccion.findOne',
    'api::certificado.certificado.find',
    'api::certificado.certificado.findOne',
    'api::ranking.ranking.getRanking',
    // Accounts are created by an admin and assigned to a workspace.
    'plugin::users-permissions.auth.register',
  ],
};

/**
 * Permissions the app needs to work, granted on every boot if missing.
 * Keeps any environment (new DB, staging, prod) consistent with the code.
 */
const REQUIRED_PERMISSIONS: Record<string, string[]> = {
  ...Object.fromEntries(LOGGED_IN_ROLES.map((role) => [role, BASE_REQUIRED])),
  [ROLE_TYPES.courseAdmin]: [...BASE_REQUIRED, ...COURSE_ADMIN_ACTIONS, ...CERTIFICATE_ADMIN_ACTIONS],
  [ROLE_TYPES.workspaceAdmin]: [...BASE_REQUIRED, ...CERTIFICATE_ADMIN_ACTIONS, ...WORKSPACE_ADMIN_ACTIONS],
  public: [
    // Tenant branding by subdomain before login, and public certificate verification.
    'api::workspace.workspace.find',
    'api::workspace.workspace.findOne',
    'api::certificado.certificado.verify',
  ],
};

const PERMISSION_UID = 'plugin::users-permissions.permission';
// Join table between permissions and roles (same name on SQLite/Postgres/MySQL).
const PERMISSION_ROLE_LINK_TABLE = 'up_permissions_role_lnk';

export async function enforceSecurity(strapi: Core.Strapi) {
  const knex = strapi.db.connection;

  for (const roleType of new Set([...Object.keys(FORBIDDEN_PERMISSIONS), ...Object.keys(REQUIRED_PERMISSIONS)])) {
    const role = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: roleType } });
    if (!role) continue;

    // 1. Revoke forbidden permissions. A permission row can be linked to several
    //    roles (older seed scripts did that), so unlink only THIS role and delete
    //    the row only when no role uses it anymore.
    const forbidden = FORBIDDEN_PERMISSIONS[roleType] || [];
    if (forbidden.length > 0) {
      const granted = await knex(PERMISSION_ROLE_LINK_TABLE)
        .join('up_permissions', 'up_permissions.id', `${PERMISSION_ROLE_LINK_TABLE}.permission_id`)
        .where(`${PERMISSION_ROLE_LINK_TABLE}.role_id`, role.id)
        .whereIn('up_permissions.action', forbidden)
        .select('up_permissions.id as id', 'up_permissions.action as action');

      if (granted.length > 0) {
        const ids = granted.map((p: any) => p.id);
        await knex(PERMISSION_ROLE_LINK_TABLE).where('role_id', role.id).whereIn('permission_id', ids).del();

        const stillLinked = await knex(PERMISSION_ROLE_LINK_TABLE).whereIn('permission_id', ids).distinct('permission_id');
        const linkedIds = new Set(stillLinked.map((r: any) => r.permission_id));
        const orphanIds = ids.filter((id: number) => !linkedIds.has(id));
        if (orphanIds.length > 0) {
          await strapi.db.query(PERMISSION_UID).deleteMany({ where: { id: { $in: orphanIds } } });
        }

        strapi.log.warn(
          `[security] Revoked ${granted.length} forbidden permission(s) from role "${roleType}": ${granted
            .map((p: any) => p.action)
            .join(', ')}`
        );
      }
    }

    // 2. Grant required permissions that are missing.
    const required = REQUIRED_PERMISSIONS[roleType] || [];
    if (required.length > 0) {
      const existing = await knex(PERMISSION_ROLE_LINK_TABLE)
        .join('up_permissions', 'up_permissions.id', `${PERMISSION_ROLE_LINK_TABLE}.permission_id`)
        .where(`${PERMISSION_ROLE_LINK_TABLE}.role_id`, role.id)
        .whereIn('up_permissions.action', required)
        .select('up_permissions.action as action');
      const existingActions = new Set(existing.map((p: any) => p.action));
      const missing = required.filter((action) => !existingActions.has(action));

      for (const action of missing) {
        await strapi.db.query(PERMISSION_UID).create({ data: { action, role: role.id } });
      }
      if (missing.length > 0) {
        strapi.log.info(`[security] Granted ${missing.length} required permission(s) to role "${roleType}": ${missing.join(', ')}`);
      }
    }
  }

  // 3. Disable public self-registration.
  const store = strapi.store({ type: 'plugin', name: 'users-permissions', key: 'advanced' });
  const advanced = ((await store.get()) as Record<string, unknown>) || {};
  if (advanced.allow_register !== false) {
    await store.set({ value: { ...advanced, allow_register: false } });
    strapi.log.warn('[security] Public registration disabled (users-permissions allow_register=false).');
  }
}
