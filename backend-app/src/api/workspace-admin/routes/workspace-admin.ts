/**
 * Workspace admin routes, used by the campus "Usuarios" page.
 * Only the workspace_admin role is granted these actions (see src/security/permissions.ts),
 * and every handler is scoped to the admin's own workspace.
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/workspace-admin/resumen',
      handler: 'workspace-admin.summary',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/workspace-admin/usuarios',
      handler: 'workspace-admin.listUsers',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/workspace-admin/usuarios',
      handler: 'workspace-admin.createUser',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'PUT',
      path: '/workspace-admin/usuarios/:id',
      handler: 'workspace-admin.updateUser',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/workspace-admin/cursos',
      handler: 'workspace-admin.listCourses',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'PUT',
      path: '/workspace-admin/cursos/:documentId',
      handler: 'workspace-admin.setCourseEnabled',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'GET',
      path: '/workspace-admin/personalizacion',
      handler: 'workspace-admin.getBranding',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'PUT',
      path: '/workspace-admin/personalizacion',
      handler: 'workspace-admin.updateBranding',
      config: { policies: [], middlewares: [] },
    },
  ],
};
