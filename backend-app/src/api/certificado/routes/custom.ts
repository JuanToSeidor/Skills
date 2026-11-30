export default {
  routes: [
    {
      // Campus course admin: every issued certificate.
      method: 'GET',
      path: '/admin/certificados',
      handler: 'certificado.adminList',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      // Campus course admin: filter options (courses and workspaces with counts).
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
