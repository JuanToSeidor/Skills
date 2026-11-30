import type { Core } from '@strapi/strapi';

/**
 * Custom users-permissions roles used by the campus app.
 *
 * A users-permissions user has exactly one role and only gets that role's
 * permissions, so these roles also receive the base permissions of
 * `authenticated` (see src/security/permissions.ts) on top of their own.
 */
export const ROLE_TYPES = {
  courseAdmin: 'course_admin',
  workspaceAdmin: 'workspace_admin',
} as const;

const CUSTOM_ROLES = [
  {
    type: ROLE_TYPES.courseAdmin,
    name: 'Administrador de cursos',
    description: 'Crea y edita cursos, módulos y lecciones desde el campus, sin acceso al panel de Strapi.',
  },
  {
    type: ROLE_TYPES.workspaceAdmin,
    name: 'Administrador de workspace',
    description: 'Gestiona los usuarios y la personalización de su workspace desde el campus.',
  },
];

/** Create the custom roles if they do not exist yet. Existing roles are left untouched. */
export async function ensureRoles(strapi: Core.Strapi) {
  for (const role of CUSTOM_ROLES) {
    const existing = await strapi.db.query('plugin::users-permissions.role').findOne({ where: { type: role.type } });
    if (existing) continue;

    await strapi.db.query('plugin::users-permissions.role').create({ data: role });
    strapi.log.info(`[security] Created role "${role.type}" (${role.name}).`);
  }
}
