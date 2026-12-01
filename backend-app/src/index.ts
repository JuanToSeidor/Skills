import { Core } from '@strapi/strapi';
import { enforceSecurity } from './security/permissions';
import { ensureRoles } from './security/roles';
import { ensureUserWorkspaceLinks } from './security/workspace-links';
import { migrateProgressToDocumentIds } from './migrations/progress-document-ids';
import { ensureAiAssistRole, syncLinkedAdmins, watchCampusUsers } from './ai-assist/linked-admin';

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // Roles must exist before their permissions are enforced.
    await ensureRoles(strapi);
    await enforceSecurity(strapi);
    await migrateProgressToDocumentIds(strapi);
    // Before anything publishes a workspace: users linked only to its published version would lose it.
    await ensureUserWorkspaceLinks(strapi);
    await ensureAiAssistRole(strapi);
    await syncLinkedAdmins(strapi);
    watchCampusUsers(strapi);


    // Check if help entries already exist
    const count = await strapi.documents('api::help.help').count({});
    if (count === 0) {
      strapi.log.info('Seeding Help/Ayuda documentation...');

      // 1. General Category
      const catGeneral = await strapi.documents('api::help.help').create({
        data: {
          Title: 'General',
          Content: '# Sección General\n\nAquí encontrarás información general sobre el funcionamiento de la plataforma.',
          Order: 1,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: '¿Qué es Skills?',
          Content: 'Skills es una plataforma de capacitación empresarial interactiva que te permite adquirir conocimientos técnicos y habilidades de producto de forma dinámica.\n\nEn la plataforma podrás:\n- Acceder a cursos asignados a tu empresa.\n- Completar lecciones formadas por videos, material teórico y lecturas.\n- Jugar desafíos interactivos para consolidar tu aprendizaje.\n- Competir en el ranking global de tu organización.',
          Order: 1,
          Padre: catGeneral.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: '¿Cómo empezar un curso?',
          Content: 'Para comenzar un curso:\n1. Ve a la pestaña **Cursos** en el menú lateral.\n2. En la sección **Cursos Disponibles**, busca el curso que te interese.\n3. Haz clic en el botón **Empezar**.\n4. El curso se moverá automáticamente a **Tus Cursos** y podrás empezar a cursar sus lecciones.',
          Order: 2,
          Padre: catGeneral.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Puntos de Experiencia (Exp)',
          Content: 'Los Puntos de Experiencia (Exp) reflejan tu progreso y esfuerzo en la plataforma.\n\n- Obtienes Exp al finalizar lecciones y jugar actividades interactivas.\n- Tus puntos Exp acumulados determinan tu puesto en el **Ranking Global** de tu Workspace.\n- Adicionalmente, puedes usar tus Exp para comprar vidas si las agotas durante un juego.',
          Order: 3,
          Padre: catGeneral.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      // 2. Cursos Category
      const catCursos = await strapi.documents('api::help.help').create({
        data: {
          Title: 'Cursos',
          Content: '# Sección de Cursos\n\nDetalles sobre el cursado, lecciones y dinámicas de gamificación.',
          Order: 2,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Tus Cursos vs Cursos Disponibles',
          Content: 'En la sección de cursos verás dos categorías claras:\n\n- **Tus Cursos:** Son los cursos que has iniciado personalmente. Aquí se guarda tu progreso, tus lecciones completadas y puedes continuar donde lo dejaste.\n- **Cursos Disponibles:** Son los cursos del catálogo general de tu Workspace que todavía no has empezado. Tienen un botón **Empezar** que te permite activarlos en tu cuenta.',
          Order: 1,
          Padre: catCursos.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Estructura de una lección',
          Content: 'Cada lección consta de:\n1. **Material de estudio:** Un reproductor de video o audio acompañado de un texto explicativo con formato enriquecido.\n2. **Actividades interactivas:** Un conjunto de desafíos tipo juego que debes completar para marcar la lección como terminada.',
          Order: 2,
          Padre: catCursos.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Tipos de Juegos',
          Content: 'Para finalizar las lecciones, enfrentarás distintos desafíos:\n\n- **Multiple Choice:** Selecciona la respuesta correcta entre varias opciones.\n- **Fill in the Blanks:** Arrastra y suelta las palabras en los espacios vacíos para completar la frase correcta.\n- **Matching Pairs:** Asocia conceptos a la izquierda con sus definiciones correctas a la derecha.',
          Order: 3,
          Padre: catCursos.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      // 3. Cuenta y Workspace Category
      const catCuenta = await strapi.documents('api::help.help').create({
        data: {
          Title: 'Mi Cuenta y Workspace',
          Content: '# Sección de Cuenta\n\nConfiguraciones personales y aislamiento por empresa.',
          Order: 3,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Editar mi Perfil',
          Content: 'Puedes actualizar tu nombre real (nombre y apellido) y cambiar tu contraseña en cualquier momento:\n1. Haz clic en el botón de **engranaje** (gear) en tu bloque de usuario abajo en la barra lateral.\n2. Completa los campos en el formulario.\n3. Haz clic en **Guardar Cambios**.\n4. Escribe tu contraseña actual en el modal de seguridad para confirmar.',
          Order: 1,
          Padre: catCuenta.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      await strapi.documents('api::help.help').create({
        data: {
          Title: 'Workspace de mi empresa',
          Content: 'Skills aísla a los usuarios y contenidos según su organización:\n\n- Accederás a la plataforma a través de un subdominio específico asignado a tu empresa (ej. `seidora.localhost`).\n- Solo podrás ver a los usuarios, cursos y rankings del Workspace de tu empresa para mayor privacidad y enfoque.',
          Order: 2,
          Padre: catCuenta.documentId,
          publishedAt: new Date().toISOString(),
        } as any
      });

      strapi.log.info('Successfully seeded Help/Ayuda documentation!');
    }
  },
};
