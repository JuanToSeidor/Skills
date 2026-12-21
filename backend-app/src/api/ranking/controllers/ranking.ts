import crypto from 'crypto';
import { BOLTS_PER_LESSON, XP_PER_LESSON, boltsOf } from '../../../game/economy';
import { courseScopeFilter, getUserScope, getUserWorkspaceDocId, type UserScope } from '../../../security/scope';
import { withUserLock } from '../../../security/user-lock';

const USER_UID = 'plugin::users-permissions.user';
const LESSON_UID = 'api::leccion.leccion';
const COURSE_UID = 'api::curso.curso';
const CERT_UID = 'api::certificado.certificado' as any;
const VIDA_UID = 'api::vida.vida' as any;

const MAX_LESSON_IDS = 5000;
const MAX_STUDY_TIME_KEYS = 5000;
const MAX_STUDY_SECONDS_PER_KEY = 10_000_000;
const STUDY_TIME_KEY = /^(lesson|course)_[A-Za-z0-9_-]{1,64}$/;
const LEGACY_LESSON_KEY = /^lesson_-?\d+$/;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Lessons are identified by their `documentId`: in Strapi 5 the numeric `id` of
 * the published version changes every time a lesson is re-published, which
 * used to silently wipe the user's progress.
 */
// Strapi generates [a-z0-9]{24}; seed scripts may set custom ones with - or _.
const DOCUMENT_ID = /^[A-Za-z0-9_-]{1,64}$/;
const isDocumentId = (v: unknown): v is string => typeof v === 'string' && DOCUMENT_ID.test(v);

/** Parses a client-sent list of lesson documentIds. Returns null if the shape is invalid. */
function parseLessonIds(input: unknown): string[] | null {
  if (!Array.isArray(input) || input.length > MAX_LESSON_IDS) return null;
  const ids = new Set<string>();
  for (const value of input) {
    if (!isDocumentId(value)) return null;
    ids.add(value);
  }
  return [...ids];
}

/** Normalizes a stored JSON value into a list of documentIds (tolerates null data). */
function toIdList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isDocumentId) : [];
}

/** Parses the client-sent study time map. Returns null if the shape is invalid. */
function parseStudyTime(input: unknown): Record<string, number> | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const entries = Object.entries(input as Record<string, unknown>);
  if (entries.length > MAX_STUDY_TIME_KEYS) return null;

  const result: Record<string, number> = {};
  for (const [key, value] of entries) {
    if (!STUDY_TIME_KEY.test(key)) return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
    // Legacy keys by numeric lesson id (stale browser caches) are ignored: they were
    // migrated to documentIds and re-adding them would double-count the time.
    if (LEGACY_LESSON_KEY.test(key)) continue;
    result[key] = Math.min(Math.round(value), MAX_STUDY_SECONDS_PER_KEY);
  }
  return result;
}


/** Published lessons, among `lessonIds`, that belong to a course the user started and can see. */
async function filterAllowedLessons(
  strapi: any,
  scope: UserScope,
  startedCourseDocIds: string[],
  lessonIds: string[]
): Promise<Set<string>> {
  if (lessonIds.length === 0 || startedCourseDocIds.length === 0) return new Set();

  const lessons = await strapi.documents(LESSON_UID).findMany({
    status: 'published',
    fields: ['documentId'],
    filters: {
      documentId: { $in: lessonIds },
      cursos: {
        documentId: { $in: startedCourseDocIds },
        ...courseScopeFilter(scope),
      },
    },
    limit: lessonIds.length,
  });
  return new Set(lessons.map((l: any) => l.documentId));
}

/** Issues a certificate for every started course whose published lessons are all completed. */
async function issueCertificates(
  strapi: any,
  dbUser: any,
  scope: UserScope,
  completedLessons: string[]
) {
  const startedCourseDocIds: string[] = [...new Set<string>((dbUser.cursos || []).map((c: any) => c.documentId))];
  if (startedCourseDocIds.length === 0) return;

  // Only courses the user can still see (same workspace).
  const courses = await strapi.documents(COURSE_UID).findMany({
    status: 'published',
    fields: ['Titulo'],
    filters: { documentId: { $in: startedCourseDocIds }, ...courseScopeFilter(scope) },
    populate: { marca: { fields: ['Nombre'] } },
  });

  const completed = new Set(completedLessons);

  for (const course of courses) {
    const lessons = await strapi.documents(LESSON_UID).findMany({
      status: 'published',
      fields: ['documentId'],
      filters: { cursos: { documentId: course.documentId } },
      limit: 1000,
    });
    if (lessons.length === 0) continue;

    const isCourseCompleted = lessons.every((l: any) => completed.has(l.documentId));
    if (!isCourseCompleted) continue;

    const existingCert = await strapi.documents(CERT_UID).findFirst({
      filters: { user: { id: dbUser.id }, curso: { documentId: course.documentId } },
    });
    if (existingCert) continue;

    const hash = crypto.randomUUID();
    await strapi.documents(CERT_UID).create({
      data: {
        codigo: hash,
        fecha: new Date().toISOString(),
        marca: course.marca?.Nombre || 'Skills',
        user: dbUser.documentId,
        curso: course.documentId,
      },
    });
    strapi.log.info(`[Certificado] Emitido certificado ${hash} para usuario ${dbUser.username} en curso ${course.Titulo}`);
  }
}

// ---------------------------------------------------------------------------
// Controller
// ---------------------------------------------------------------------------

export default {
  async getRanking(ctx) {
    const user = ctx.state.user;
    if (!user) {
      return ctx.unauthorized('You must be logged in to view rankings');
    }

    try {
      const workspaceDocId = await getUserWorkspaceDocId(strapi, user.id);
      const whereClause = workspaceDocId ? { workspace: { documentId: workspaceDocId } } : { workspace: null };

      // Only public ranking fields are selected
      const users = await strapi.db.query(USER_UID).findMany({
        where: whereClause,
        select: ['id', 'username', 'Exp'],
        orderBy: { Exp: 'desc' },
      });

      ctx.body = users.map((u: any) => ({
        id: u.id,
        username: u.username,
        Exp: typeof u.Exp === 'number' ? u.Exp : 0,
      }));
    } catch (err) {
      strapi.log.error('[ranking.getRanking]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to fetch ranking' };
    }
  },

  async getProgress(ctx) {
    const user = ctx.state.user;
    if (!user) {
      return ctx.unauthorized('You must be logged in to get progress');
    }

    try {
      const dbUser = await strapi.db.query(USER_UID).findOne({
        where: { id: user.id },
        select: ['completedLessons', 'studyTime', 'Exp', 'bolts'],
      });

      ctx.body = {
        completedLessons: dbUser?.completedLessons || [],
        studyTime: dbUser?.studyTime || {},
        exp: typeof dbUser?.Exp === 'number' ? dbUser.Exp : 0,
        bolts: boltsOf(dbUser),
      };
    } catch (err) {
      strapi.log.error('[ranking.getProgress]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to fetch progress' };
    }
  },

  /**
   * Saves the user's progress. The client sends its full list of completed
   * lessons; the server only accepts NEW lessons that are published and belong
   * to a course the user started in their workspace. Unknown ids are dropped
   * and the authoritative list is returned. XP is granted here (once per lesson).
   */
  async updateProgress(ctx) {
    const user = ctx.state.user;
    if (!user) {
      return ctx.unauthorized('You must be logged in to update progress');
    }

    const body = ctx.request.body || {};

    let requestedLessons: string[] | undefined;
    if (body.completedLessons !== undefined) {
      requestedLessons = parseLessonIds(body.completedLessons);
      if (!requestedLessons) return ctx.badRequest('completedLessons must be an array of lesson documentIds');
    }

    let studyTime: Record<string, number> | undefined;
    if (body.studyTime !== undefined) {
      studyTime = parseStudyTime(body.studyTime);
      if (!studyTime) return ctx.badRequest('studyTime has an invalid format');
    }

    try {
      const result = await withUserLock(user.id, async () => {
        const dbUser = await strapi.db.query(USER_UID).findOne({
          where: { id: user.id },
          select: ['id', 'documentId', 'username', 'Exp', 'bolts', 'completedLessons', 'studyTime', 'expAwardedLessons'],
          populate: { cursos: { select: ['id', 'documentId'] } },
        });
        if (!dbUser) return null;

        const scope = await getUserScope(strapi, user.id);
        const updateData: Record<string, unknown> = {};
        let expGained = 0;
        let boltsGained = 0;
        let hasNewLessons = false;
        let finalLessons = toIdList(dbUser.completedLessons);

        if (requestedLessons) {
          const stored = new Set(finalLessons);
          const added = requestedLessons.filter((id) => !stored.has(id));
          const startedCourseDocIds = (dbUser.cursos || []).map((c: any) => c.documentId);
          const allowed = await filterAllowedLessons(strapi, scope, startedCourseDocIds, added);

          const rejected = added.filter((id) => !allowed.has(id));
          if (rejected.length > 0) {
            strapi.log.warn(`[progress] User ${user.id} sent ${rejected.length} lesson id(s) not allowed: ${rejected.slice(0, 20).join(', ')}`);
          }

          // Removals are allowed (the "lost all lives" reset); additions must be valid.
          finalLessons = requestedLessons.filter((id) => stored.has(id) || allowed.has(id));
          updateData.completedLessons = finalLessons;
          hasNewLessons = added.some((id) => allowed.has(id));

          // Legacy users: lessons completed before this rule already granted XP client-side.
          const awarded = new Set(
            dbUser.expAwardedLessons == null ? toIdList(dbUser.completedLessons) : toIdList(dbUser.expAwardedLessons)
          );
          const newlyAwarded = added.filter((id) => allowed.has(id) && !awarded.has(id));
          newlyAwarded.forEach((id) => awarded.add(id));

          if (newlyAwarded.length > 0 || dbUser.expAwardedLessons == null) {
            updateData.expAwardedLessons = [...awarded];
          }
          if (newlyAwarded.length > 0) {
            expGained = newlyAwarded.length * XP_PER_LESSON;
            updateData.Exp = (typeof dbUser.Exp === 'number' ? dbUser.Exp : 0) + expGained;
            // Bolts follow the same rule as XP: only the first completion pays.
            boltsGained = newlyAwarded.length * BOLTS_PER_LESSON;
            updateData.bolts = boltsOf(dbUser) + boltsGained;
          }
        }

        if (studyTime) {
          updateData.studyTime = studyTime;
        }

        // Any saved progress (lessons or study time) is activity, shown in the workspace admin summary.
        if (Object.keys(updateData).length > 0) updateData.ultimaActividad = new Date();

        const updatedUser = Object.keys(updateData).length > 0
          ? await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: updateData })
          : dbUser;

        // Only new completions can finish a course.
        if (hasNewLessons) {
          await issueCertificates(strapi, dbUser, scope, finalLessons);
        }

        return {
          success: true,
          completedLessons: updatedUser.completedLessons || [],
          studyTime: updatedUser.studyTime || {},
          exp: typeof updatedUser.Exp === 'number' ? updatedUser.Exp : 0,
          expGained,
          bolts: boltsOf(updatedUser),
          boltsGained,
        };
      });

      if (!result) return ctx.notFound('User not found');
      ctx.body = result;
    } catch (err) {
      strapi.log.error('[ranking.updateProgress]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to update progress' };
    }
  },

  /**
   * Penalty for skipping the training ("Sí, quiero saltarme la capacitación"):
   * resets the course's lessons, study time and lives, and sets Bolts to 0.
   * XP is kept, and already-awarded lessons do not pay XP/Bolts again.
   */
  async resetCourse(ctx) {
    const user = ctx.state.user;
    if (!user) return ctx.unauthorized();

    const { courseId } = ctx.request.body || {};
    if (typeof courseId !== 'string' || !/^[A-Za-z0-9_-]{1,64}$/.test(courseId)) {
      return ctx.badRequest('courseId (documentId) is required');
    }

    try {
      const result = await withUserLock(user.id, async () => {
        const scope = await getUserScope(strapi, user.id);
        const course = await strapi.documents(COURSE_UID).findFirst({
          status: 'published',
          fields: ['documentId'],
          filters: { documentId: courseId, ...courseScopeFilter(scope) },
        });
        if (!course) return null;

        const lessons = await strapi.documents(LESSON_UID).findMany({
          status: 'published',
          fields: ['documentId'],
          filters: { cursos: { documentId: courseId } },
          limit: 1000,
        });
        const courseLessons = new Set<string>(lessons.map((l: any) => l.documentId));

        const dbUser = await strapi.db.query(USER_UID).findOne({
          where: { id: user.id },
          select: ['completedLessons', 'studyTime', 'Exp'],
        });

        const completedLessons = toIdList(dbUser?.completedLessons).filter((id) => !courseLessons.has(id));
        const studyTime: Record<string, number> = { ...(dbUser?.studyTime || {}) };
        courseLessons.forEach((id) => delete studyTime[`lesson_${id}`]);
        delete studyTime[`course_${courseId}`];

        const updatedUser = await strapi.db.query(USER_UID).update({
          where: { id: user.id },
          data: { completedLessons, studyTime, bolts: 0 },
        });

        if (courseLessons.size > 0) {
          await strapi.db.query(VIDA_UID).deleteMany({
            where: { user: user.id, seccion: { $in: [...courseLessons] } },
          });
        }

        return {
          success: true,
          completedLessons: updatedUser.completedLessons || [],
          studyTime: updatedUser.studyTime || {},
          exp: typeof updatedUser.Exp === 'number' ? updatedUser.Exp : 0,
          bolts: 0,
        };
      });

      if (!result) return ctx.notFound('Course not found');
      ctx.body = result;
    } catch (err) {
      strapi.log.error('[ranking.resetCourse]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to reset course' };
    }
  },

  async startCourse(ctx) {
    const user = ctx.state.user;
    if (!user) {
      return ctx.unauthorized('You must be logged in to start a course');
    }

    const { courseId } = ctx.request.body || {};
    const isDocumentId = typeof courseId === 'string' && courseId.length > 0 && courseId.length <= 64;
    const isNumericId = Number.isSafeInteger(courseId) && courseId > 0;
    if (!isDocumentId && !isNumericId) {
      return ctx.badRequest('courseId is required');
    }

    try {
      const scope = await getUserScope(strapi, user.id);

      // The course must be published and assigned to the user's workspace.
      const course = await strapi.documents(COURSE_UID).findFirst({
        status: 'published',
        fields: ['documentId'],
        filters: {
          ...(isDocumentId ? { documentId: courseId } : { id: courseId }),
          ...courseScopeFilter(scope),
        },
      });

      if (!course) {
        return ctx.notFound('Course not found');
      }

      const dbUser = await strapi.documents(USER_UID).findOne({
        documentId: user.documentId,
        populate: ['cursos'],
      });
      const currentCursoDocumentIds = (dbUser?.cursos || []).map((c: any) => c.documentId);

      await strapi.db.query(USER_UID).update({ where: { id: user.id }, data: { ultimaActividad: new Date() } });

      if (!currentCursoDocumentIds.includes(course.documentId)) {
        await strapi.documents(COURSE_UID).update({
          documentId: course.documentId,
          data: {
            users: {
              connect: [user.documentId]
            }
          } as any
        });
      }

      ctx.body = {
        success: true,
        message: 'Successfully started course'
      };
    } catch (err) {
      strapi.log.error('[ranking.startCourse]', err);
      ctx.status = 500;
      ctx.body = { error: 'Failed to start course' };
    }
  },

  async updateProfile(ctx) {
    const user = ctx.state.user;
    if (!user) {
      return ctx.unauthorized('You must be logged in to update your profile');
    }

    const { nombre, apellido, currentPassword, newPassword } = ctx.request.body || {};

    if (!currentPassword || typeof currentPassword !== 'string') {
      return ctx.badRequest('Debes ingresar tu contraseña actual para confirmar los cambios.');
    }
    if (nombre !== undefined && (typeof nombre !== 'string' || nombre.length > 100)) {
      return ctx.badRequest('Nombre inválido.');
    }
    if (apellido !== undefined && (typeof apellido !== 'string' || apellido.length > 100)) {
      return ctx.badRequest('Apellido inválido.');
    }
    if (newPassword !== undefined && newPassword !== '' && typeof newPassword !== 'string') {
      return ctx.badRequest('Nueva contraseña inválida.');
    }

    try {
      const dbUser = await strapi.db.query(USER_UID).findOne({
        where: { id: user.id },
        select: ['password'],
      });

      if (!dbUser || !dbUser.password) {
        return ctx.notFound('Usuario no encontrado.');
      }

      const userPermissionService = strapi.plugin('users-permissions').service('user');
      const isPasswordValid = await userPermissionService.validatePassword(currentPassword, dbUser.password);

      if (!isPasswordValid) {
        return ctx.badRequest('La contraseña actual es incorrecta.');
      }

      const updateData: any = {};
      if (nombre !== undefined) updateData.nombre = nombre;
      if (apellido !== undefined) updateData.apellido = apellido;

      if (newPassword) {
        if (newPassword.length < 6) {
          return ctx.badRequest('La nueva contraseña debe tener al menos 6 caracteres.');
        }
        if (newPassword === currentPassword) {
          return ctx.badRequest('La nueva contraseña debe ser distinta de la actual.');
        }
        updateData.password = newPassword;
        // A temporary password set by the workspace admin is replaced by the user's own.
        updateData.mustChangePassword = false;
      }

      if (Object.keys(updateData).length > 0) {
        await userPermissionService.edit(user.id, updateData);
      }

      const updatedUser = await strapi.db.query(USER_UID).findOne({
        where: { id: user.id },
        populate: ['workspace'],
      });

      ctx.body = {
        success: true,
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          email: updatedUser.email,
          nombre: updatedUser.nombre,
          apellido: updatedUser.apellido,
          Exp: updatedUser.Exp,
          workspace: updatedUser.workspace,
        },
      };
    } catch (err) {
      strapi.log.error('[ranking.updateProfile]', err);
      ctx.status = 500;
      ctx.body = { error: 'Error updating profile' };
    }
  }
};
