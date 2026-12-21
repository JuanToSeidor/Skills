/**
 * curso controller
 *
 * Courses are scoped to the user's workspace and never expose who is enrolled
 * or which certificates were issued.
 */

import { factories } from '@strapi/strapi';
import { andFilters, courseScopeFilter, getUserScope } from '../../../security/scope';
import { ROLE_TYPES } from '../../../security/roles';
import { canPreviewDrafts } from '../../../security/preview';
import { JUEGO_POPULATE, LESSON_TYPES, lessonType, toAdminGame, toDynamicZone, type LessonType } from '../../../course-admin/lesson-games';
import { sanitizeCertificadoConfig, sanitizeReglas } from '../../../course-admin/course-fields';
import { buildCourseFile, parseCourseFile, type CourseImport } from '../../../course-admin/course-import';

const UID = 'api::curso.curso';
const LESSON_UID = 'api::leccion.leccion';
const HIDDEN_RELATIONS = ['users', 'certificados', 'workspaces'];

function stripHidden(entity: any) {
  if (!entity || typeof entity !== 'object') return entity;
  const copy = { ...entity };
  for (const key of HIDDEN_RELATIONS) delete copy[key];
  return copy;
}

export default factories.createCoreController(UID, ({ strapi }) => ({
  async find(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);
    const scope = await getUserScope(strapi, user.id);
    // Course admins may list the drafts (every course, published or not) with ?status=draft.
    const drafts = await canPreviewDrafts(strapi, ctx, user);

    const { results, pagination } = await strapi.service(UID).find({
      ...sanitizedQuery,
      status: drafts ? 'draft' : 'published',
      filters: andFilters(sanitizedQuery.filters, courseScopeFilter(scope)),
    });

    const sanitizedResults: any = await this.sanitizeOutput(results, ctx);
    let data = (sanitizedResults || []).map(stripHidden);
    if (drafts) {
      // Tell apart never published courses (opened in preview) from published ones.
      const published = await strapi.documents(UID).findMany({
        status: 'published',
        fields: ['updatedAt'],
        filters: { documentId: { $in: data.map((c: any) => c.documentId) } },
        limit: -1,
      } as any);
      const publishedByDocId = new Map<string, any>(published.map((p: any) => [p.documentId, p]));
      data = data.map((c: any) => ({ ...c, estadoPublicacion: courseStatus(c, publishedByDocId.get(c.documentId)) }));
    }
    return this.transformResponse(data, { pagination });
  },

  async findOne(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    await this.validateQuery(ctx);
    const sanitizedQuery: any = await this.sanitizeQuery(ctx);
    const scope = await getUserScope(strapi, user.id);

    // Course editor preview: a course admin reads the saved draft of any course.
    const preview = await canPreviewDrafts(strapi, ctx, user);
    const entity = await strapi.documents(UID).findFirst({
      ...sanitizedQuery,
      status: preview ? 'draft' : 'published',
      filters: preview ? { documentId: ctx.params.id } : { documentId: ctx.params.id, ...courseScopeFilter(scope) },
    });
    if (!entity) return ctx.notFound();

    const sanitizedEntity = await this.sanitizeOutput(entity, ctx);
    return this.transformResponse(stripHidden(sanitizedEntity));
  },

  /**
   * Every course, drafts included, for the campus course admin.
   * The status mirrors the Strapi admin: "draft" (never published),
   * "modified" (draft edited after the last publish) or "published".
   */
  async adminList(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const fields = ['Titulo', 'DescripcionCorta', 'updatedAt', 'publishedAt'] as any;
    const [drafts, published, lessons] = await Promise.all([
      strapi.documents(UID).findMany({
        status: 'draft',
        fields,
        populate: { Miniatura: { fields: ['url', 'formats', 'alternativeText'] } } as any,
        sort: 'Titulo:asc',
        limit: -1,
      } as any),
      strapi.documents(UID).findMany({ status: 'published', fields: ['updatedAt'] as any, limit: -1 } as any),
      // Draft lessons (the latest edits), to count modules and lessons per course.
      strapi.documents(LESSON_UID).findMany({
        status: 'draft',
        fields: ['documentId'] as any,
        populate: { cursos: { fields: ['documentId'] }, leccione: { fields: ['documentId'] } } as any,
        limit: -1,
      } as any),
    ]);

    const publishedByDocId = new Map<string, any>(published.map((p: any) => [p.documentId, p]));
    // Per course: modules (top-level lessons) and lessons (the submodules inside them).
    const counts = new Map<string, { modulos: number; lecciones: number }>();
    for (const lesson of lessons as any[]) {
      const course = Array.isArray(lesson.cursos) ? lesson.cursos[0] : lesson.cursos;
      if (!course?.documentId) continue;
      const count = counts.get(course.documentId) ?? { modulos: 0, lecciones: 0 };
      if (lesson.leccione) count.lecciones += 1;
      else count.modulos += 1;
      counts.set(course.documentId, count);
    }

    const data = drafts.map((draft: any) => {
      const thumb = Array.isArray(draft.Miniatura) ? draft.Miniatura[0] : draft.Miniatura;
      return {
        id: draft.id,
        documentId: draft.documentId,
        titulo: draft.Titulo ?? '',
        descripcionCorta: draft.DescripcionCorta ?? '',
        miniatura: thumb
          ? {
              url: thumb.formats?.medium?.url ?? thumb.formats?.small?.url ?? thumb.url,
              thumbnailUrl: thumb.formats?.thumbnail?.url ?? thumb.url,
              alt: thumb.alternativeText ?? '',
            }
          : null,
        status: courseStatus(draft, publishedByDocId.get(draft.documentId)),
        updatedAt: draft.updatedAt,
        ...(counts.get(draft.documentId) ?? { modulos: 0, lecciones: 0 }),
      };
    });

    ctx.body = { data };
  },

  /** One course (its draft, which holds the latest edits) to load in the course editor. */
  async adminGet(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const media = { fields: ['url', 'mime', 'name'] };
    const [draft, published] = await Promise.all([
      strapi.documents(UID).findOne({
        documentId,
        status: 'draft',
        populate: { Miniatura: media, Video: media, Certificado: media, marca: { fields: ['id'] } },
      } as any),
      strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['updatedAt'] } as any),
    ]);
    if (!draft) return ctx.notFound();

    const d: any = draft;
    ctx.body = {
      data: {
        id: d.id,
        documentId: d.documentId,
        titulo: d.Titulo ?? '',
        descripcionCorta: d.DescripcionCorta ?? '',
        contenido: d.Contenido ?? '',
        certificadoConfig: d.CertificadoConfig ?? null,
        reglas: d.Reglas ?? null,
        marca: d.marca?.documentId ?? null,
        status: courseStatus(d, published),
        miniatura: toMedia(d.Miniatura),
        video: toMedia(d.Video),
        certificado: toMedia(d.Certificado),
      },
    };
  },

  /**
   * Create a course from the campus course creator.
   * multipart/form-data: `data` (JSON) + optional files `miniatura` (image), `video` (video)
   * and `certificado` (image used as the certificate template).
   */
  async adminCreate(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const form = await readCourseForm(strapi, ctx);
    if ('error' in form) return ctx.badRequest(form.error);

    const created = await strapi.documents(UID).create({ data: form.data as any });
    if (form.estado === 'published') {
      await strapi.documents(UID).publish({ documentId: created.documentId });
    }

    ctx.status = 201;
    ctx.body = { data: { id: created.id, documentId: created.documentId } };
  },

  /**
   * Update a course from the campus course editor. Same body as adminCreate, plus
   * `data.quitar` = { miniatura?, video?, certificado? } to remove the current file.
   * The draft is updated; then estado "published" publishes it and "draft" unpublishes it.
   */
  async adminUpdate(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const existing: any = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!existing) return ctx.notFound();

    const form = await readCourseForm(strapi, ctx);
    if ('error' in form) return ctx.badRequest(form.error);

    const data = { ...form.data };
    // A relation left out of `data` keeps its old value, so clear the brand explicitly.
    if (!('marca' in data)) data.marca = null;
    const quitar = form.input.quitar && typeof form.input.quitar === 'object' ? form.input.quitar : {};
    if (quitar.miniatura === true && !('Miniatura' in data)) data.Miniatura = [];
    if (quitar.video === true && !('Video' in data)) data.Video = [];
    if (quitar.certificado === true && !('Certificado' in data)) data.Certificado = null;

    await strapi.documents(UID).update({ documentId, status: 'draft', data } as any);

    const published = await strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['id'] } as any);
    if (form.estado === 'published') {
      await strapi.documents(UID).publish({ documentId });
      await publishDraftLessons(strapi, documentId);
    } else if (published) {
      await strapi.documents(UID).unpublish({ documentId });
    }

    ctx.body = { data: { id: existing.id, documentId } };
  },

  /**
   * Show or hide a course on the campus from the course list. Body: { visible: boolean }.
   * Showing publishes the course as it is in the editor (its latest saved edits);
   * hiding unpublishes it, like setting it to Borrador in the editor.
   */
  async adminSetVisibility(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const visible = ctx.request.body?.visible;
    if (typeof visible !== 'boolean') return ctx.badRequest('"visible" debe ser true o false.');

    const draft = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!draft) return ctx.notFound();
    const published = await strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['id'] } as any);

    if (visible) {
      await strapi.documents(UID).publish({ documentId });
      await publishDraftLessons(strapi, documentId);
    } else if (published) await strapi.documents(UID).unpublish({ documentId });

    const [newDraft, newPublished] = await Promise.all([
      strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['updatedAt'] } as any),
      strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['updatedAt'] } as any),
    ]);
    ctx.body = { data: { documentId, status: courseStatus(newDraft, newPublished) } };
  },

  /**
   * Delete a course and all its lessons. Refused while the course has issued
   * certificates: they must stay verifiable, so such a course can only be hidden.
   */
  async adminDelete(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const draft = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!draft) return ctx.notFound();

    const certificados = await strapi.db.query('api::certificado.certificado').count({
      where: { curso: { documentId } },
    });
    if (certificados > 0) {
      ctx.status = 409;
      ctx.body = {
        error: {
          status: 409,
          message: `El curso ya emitió ${certificados} certificado(s) y no se puede eliminar, porque dejarían de poder verificarse. Puedes ocultarlo para que los alumnos no lo vean.`,
        },
      };
      return;
    }

    const lessons = (await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { cursos: { documentId } },
      fields: ['documentId'],
      limit: -1,
    } as any)) as any[];
    for (const lesson of lessons) await strapi.documents(LESSON_UID).delete({ documentId: lesson.documentId });
    await strapi.documents(UID).delete({ documentId });

    ctx.body = { data: { documentId, leccionesEliminadas: lessons.length } };
  },

  /**
   * Lessons of a course for the campus lesson manager: every lesson (draft, published or modified),
   * flat, with its parent lesson (`padre`) so the client builds the module → submodule tree.
   */
  async adminLessons(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const course = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!course) return ctx.notFound();

    const filters = { cursos: { documentId } };
    const [drafts, published] = await Promise.all([
      strapi.documents(LESSON_UID).findMany({
        status: 'draft',
        filters,
        fields: ['Titulo', 'Descripcion', 'Contenido', 'Order', 'Tipo', 'updatedAt'],
        populate: {
          leccione: { fields: ['documentId'] },
          Video: { fields: ['url', 'mime', 'name'] },
          Juego: true,
        },
        limit: 1000,
      } as any),
      strapi.documents(LESSON_UID).findMany({ status: 'published', filters, fields: ['updatedAt'], limit: 1000 } as any),
    ]);

    const publishedById = new Map((published as any[]).map((p) => [p.documentId, p]));
    ctx.body = {
      data: (drafts as any[]).map((l) => ({
        id: l.id,
        documentId: l.documentId,
        titulo: l.Titulo ?? '',
        descripcion: l.Descripcion ?? '',
        contenido: l.Contenido ?? '',
        orden: typeof l.Order === 'number' ? l.Order : null,
        padre: l.leccione?.documentId ?? null,
        tipo: lessonType(l.Tipo, l.Juego),
        video: toMedia(l.Video),
        // Games of the lesson's Juego dynamic zone, in their order: the "subsecciones" of the lesson.
        juegos: Array.isArray(l.Juego)
          ? l.Juego.filter((j: any) => j?.__component).map((j: any) => ({
              id: j.id,
              tipo: j.__component,
              titulo: j.titulo ?? '',
              subtitulo: j.subtitulo ?? '',
            }))
          : [],
        status: courseStatus(l, publishedById.get(l.documentId)),
      })),
    };
  },

  /** One lesson with everything the submodule editor needs (games fully populated). */
  async adminGetLesson(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId, lessonId } = ctx.params;
    const [lesson, published] = await Promise.all([
      strapi.documents(LESSON_UID).findFirst({
        status: 'draft',
        filters: { documentId: lessonId, cursos: { documentId } },
        fields: ['Titulo', 'Contenido', 'Tipo', 'updatedAt'],
        populate: { leccione: { fields: ['documentId'] }, Video: { fields: ['url', 'mime', 'name'] }, Juego: JUEGO_POPULATE },
      } as any),
      strapi.documents(LESSON_UID).findOne({ documentId: lessonId, status: 'published', fields: ['updatedAt'] } as any),
    ]);
    if (!lesson) return ctx.notFound();

    const l: any = lesson;
    const juegos = Array.isArray(l.Juego) ? l.Juego.filter((j: any) => j?.__component) : [];
    ctx.body = {
      data: {
        documentId: l.documentId,
        titulo: l.Titulo ?? '',
        tipo: lessonType(l.Tipo, juegos),
        padre: l.leccione?.documentId ?? null,
        contenido: l.Contenido ?? '',
        video: toMedia(l.Video),
        juegos: juegos.map(toAdminGame),
        status: courseStatus(l, published),
      },
    };
  },

  /**
   * Create a lesson (a submodule when `padre` is set, a module otherwise). Same body as
   * adminUpdateLesson; `titulo` and `tipo` are required. It goes last among its siblings and
   * is published right away when its parent (or, for a module, the course) is on the campus.
   */
  async adminCreateLesson(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const course = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!course) return ctx.notFound();

    const form = await readLessonForm(strapi, ctx, { creating: true, currentAudioIds: new Set() });
    if ('error' in form) return ctx.badRequest(form.error);

    const padre = typeof form.input.padre === 'string' && form.input.padre ? form.input.padre : null;
    if (padre) {
      const parent = await strapi.documents(LESSON_UID).findFirst({
        status: 'draft',
        filters: { documentId: padre, cursos: { documentId } },
        fields: ['id'],
      } as any);
      if (!parent) return ctx.badRequest('El módulo padre no existe en este curso.');
    }

    const siblings = await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { cursos: { documentId }, leccione: padre ? { documentId: padre } : { id: { $null: true } } },
      fields: ['Order'],
      limit: 1000,
    } as any);
    const lastOrder = Math.max(0, ...(siblings as any[]).map((l) => (typeof l.Order === 'number' ? l.Order : 0)));

    const created: any = await strapi.documents(LESSON_UID).create({
      data: { ...form.data, Order: lastOrder + 1, cursos: documentId, ...(padre ? { leccione: padre } : {}) },
    } as any);

    const visible = padre
      ? await strapi.documents(LESSON_UID).findOne({ documentId: padre, status: 'published', fields: ['id'] } as any)
      : await strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['id'] } as any);
    if (visible) await strapi.documents(LESSON_UID).publish({ documentId: created.documentId });

    ctx.status = 201;
    ctx.body = { data: { documentId: created.documentId } };
  },

  /**
   * Update a lesson from the lesson manager or the submodule editor. Multipart body:
   * `data` = JSON { titulo?, tipo?, contenido?, quitarVideo?, juegos? } plus optional files
   * `video` and `audio_<n>` (new voice-over of the n-th game, a simulation).
   * Only the fields sent are changed; `juegos` replaces the whole list of games.
   * A lesson already on the campus (has a published version) is published again so students
   * see the change; a draft lesson stays a draft.
   */
  async adminUpdateLesson(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId, lessonId } = ctx.params;
    const lesson: any = await strapi.documents(LESSON_UID).findFirst({
      status: 'draft',
      filters: { documentId: lessonId, cursos: { documentId } },
      fields: ['Tipo'],
      populate: { Juego: JUEGO_POPULATE },
    } as any);
    if (!lesson) return ctx.notFound();

    const currentAudioIds = new Set<number>(
      (lesson.Juego ?? []).flatMap((j: any) => (Array.isArray(j.Audio) ? j.Audio : j.Audio ? [j.Audio] : []).map((a: any) => a.id)),
    );
    const form = await readLessonForm(strapi, ctx, {
      creating: false,
      currentAudioIds,
      currentType: lessonType(lesson.Tipo, lesson.Juego),
    });
    if ('error' in form) return ctx.badRequest(form.error);
    if (Object.keys(form.data).length === 0) return ctx.badRequest('No hay cambios para guardar.');

    await strapi.documents(LESSON_UID).update({ documentId: lessonId, status: 'draft', data: form.data } as any);
    const published = await strapi.documents(LESSON_UID).findOne({ documentId: lessonId, status: 'published', fields: ['id'] } as any);
    if (published) await strapi.documents(LESSON_UID).publish({ documentId: lessonId });

    ctx.body = { data: { documentId: lessonId } };
  },

  /**
   * Delete a lesson and every lesson under it (a module with its submodules, and theirs).
   * All versions (draft and published) go; uploaded files stay in the media library.
   */
  async adminDeleteLesson(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId, lessonId } = ctx.params;
    const all = (await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { cursos: { documentId } },
      fields: ['documentId'],
      populate: { leccione: { fields: ['documentId'] } },
      limit: 1000,
    } as any)) as any[];
    if (!all.some((l) => l.documentId === lessonId)) return ctx.notFound();

    // Descendants first, so no lesson is left pointing at a deleted parent.
    const childrenOf = (parent: string) => all.filter((l) => l.leccione?.documentId === parent).map((l) => l.documentId);
    const toDelete: string[] = [];
    const visit = (id: string, depth: number) => {
      if (depth > 10 || toDelete.includes(id)) return;
      childrenOf(id).forEach((child) => visit(child, depth + 1));
      toDelete.push(id);
    };
    visit(lessonId, 0);

    for (const id of toDelete) await strapi.documents(LESSON_UID).delete({ documentId: id });
    ctx.body = { data: { eliminadas: toDelete } };
  },

  /**
   * Reorder sibling lessons of a course. Body: { orden: string[] } with lesson documentIds;
   * each gets Order = position + 1.
   * Order is written straight to every version of the lesson (draft and published), so the
   * new order shows on the campus at once without publishing other pending edits, and the
   * lesson keeps its status.
   */
  async adminReorderLessons(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const orden = (ctx.request.body as any)?.orden;
    if (
      !Array.isArray(orden) ||
      orden.length === 0 ||
      orden.length > 1000 ||
      !orden.every((id) => typeof id === 'string' && id.length > 0) ||
      new Set(orden).size !== orden.length
    ) {
      return ctx.badRequest('orden debe ser una lista de documentId de lecciones sin repetir.');
    }

    const owned = await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { documentId: { $in: orden }, cursos: { documentId } },
      fields: ['documentId'],
      limit: orden.length,
    } as any);
    if ((owned as any[]).length !== orden.length) {
      return ctx.badRequest('Alguna lección no existe o no pertenece a este curso.');
    }

    await strapi.db.transaction(async () => {
      for (const [index, lessonId] of orden.entries()) {
        await strapi.db.query(LESSON_UID).updateMany({ where: { documentId: lessonId }, data: { Order: index + 1 } });
      }
    });

    ctx.body = { data: { orden } };
  },

  /** The course and all its lessons and games as one JSON file (no videos, images or audio). */
  async adminExport(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const course = await strapi.documents(UID).findOne({
      documentId,
      status: 'draft',
      fields: ['Titulo', 'DescripcionCorta', 'Contenido', 'Reglas', 'CertificadoConfig'],
    } as any);
    if (!course) return ctx.notFound();

    const lessons = await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { cursos: { documentId } },
      fields: ['Titulo', 'Contenido', 'Order', 'Tipo'],
      populate: { leccione: { fields: ['documentId'] }, Juego: JUEGO_POPULATE },
      limit: 1000,
    } as any);

    ctx.body = { data: buildCourseFile(course, lessons as any[]) };
  },

  /**
   * Create a new course (draft) from a course file. Body: { archivo, simular? }.
   * `simular: true` only validates and returns the summary. The file must have curso.titulo.
   * Errors: 400 with error.details.errores (every problem, with where it is).
   */
  async adminImport(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const body = (ctx.request.body ?? {}) as any;
    const parsed = parseCourseFile(body.archivo);
    if ('errores' in parsed) return ctx.badRequest('El archivo tiene errores.', { errores: parsed.errores });
    if (!parsed.importacion.curso.Titulo) {
      return ctx.badRequest('El archivo tiene errores.', {
        errores: ['Para crear un curso nuevo, el archivo necesita "curso": { "titulo": … }.'],
      });
    }
    if (body.simular === true) {
      ctx.body = { data: { resumen: parsed.resumen } };
      return;
    }

    const documentId = await strapi.db.transaction(async () => {
      const created: any = await strapi.documents(UID).create({ data: { ...parsed.importacion.curso } as any });
      await createImportedLessons(strapi, created.documentId, parsed.importacion, { firstOrder: 1, publish: false });
      return created.documentId as string;
    });

    ctx.status = 201;
    ctx.body = { data: { documentId, resumen: parsed.resumen } };
  },

  /**
   * Import a course file into an existing course. Body: { archivo, modo, incluirCurso?, simular? }.
   * modo "agregar" adds the modules after the current ones; "reemplazar" deletes every current
   * lesson first. incluirCurso (default true) also overwrites the course fields in the file.
   * Runs in one transaction: if anything fails, nothing changes. A course on the campus gets
   * its new lessons (and course fields) published.
   */
  async adminImportInto(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();
    if (!(await isCourseAdmin(strapi, user))) return ctx.forbidden();

    const { documentId } = ctx.params;
    const course = await strapi.documents(UID).findOne({ documentId, status: 'draft', fields: ['id'] } as any);
    if (!course) return ctx.notFound();

    const body = (ctx.request.body ?? {}) as any;
    if (body.modo !== 'agregar' && body.modo !== 'reemplazar') return ctx.badRequest('modo debe ser "agregar" o "reemplazar".');
    const parsed = parseCourseFile(body.archivo);
    if ('errores' in parsed) return ctx.badRequest('El archivo tiene errores.', { errores: parsed.errores });
    const importacion: CourseImport = body.incluirCurso === false ? { ...parsed.importacion, curso: {} } : parsed.importacion;
    if (body.simular === true) {
      ctx.body = { data: { resumen: parsed.resumen } };
      return;
    }

    const published = await strapi.documents(UID).findOne({ documentId, status: 'published', fields: ['id'] } as any);
    const current = (await strapi.documents(LESSON_UID).findMany({
      status: 'draft',
      filters: { cursos: { documentId } },
      fields: ['Order'],
      populate: { leccione: { fields: ['documentId'] } },
      limit: 1000,
    } as any)) as any[];

    await strapi.db.transaction(async () => {
      let firstOrder = 1;
      if (body.modo === 'reemplazar') {
        // Children first, so no lesson is left pointing at a deleted parent.
        const sorted = [...current].sort((a, b) => Number(Boolean(b.leccione)) - Number(Boolean(a.leccione)));
        for (const lesson of sorted) await strapi.documents(LESSON_UID).delete({ documentId: lesson.documentId });
      } else {
        const roots = current.filter((l) => !l.leccione);
        firstOrder = Math.max(0, ...roots.map((l) => (typeof l.Order === 'number' ? l.Order : 0))) + 1;
      }
      if (Object.keys(importacion.curso).length > 0) {
        await strapi.documents(UID).update({ documentId, status: 'draft', data: importacion.curso } as any);
        if (published) await strapi.documents(UID).publish({ documentId });
      }
      await createImportedLessons(strapi, documentId, importacion, { firstOrder, publish: Boolean(published) });
    });

    ctx.body = { data: { documentId, resumen: parsed.resumen } };
  },
}));

/** Create the modules and submodules of an import, in the file's order. */
async function createImportedLessons(
  strapi: any,
  courseDocumentId: string,
  importacion: CourseImport,
  opts: { firstOrder: number; publish: boolean },
) {
  const create = async (lesson: CourseImport['modulos'][number], order: number, padre: string | null) => {
    const created: any = await strapi.documents(LESSON_UID).create({
      data: {
        Titulo: lesson.titulo,
        Tipo: lesson.tipo,
        Contenido: lesson.contenido,
        Juego: lesson.juegos,
        Order: order,
        cursos: courseDocumentId,
        ...(padre ? { leccione: padre } : {}),
      },
    } as any);
    if (opts.publish) await strapi.documents(LESSON_UID).publish({ documentId: created.documentId });
    return created.documentId as string;
  };

  for (const [i, module] of importacion.modulos.entries()) {
    const moduleId = await create(module, opts.firstOrder + i, null);
    for (const [j, child] of module.submodulos.entries()) await create(child, j + 1, moduleId);
  }
}


/**
 * Publish the course's lessons that were never published. Lessons created or imported while
 * the course was a draft stay drafts, and students only get published lessons, so a course
 * shown on the campus would otherwise open with no lessons.
 */
async function publishDraftLessons(strapi: any, courseDocumentId: string) {
  const query = { filters: { cursos: { documentId: courseDocumentId } }, fields: ['id'], limit: -1 };
  const [drafts, published] = await Promise.all([
    strapi.documents(LESSON_UID).findMany({ ...query, status: 'draft' } as any),
    strapi.documents(LESSON_UID).findMany({ ...query, status: 'published' } as any),
  ]);
  const publishedIds = new Set((published as any[]).map((l) => l.documentId));
  for (const lesson of drafts as any[]) {
    if (!publishedIds.has(lesson.documentId)) await strapi.documents(LESSON_UID).publish({ documentId: lesson.documentId });
  }
}

/** Same rule as the Strapi admin: never published, published, or draft edited after the last publish. */
function courseStatus(draft: any, published: any): 'draft' | 'published' | 'modified' {
  if (!published) return 'draft';
  const draftTime = draft?.updatedAt ? new Date(draft.updatedAt).getTime() : 0;
  const pubTime = published.updatedAt ? new Date(published.updatedAt).getTime() : 0;
  return draftTime > pubTime ? 'modified' : 'published';
}

function toMedia(value: any): { url: string; mime: string; name: string } | null {
  const file = Array.isArray(value) ? value[0] : value;
  return file?.url ? { url: file.url, mime: file.mime ?? '', name: file.name ?? '' } : null;
}

type CourseForm =
  | { error: string }
  | { input: any; estado: 'draft' | 'published'; data: Record<string, unknown> };

/**
 * Validate the multipart body shared by create and update, upload the new
 * files and build the document data. Files are uploaded only after every check passed.
 */
async function readCourseForm(strapi: any, ctx: any): Promise<CourseForm> {
  let input: any;
  try {
    const raw = ctx.request.body?.data;
    input = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { error: 'El campo "data" no es un JSON válido.' };
  }
  if (!input || typeof input !== 'object') return { error: 'Falta el campo "data".' };

  const titulo = typeof input.titulo === 'string' ? input.titulo.trim() : '';
  if (!titulo) return { error: 'El título es obligatorio.' };

  const files = ctx.request.files || {};
  const miniatura = single(files.miniatura);
  const video = single(files.video);
  const certificado = single(files.certificado);
  if (miniatura && !miniatura.mimetype?.startsWith('image/')) return { error: 'La miniatura debe ser una imagen.' };
  if (video && !video.mimetype?.startsWith('video/')) return { error: 'El video de introducción debe ser un video.' };
  if (certificado && !certificado.mimetype?.startsWith('image/')) return { error: 'La plantilla del certificado debe ser una imagen.' };

  let marcaDocId: string | null = null;
  if (typeof input.marca === 'string' && input.marca) {
    const marca = await strapi.documents('api::marca.marca').findOne({ documentId: input.marca, fields: ['id'] });
    if (!marca) return { error: 'La marca no existe.' };
    marcaDocId = input.marca;
  }

  const uploadService = strapi.plugin('upload').service('upload');
  const uploadOne = async (file: any) => {
    const [uploaded] = await uploadService.upload({ data: {}, files: file });
    return uploaded.id;
  };

  const data: Record<string, unknown> = {
    Titulo: titulo,
    DescripcionCorta: typeof input.descripcionCorta === 'string' ? input.descripcionCorta : '',
    Contenido: typeof input.contenido === 'string' ? input.contenido : '',
  };
  if (marcaDocId) data.marca = marcaDocId;
  const certificadoConfig = sanitizeCertificadoConfig(input.certificadoConfig);
  if (certificadoConfig) data.CertificadoConfig = certificadoConfig;
  const reglas = sanitizeReglas(input.reglas);
  if (reglas) data.Reglas = reglas;
  if (miniatura) data.Miniatura = [await uploadOne(miniatura)];
  if (video) data.Video = [await uploadOne(video)];
  if (certificado) data.Certificado = await uploadOne(certificado);

  return { input, estado: input.estado === 'published' ? 'published' : 'draft', data };
}

/** koa-body gives an array when several files share a field name; keep the first. */
function single(file: any) {
  return Array.isArray(file) ? file[0] : file;
}

/** The route permission already limits this to course_admin; this is a second check. */
async function isCourseAdmin(strapi: any, user: any): Promise<boolean> {
  let roleType = user.role?.type;
  if (!roleType) {
    const full = await strapi.db.query('plugin::users-permissions.user').findOne({
      where: { id: user.id },
      populate: ['role'],
    });
    roleType = full?.role?.type;
  }
  return roleType === ROLE_TYPES.courseAdmin;
}

type LessonForm = { error: string } | { input: any; data: Record<string, unknown> };

/**
 * Validate the lesson multipart body, upload its files (only after every check passed)
 * and build the document data. Fields left out of `data` are not touched.
 */
async function readLessonForm(
  strapi: any,
  ctx: any,
  opts: { creating: boolean; currentAudioIds: Set<number>; currentType?: LessonType },
): Promise<LessonForm> {
  let input: any;
  try {
    const raw = ctx.request.body?.data;
    input = typeof raw === 'string' ? JSON.parse(raw) : raw ?? {};
  } catch {
    return { error: 'El campo "data" no es un JSON válido.' };
  }
  if (!input || typeof input !== 'object') return { error: 'Falta el campo "data".' };

  const data: Record<string, unknown> = {};

  if (opts.creating || 'titulo' in input) {
    const titulo = typeof input.titulo === 'string' ? input.titulo.trim().slice(0, 255) : '';
    if (!titulo) return { error: 'El submódulo necesita un título.' };
    data.Titulo = titulo;
  }

  let tipo = opts.currentType;
  if (opts.creating || 'tipo' in input) {
    if (!(LESSON_TYPES as readonly string[]).includes(input.tipo)) return { error: 'Elige un tipo: Juego, Documentación o Sandbox.' };
    tipo = input.tipo as LessonType;
    data.Tipo = tipo;
  }

  if (typeof input.contenido === 'string') data.Contenido = input.contenido;

  const files = ctx.request.files || {};
  const video = single(files.video);
  if (video && !video.mimetype?.startsWith('video/')) return { error: 'El video de la lección debe ser un video.' };

  const audios = new Map<number, any>();
  for (const [field, value] of Object.entries(files)) {
    const match = /^audio_(\d{1,2})$/.exec(field);
    if (!match) continue;
    const file = single(value);
    if (!file?.mimetype?.startsWith('audio/')) return { error: 'La voz de la simulación debe ser un archivo de audio.' };
    audios.set(Number(match[1]), file);
  }

  // Validate the games before uploading anything; the real audio ids replace the placeholders after.
  let juegos: any[] | null = null;
  if ('juegos' in input) {
    const placeholder = new Map<number, number>([...audios.keys()].map((i) => [i, -1]));
    const checked = toDynamicZone(input.juegos, tipo ?? 'juego', placeholder, opts.currentAudioIds);
    if ('error' in checked) return checked;
    juegos = checked.juegos;
  }

  const uploadService = strapi.plugin('upload').service('upload');
  const uploadOne = async (file: any) => {
    const [uploaded] = await uploadService.upload({ data: {}, files: file });
    return uploaded.id as number;
  };

  if (video) data.Video = [await uploadOne(video)];
  else if (input.quitarVideo === true) data.Video = [];

  if (juegos) {
    for (const [index, file] of audios) {
      if (juegos[index]?.__component === 'juegos.crestone-simulation') juegos[index].Audio = await uploadOne(file);
    }
    data.Juego = juegos;
  }

  return { input, data };
}
