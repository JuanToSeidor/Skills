import type { User } from '@/lib/api';

/**
 * Role types defined in the backend (backend-app/src/security/roles.ts).
 * Keep both lists in sync.
 */
export const ROLES = {
  courseAdmin: 'course_admin',
  workspaceAdmin: 'workspace_admin',
} as const;

export type RoleType = (typeof ROLES)[keyof typeof ROLES];

export function hasRole(user: User | null | undefined, allowed: readonly RoleType[]): boolean {
  const type = user?.role?.type;
  return !!type && (allowed as readonly string[]).includes(type);
}

/**
 * Admin pages of the campus and the roles that can open them.
 * The sidebar and the page guards both read from here.
 */
export const ADMIN_PAGES = [
  {
    label: 'Cursos',
    icon: 'bookmark',
    path: '/campus/admin/cursos',
    roles: [ROLES.courseAdmin],
  },
  {
    label: 'Marcas',
    icon: 'flag',
    path: '/campus/admin/marcas',
    roles: [ROLES.courseAdmin],
  },
  {
    label: 'Certificados',
    icon: 'certificate',
    path: '/campus/admin/certificados',
    // course_admin sees every workspace; workspace_admin only their own (scoped by the backend).
    roles: [ROLES.courseAdmin, ROLES.workspaceAdmin],
  },
  {
    label: 'AI assist',
    icon: 'magic',
    path: '/campus/admin/ai-assist',
    roles: [ROLES.courseAdmin],
  },
  {
    // Learning dashboard of the workspace: students, progress, study time, certificates.
    label: 'Resumen',
    icon: 'chartSimple',
    path: '/campus/admin/resumen',
    roles: [ROLES.workspaceAdmin],
  },
  {
    label: 'Usuarios',
    icon: 'users',
    path: '/campus/admin/usuarios',
    roles: [ROLES.workspaceAdmin],
  },
  {
    // The courses the workspace admin enables for their users (not the course editor).
    label: 'Cursos del workspace',
    icon: 'bookmark',
    path: '/campus/admin/catalogo',
    roles: [ROLES.workspaceAdmin],
  },
  {
    label: 'Personalización',
    icon: 'screenView',
    path: '/campus/admin/personalizacion',
    roles: [ROLES.workspaceAdmin],
  },
] as const;

export type AdminPage = (typeof ADMIN_PAGES)[number];

export function adminPagesFor(user: User | null | undefined): AdminPage[] {
  return ADMIN_PAGES.filter((page) => hasRole(user, page.roles));
}
