/**
 * Course admin routes, used by the campus "Administrador de cursos".
 * Only the course_admin role is granted these actions (see src/security/permissions.ts).
 */
export default {
  routes: [
    {
      method: 'GET',
      path: '/admin/cursos',
      handler: 'curso.adminList',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/admin/cursos',
      handler: 'curso.adminCreate',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/admin/cursos/:documentId',
      handler: 'curso.adminGet',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path: '/admin/cursos/:documentId',
      handler: 'curso.adminUpdate',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'DELETE',
      path: '/admin/cursos/:documentId',
      handler: 'curso.adminDelete',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path: '/admin/cursos/:documentId/visibilidad',
      handler: 'curso.adminSetVisibility',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/admin/cursos/:documentId/lecciones',
      handler: 'curso.adminLessons',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path: '/admin/cursos/:documentId/lecciones/orden',
      handler: 'curso.adminReorderLessons',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path: '/admin/cursos/:documentId/lecciones/:lessonId',
      handler: 'curso.adminUpdateLesson',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/admin/cursos/:documentId/lecciones',
      handler: 'curso.adminCreateLesson',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/admin/cursos/:documentId/lecciones/:lessonId',
      handler: 'curso.adminGetLesson',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'DELETE',
      path: '/admin/cursos/:documentId/lecciones/:lessonId',
      handler: 'curso.adminDeleteLesson',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/admin/cursos/importar',
      handler: 'curso.adminImport',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'GET',
      path: '/admin/cursos/:documentId/exportar',
      handler: 'curso.adminExport',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'POST',
      path: '/admin/cursos/:documentId/importar',
      handler: 'curso.adminImportInto',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};
