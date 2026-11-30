/**
 * Carga la guía del estudiante en el Centro de Ayuda (/campus/ayuda).
 * Uso (con Strapi detenido):  node seed_help_docs.js
 *
 * - Actualiza los artículos existentes por documentId (mismo tema, contenido corregido).
 * - Crea los artículos nuevos si no existen (busca por título).
 * - Publica todo, primero las categorías y luego los artículos, para que la relación Padre quede publicada.
 * Las imágenes y videos se sirven desde el frontend en /ayuda/* (App/public/ayuda).
 */
const { createStrapi, compileStrapi } = require('@strapi/strapi');

const UID = 'api::help.help';
const img = (file, alt) => `![${alt}](/ayuda/${file})`;

// Categorías existentes
const CAT = {
  general: 'gm0fomoj9voerzs1faap323i',
  cursos: 'l45dppwjvv2xdx77q7sq8umb',
  cuenta: 'snf67guj0rk9ey367hlbzoxn',
};

const ARTICLES = [
  // ── General ──────────────────────────────────────────────
  {
    documentId: 'n5cesao2s0pv8n577hgk2vcc', cat: 'general', Order: 1,
    Title: '¿Qué es Skills?',
    Content: `Skills es la plataforma de capacitación gamificada de SEIDOR Analytics: cursos en video, juegos de repaso, vidas, puntos y certificados verificables.

Cada usuario pertenece a un **workspace** (normalmente, su empresa). Solo ves los cursos asignados a tu workspace.

- **Aprende** con lecciones en video y contenido de apoyo.
- **Practica** con juegos al final de cada módulo.
- **Certifícate** al completar el curso, con un certificado que cualquiera puede verificar.`,
  },
  {
    Title: 'Iniciar sesión', cat: 'general', Order: 2,
    Content: `Entras con el usuario y la contraseña que te da el administrador. Skills no tiene registro abierto.

1. Abre el sitio y pulsa **Ingresar**, arriba a la derecha.
2. Escribe tu usuario o correo en **User or email** y tu contraseña en **Password**. Esta pantalla está en inglés.
3. Pulsa **Log in**. Entrarás al campus.

${img('02-login.png', 'Pantalla de inicio de sesión')}

> [!NOTE]
> Si olvidaste tu contraseña, pide al administrador que la restablezca. No hay recuperación automática.

Si entras desde el subdominio de tu empresa, verás su logo y solo podrán entrar usuarios de ese workspace.`,
  },
  {
    Title: 'Panel principal', cat: 'general', Order: 3,
    Content: `El panel principal (**Home**) resume tu avance:

- **Tiempo total de estudio**, **Lecciones completadas** y **Puntos de experiencia**.
- **Ranking global**: los estudiantes de tu workspace ordenados por XP.
- **Tus cursos**: los cursos que ya empezaste, con su barra de progreso.

${img('10-dashboard.png', 'Panel principal del estudiante')}

| Menú lateral | Qué hace |
| --- | --- |
| Home | Vuelve al panel principal |
| Cursos | Muestra tus cursos y los disponibles para empezar |
| Certificados | Muestra tus certificados obtenidos |
| Ayuda | Abre este Centro de Ayuda |
| Guia recomendada y Foro | Todavía no están disponibles |
| Engranaje junto a tu nombre | Abre tu perfil |
| Cerrar sesión | Sale de la plataforma |`,
  },
  {
    documentId: 'difptwa0r0tgvx564m90gyxe', cat: 'general', Order: 4,
    Title: 'XP, Bolts y vidas',
    Content: `Skills usa tres indicadores para premiar tu avance:

| Indicador | Cómo se gana | Para qué sirve |
| --- | --- | --- |
| XP (puntos de experiencia) | +10 la primera vez que completas cada lección | Define tu lugar en el ranking. Se ve junto al rayo en el panel principal |
| Bolts | Empiezas con 100 y ganas +10 por cada lección nueva | Comprar vidas. Se ven junto al rayo dentro de un curso |
| Vidas | 5 por módulo | Cada respuesta incorrecta en un juego resta una |

Repetir una lección ya completada no vuelve a dar XP ni Bolts.

> [!TIP]
> Las vidas se compran con **Bolts**, no con XP: 3 vidas cuestan 15 Bolts.`,
  },
  // ── Cursos ───────────────────────────────────────────────
  {
    documentId: 'z140iy4m0rsxjlccngchi5le', cat: 'cursos', Order: 1,
    Title: '¿Cómo empezar un curso?',
    Content: `1. En el menú, entra a **Cursos**.
2. Baja hasta **Cursos disponibles** y, en la tarjeta del curso, pulsa **Empezar**. El curso pasa a **Tus cursos**.
3. Pulsa la tarjeta para ver el **Mapa de Aprendizaje** y luego **Continuar Curso**.

${img('20-cursos-disponibles.png', 'Cursos disponibles con el botón Empezar')}

${img('v1-iniciar-curso.webm', 'Video: cómo empezar un curso (12 s)')}`,
  },
  {
    documentId: 'h0rl8c3tz17dx5m0361k3oik', cat: 'cursos', Order: 2,
    Title: 'Tus Cursos vs Cursos Disponibles',
    Content: `En **Cursos** verás dos listas:

- **Tus cursos**: los que ya empezaste. Aquí se guarda tu progreso y puedes continuar donde lo dejaste.
- **Cursos disponibles**: los cursos de tu workspace que todavía no empezaste. Tienen el botón **Empezar**.

Si no encuentras un curso, baja por la página: los cursos disponibles aparecen debajo de los tuyos. Si tampoco está ahí, tu workspace no tiene acceso a ese curso; consúltalo con el administrador.`,
  },
  {
    documentId: 'utzhj8322xnj7k5c4q9mr7ho', cat: 'cursos', Order: 3,
    Title: 'Estructura de una lección',
    Content: `Un curso se recorre en orden: cada lección se desbloquea al completar la anterior.

El panel **Contenido del curso** muestra:

1. **Presentación del curso**: introducción general, siempre disponible.
2. **Módulos**: lecciones principales con video y contenido.
3. **Sublecciones**: dentro de cada módulo, normalmente juegos de repaso.
4. **Certificado de finalización**: se desbloquea al terminar la última lección.

${img('24-leccion-video.png', 'Lección con video y el panel Contenido del curso')}

### Cuándo se completa una lección

- **Con video o audio**: al terminar de reproducirlo. Después, una cuenta de 5 segundos te lleva a la siguiente.
- **Solo de texto**: al llegar al final del contenido.
- **Con juegos**: solo al terminar los juegos; ver la teoría no basta.

Usa **Buscar lección...** para encontrar una lección por nombre y la pestaña **Progreso** para ver tu avance como un mapa.

${img('34-mapa-progreso.png', 'Pestaña Progreso con el mapa del curso')}`,
  },
  {
    documentId: 'lg37s3iwfgffqgdz7vkj0aiz', cat: 'cursos', Order: 4,
    Title: 'Tipos de Juegos',
    Content: `Cada pregunta la presenta Tim Skills, la mascota. Una respuesta incorrecta se marca en rojo y resta una vida. Al final de la ronda, las preguntas falladas se repiten en **¡Vamos a repasar tus errores!**.

| Juego | Cómo se juega |
| --- | --- |
| Opción múltiple | Elige la respuesta correcta entre varias opciones |
| Completar frases | Arrastra cada palabra al hueco que corresponde |
| Emparejar | Une cada concepto con su definición; se muestran 4 parejas a la vez |
| Contrarreloj | Responde el máximo de preguntas antes de que acabe el tiempo. Cada error resta 3 s y cada 3 errores, una vida |
| Simulación Crestone | Crea una conexión en un simulador de Crestone con los datos que pide la misión |

${img('27-juego-inicio.png', 'Pregunta de opción múltiple')}

${img('28-juego1-error-seleccion.png', 'Respuesta incorrecta: las vidas bajan de 5 a 4')}

${img('28-juego1-fin.png', 'Pantalla final con XP, racha y tiempo')}

Al terminar puedes pulsar **Repetir** o **Siguiente lección**.

${img('v2-leccion-y-juego.webm', 'Video: lección con video y juego de repaso (43 s)')}`,
  },
  {
    Title: 'Si te quedas sin vidas', cat: 'cursos', Order: 5,
    Content: `Tienes 5 vidas por módulo y no se recuperan solas con el tiempo. Al llegar a 0 aparece **¡Te has quedado sin vidas!**, con dos opciones:

- **Recarga gratuita diaria**: pulsa **Ver teoría** y mira el video o lee el contenido completo para recuperar las 5 vidas. Puedes hacerlo hasta 3 veces al día por módulo.
- **Comprar vidas**: 3 vidas por 15 Bolts, sin pasar de 5.

> [!NOTE]
> Quedarte sin vidas no borra tu progreso.`,
  },
  {
    Title: 'No intentes saltar al certificado', cat: 'cursos', Order: 6,
    Content: `Si pulsas **Certificado de finalización** antes de terminar el curso, aparece **¿Estás seguro?**. Pulsa **Regresar a mi lección**.

${img('40-trampa-certificado.png', 'Aviso al intentar saltar al certificado')}

> [!WARNING]
> Si eliges **Sí, quiero saltarme la capacitación**, recibes una penalización: se borra tu progreso en ese curso, tus vidas y tu tiempo de estudio, y tus Bolts quedan en 0. Tu XP se conserva.`,
  },
  {
    Title: 'Certificados', cat: 'cursos', Order: 7,
    Content: `Al completar todas las lecciones de un curso, Skills emite tu certificado automáticamente, con un código único verificable.

1. Abre **Certificado de finalización** en el panel del curso. Verás **¡Tu certificado está listo!**.
2. Pulsa **Ir a mis Certificados**.

${img('32-certificado-listo.png', 'Certificado de finalización desbloqueado')}

En **Certificados**:

- **Ver** abre el certificado, con tu nombre, el curso y un código QR.
- **Compartir** copia el enlace de verificación.
- **Descargar PDF** abre la impresión del navegador; elige "Guardar como PDF".

${img('35-certificado-detalle.png', 'Detalle del certificado')}

El enlace de verificación abre una página pública, sin iniciar sesión, que muestra **Certificado Verificado Oficialmente** si el código es válido.

${img('36-verificacion-publica.png', 'Página pública de verificación')}

${img('v3-certificado.webm', 'Video: del mapa de progreso al certificado (20 s)')}`,
  },
  // ── Mi Cuenta y Workspace ────────────────────────────────
  {
    documentId: 'r58alpo823twley5yzhe68wq', cat: 'cuenta', Order: 1,
    Title: 'Editar mi Perfil',
    Content: `Pulsa el engranaje junto a tu nombre, abajo en el menú lateral:

1. Cambia tu **Nombre** y **Apellido**, o escribe una **Nueva Contraseña** de al menos 6 caracteres, dos veces.
2. Pulsa **Guardar Cambios**.
3. Escribe tu contraseña actual en **Confirmación de Seguridad** y pulsa **Confirmar**.

${img('15-perfil.png', 'Mi Perfil')}`,
  },
  {
    documentId: 'f86yaptgo724lz63w0212rt6', cat: 'cuenta', Order: 2,
    Title: 'Workspace de mi empresa',
    Content: `Tu **workspace** es la organización a la que perteneces. Lo ves en tu perfil.

- Define qué cursos puedes tomar.
- El **Ranking global** compara tu XP solo con los estudiantes de tu mismo workspace.
- Si entras desde el subdominio de tu empresa, verás su logo en el inicio de sesión.

Si te falta un curso o estás en el workspace equivocado, contacta al administrador.`,
  },
  {
    Title: 'Problemas frecuentes', cat: 'cuenta', Order: 3,
    Content: `| Problema | Solución |
| --- | --- |
| No encuentro un curso | Baja hasta **Cursos disponibles**. Si no está, pide al administrador acceso para tu workspace |
| La lección no se completa | Termina el video completo o, si tiene juegos, termina el juego |
| Una lección tiene candado | Completa primero la lección anterior |
| Olvidé mi contraseña | Pide al administrador que la restablezca |
| Perdí mi progreso y mis Bolts | Probablemente elegiste saltarte la capacitación. Contacta al administrador |`,
  },
];

async function main() {
  const app = await createStrapi(await compileStrapi()).load();
  app.log.level = 'error';
  const docs = app.documents(UID);
  try {
    for (const id of Object.values(CAT)) await docs.publish({ documentId: id });
    for (const a of ARTICLES) {
      const data = { Title: a.Title, Content: a.Content, Order: a.Order, Padre: CAT[a.cat] };
      let documentId = a.documentId;
      if (!documentId) {
        const found = await docs.findFirst({ filters: { Title: a.Title } });
        documentId = found?.documentId;
      }
      if (documentId) {
        await docs.update({ documentId, data });
      } else {
        documentId = (await docs.create({ data })).documentId;
      }
      await docs.publish({ documentId });
      console.log(`✔ ${a.cat} / ${a.Title}`);
    }
  } finally {
    await app.destroy().catch(() => {});
  }
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
