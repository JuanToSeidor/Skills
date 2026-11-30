/**
 * Crea un curso básico de demo ("Skills Express: Primeros pasos").
 * Uso (con Strapi detenido):  node seed_demo_course.js
 * Es idempotente: si el curso ya existe, lo elimina (con sus lecciones) y lo recrea.
 */
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const COURSE_TITLE = 'Skills Express: Primeros pasos';
const PLACEHOLDER_VIDEO = 'Cap1.mp4'; // reemplazar luego desde el admin
const THUMBNAIL = 'portada.png';
const WORKSPACES = ['SEIDOR Analytics', 'Workspace Demo'];

const opt = (texto, esCorrecta = false) => ({ texto, esCorrecta });

async function main() {
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';
  const docs = (uid) => app.documents(uid);
  const findFile = async (name) => {
    const f = await app.db.query('plugin::upload.file').findOne({ where: { name } });
    if (!f) throw new Error(`Archivo no encontrado en Media Library: ${name}`);
    return f.id;
  };

  try {
    // Limpieza previa (idempotencia)
    const existing = await docs('api::curso.curso').findMany({ filters: { Titulo: COURSE_TITLE } });
    for (const c of existing) {
      const lessons = await docs('api::leccion.leccion').findMany({ filters: { cursos: { documentId: c.documentId } } });
      for (const l of lessons) await docs('api::leccion.leccion').delete({ documentId: l.documentId });
      await docs('api::curso.curso').delete({ documentId: c.documentId });
      console.log(`Eliminado curso previo ${c.documentId} y ${lessons.length} lecciones`);
    }

    const videoId = await findFile(PLACEHOLDER_VIDEO);
    const thumbId = await findFile(THUMBNAIL);
    const workspaces = await docs('api::workspace.workspace').findMany({ filters: { nombre: { $in: WORKSPACES } } });

    const course = await docs('api::curso.curso').create({
      status: 'published',
      data: {
        Titulo: COURSE_TITLE,
        Nivel: 'Inicial',
        Public: true,
        DescripcionCorta: 'Un recorrido de 5 minutos por la experiencia de aprendizaje en Skills.',
        DescripcionLarga:
          'Conoce cómo funciona Skills: lecciones en video, módulos desbloqueables, juegos para reforzar lo aprendido, vidas, ranking y certificado al finalizar.',
        Contenido:
          '¡Bienvenido a Skills! 👋\n\nEste es un curso corto para conocer la plataforma. En pocos minutos verás cómo se estructura un curso, cómo avanzas por los módulos y cómo los juegos te ayudan a fijar lo aprendido.\n\n**Al terminar obtendrás tu certificado.** 🎓',
        Miniatura: [thumbId],
        Video: [videoId],
        workspaces: workspaces.map((w) => w.documentId),
      },
    });

    const createLesson = (data) =>
      docs('api::leccion.leccion').create({ status: 'published', data: { cursos: course.documentId, ...data } });

    // ── Módulo 1 ─────────────────────────────────────────────
    const m1 = await createLesson({
      Order: 1,
      Titulo: 'Bienvenida a Skills',
      Descripcion: 'Qué es Skills y cómo aprovecharlo.',
      Contenido:
        '## ¿Qué es Skills?\n\nSkills es la plataforma de aprendizaje de SEIDOR Analytics. Cada curso se organiza en **módulos**, y cada módulo combina:\n\n- 🎬 **Video** con la explicación principal\n- 📝 **Contenido** de apoyo para repasar\n- 🕹️ **Juegos** para poner a prueba lo aprendido\n\nMira el video y luego continúa con el juego para desbloquear el siguiente módulo.',
      Video: [videoId],
    });

    await createLesson({
      Order: 1,
      Titulo: '🕹️ Juguemos un poco',
      Descripcion: 'Pon a prueba lo que aprendiste en la bienvenida.',
      leccione: m1.documentId,
      Juego: [
        {
          __component: 'juegos.multiple-choice',
          titulo: 'Repaso rápido',
          subtitulo: 'Módulo 1 · Bienvenida',
          preguntas: [
            {
              pregunta: '¿Cómo se organiza un curso en Skills?',
              opciones: [opt('En módulos con video, contenido y juegos', true), opt('En un único PDF descargable'), opt('Solo en exámenes finales'), opt('En foros de discusión')],
            },
            {
              pregunta: '¿Para qué sirven los juegos dentro de un módulo?',
              opciones: [opt('Para reforzar lo aprendido y avanzar', true), opt('Para reemplazar los videos'), opt('Solo son decorativos'), opt('Para cambiar de curso')],
            },
          ],
        },
      ],
    });

    // ── Módulo 2 ─────────────────────────────────────────────
    const m2 = await createLesson({
      Order: 2,
      Titulo: 'Cómo avanzar en tu curso',
      Descripcion: 'Vidas, experiencia, ranking y certificado.',
      Contenido:
        '## Tu progreso\n\n- ❤️ **Vidas:** cada respuesta incorrecta en un juego consume una vida. Puedes recuperarlas con tus puntos de experiencia.\n- ⭐ **Experiencia (XP):** ganas puntos al completar lecciones y juegos.\n- 🏆 **Ranking:** compara tu avance con el de tus compañeros.\n- 🎓 **Certificado:** al completar el 100% de las lecciones, emites tu certificado al instante.',
    });

    await createLesson({
      Order: 1,
      Titulo: '🏁 Desafío final',
      Descripcion: 'Última prueba antes de tu certificado.',
      leccione: m2.documentId,
      Juego: [
        {
          __component: 'juegos.multiple-choice',
          titulo: 'Desafío final',
          subtitulo: 'Módulo 2 · Tu progreso',
          preguntas: [
            {
              pregunta: '¿Qué pasa cuando respondes mal en un juego?',
              opciones: [opt('Pierdes una vida', true), opt('Se reinicia el curso'), opt('Nada, no tiene efecto'), opt('Pierdes el certificado')],
            },
            {
              pregunta: '¿Cuándo obtienes el certificado?',
              opciones: [opt('Al completar el 100% de las lecciones', true), opt('Al ver el primer video'), opt('Al llegar al primer lugar del ranking'), opt('Al registrarte')],
            },
          ],
        },
      ],
    });

    console.log(`✅ Curso creado: "${COURSE_TITLE}" (documentId: ${course.documentId})`);
    console.log(`   Workspaces: ${workspaces.map((w) => w.nombre).join(', ') || '(ninguno)'}`);
  } finally {
    // El pool de SQLite puede abortar tareas de fondo al cerrar; no afecta los datos.
    await app.destroy().catch(() => {});
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
