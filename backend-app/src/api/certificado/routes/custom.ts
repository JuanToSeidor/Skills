export default {
  routes: [
    {
      // Campus admins: issued certificates (course_admin: all; workspace_admin: own workspace).
      method: 'GET',
      path: '/admin/certificados',
      handler: 'certificado.adminList',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      // Campus admins: filter options (courses and workspaces with counts).
      method: 'GET',
      path: '/admin/certificados/filtros',
      handler: 'certificado.adminFilters',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/certificados/verify/:codigo',
      handler: 'certificado.verify',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
