/**
 * Brand admin routes, used by the campus "Marcas" page of the course admin.
 * Only the course_admin role is granted these actions (see src/security/permissions.ts).
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/admin/marcas',
      handler: 'marca.adminList',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'POST',
      path: '/admin/marcas',
      handler: 'marca.adminCreate',
      config: { policies: [], middlewares: [] },
    },
    {
      method: 'PUT',
      path: '/admin/marcas/:documentId',
      handler: 'marca.adminUpdate',
      config: { policies: [], middlewares: [] },
    },
  ],
};
