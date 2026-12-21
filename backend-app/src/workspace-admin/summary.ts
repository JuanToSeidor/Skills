/**
 * Learning summary of a workspace, for the campus workspace admin dashboard.
 *
 * Students are the workspace users that are not admins. A course's progress is measured
 * against its published lessons, as certificates are issued (ranking.issueCertificates).
 * Lesson completions carry no date: only certificates (fecha) and the last activity of each
 * student (ultimaActividad, saved with their progress) give a time line.
 */

import { ROLE_TYPES } from '../security/roles';

const USER_UID = 'plugin::users-permissions.user';
const CURSO_UID = 'api::curso.curso';
const LESSON_UID = 'api::leccion.leccion';
const DAY_MS = 24 * 60 * 60 * 1000;
const MONTHS = 12;

export interface StudentCourse {
  documentId: string;
  titulo: string;
  lecciones: number;
  completadas: number;
  /** 0–100. */
  progreso: number;
  segundos: number;
  /** Date of the certificate, when the course is finished. */
  certificado: string | null;
}

export interface StudentSummary {
  id: number;
  nombre: string;
  apellido: string;
  email: string;
  estado: 'activo' | 'pendiente' | 'bloqueado';
  ultimaActividad: string | null;
  exp: number;
  leccionesCompletadas: number;
  segundosEstudio: number;
  certificados: number;
  /** Mean progress of the started courses, 0–100; null without started courses. */
  progresoPromedio: number | null;
  cursos: StudentCourse[];
}

export interface CourseSummary {
  documentId: string;
  titulo: string;
  habilitado: boolean;
  lecciones: number;
  alumnos: number;
  terminados: number;
  progresoPromedio: number | null;
  segundosPromedio: number | null;
}

export interface WorkspaceSummary {
  generadoEn: string;
  totales: {
    alumnos: number;
    activos7: number;
    activos30: number;
    pendientes: number;
    bloqueados: number;
    cursosHabilitados: number;
    leccionesCompletadas: number;
    segundosEstudio: number;
    certificados: number;
    progresoPromedio: number | null;
  };
  cursos: CourseSummary[];
  alumnos: StudentSummary[];
  /** Last 12 months, oldest first: "YYYY-MM". */
  certificadosPorMes: { mes: string; total: number }[];
}

const mean = (values: number[]) => (values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null);
const idList = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
const seconds = (studyTime: unknown, key: string) => {
  const v = studyTime && typeof studyTime === 'object' ? (studyTime as Record<string, unknown>)[key] : 0;
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0;
};
const monthKey = (date: Date) => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;

export async function buildWorkspaceSummary(strapi: any, workspaceDocId: string, now = new Date()): Promise<WorkspaceSummary> {
  const users = await strapi.db.query(USER_UID).findMany({
    // By documentId: a user can be linked to the draft or the published row of the workspace.
    where: { workspace: { documentId: workspaceDocId } },
    select: ['id', 'nombre', 'apellido', 'email', 'blocked', 'mustChangePassword', 'Exp', 'completedLessons', 'studyTime', 'ultimaActividad'],
    populate: {
      role: { select: ['type'] },
      cursos: { select: ['documentId'] },
      certificados: { select: ['fecha'], populate: { curso: { select: ['documentId'] } } },
    },
    orderBy: [{ nombre: 'asc' }, { apellido: 'asc' }, { id: 'asc' }],
  });
  const students = users.filter((u: any) => u.role?.type !== ROLE_TYPES.workspaceAdmin);

  // Courses: the ones enabled for the workspace, plus any a student started (it may have been disabled since).
  const enabledRows = await strapi.db.query(CURSO_UID).findMany({
    where: { publishedAt: { $notNull: true }, workspaces: { documentId: workspaceDocId } },
    select: ['documentId'],
  });
  const enabled = new Set<string>(enabledRows.map((r: any) => r.documentId));
  const started = new Set<string>(students.flatMap((s: any) => (s.cursos ?? []).map((c: any) => c.documentId)));
  const courseDocIds = [...new Set([...enabled, ...started])];

  const courseRows = courseDocIds.length
    ? await strapi.db.query(CURSO_UID).findMany({
        where: { publishedAt: { $notNull: true }, documentId: { $in: courseDocIds } },
        select: ['documentId', 'Titulo'],
        orderBy: { Titulo: 'asc' },
      })
    : [];
  const lessonRows = courseDocIds.length
    ? await strapi.db.query(LESSON_UID).findMany({
        where: { publishedAt: { $notNull: true }, cursos: { documentId: { $in: courseDocIds } } },
        select: ['documentId'],
        populate: { cursos: { select: ['documentId'] } },
      })
    : [];

  const lessonsByCourse = new Map<string, Set<string>>();
  for (const lesson of lessonRows) {
    const course = Array.isArray(lesson.cursos) ? lesson.cursos[0] : lesson.cursos;
    if (!course?.documentId) continue;
    if (!lessonsByCourse.has(course.documentId)) lessonsByCourse.set(course.documentId, new Set());
    lessonsByCourse.get(course.documentId)!.add(lesson.documentId);
  }
  const courses = courseRows.map((c: any) => ({ documentId: c.documentId as string, titulo: (c.Titulo ?? '') as string }));
  const courseTitle = new Map<string, string>(courses.map((c: { documentId: string; titulo: string }) => [c.documentId, c.titulo]));

  const alumnos: StudentSummary[] = students.map((s: any) => {
    const completed = new Set(idList(s.completedLessons));
    const certByCourse = new Map<string, string>();
    for (const cert of s.certificados ?? []) {
      const docId = cert.curso?.documentId;
      if (docId && cert.fecha && !certByCourse.has(docId)) certByCourse.set(docId, cert.fecha);
    }
    const startedIds = [...new Set<string>((s.cursos ?? []).map((c: any) => c.documentId))].filter((id) => courseTitle.has(id));

    const cursos: StudentCourse[] = startedIds.map((docId) => {
      const lessons = lessonsByCourse.get(docId) ?? new Set<string>();
      const done = [...lessons].filter((id) => completed.has(id)).length;
      return {
        documentId: docId,
        titulo: courseTitle.get(docId) ?? '',
        lecciones: lessons.size,
        completadas: done,
        progreso: lessons.size ? Math.round((done / lessons.size) * 100) : 0,
        segundos: seconds(s.studyTime, `course_${docId}`),
        certificado: certByCourse.get(docId) ?? null,
      };
    });

    return {
      id: s.id,
      nombre: s.nombre ?? '',
      apellido: s.apellido ?? '',
      email: s.email ?? '',
      estado: s.blocked ? 'bloqueado' : s.mustChangePassword ? 'pendiente' : 'activo',
      ultimaActividad: s.ultimaActividad ? new Date(s.ultimaActividad).toISOString() : null,
      exp: typeof s.Exp === 'number' ? s.Exp : 0,
      leccionesCompletadas: cursos.reduce((sum, c) => sum + c.completadas, 0),
      segundosEstudio: cursos.reduce((sum, c) => sum + c.segundos, 0),
      certificados: (s.certificados ?? []).length,
      progresoPromedio: mean(cursos.filter((c) => c.lecciones > 0).map((c) => c.progreso)),
      cursos,
    };
  });

  const cursosResumen: CourseSummary[] = courses.map((course) => {
    const rows = alumnos.flatMap((a) => a.cursos.filter((c) => c.documentId === course.documentId));
    return {
      documentId: course.documentId,
      titulo: course.titulo,
      habilitado: enabled.has(course.documentId),
      lecciones: lessonsByCourse.get(course.documentId)?.size ?? 0,
      alumnos: rows.length,
      terminados: rows.filter((r) => r.certificado).length,
      progresoPromedio: mean(rows.filter((r) => r.lecciones > 0).map((r) => r.progreso)),
      segundosPromedio: mean(rows.map((r) => r.segundos)),
    };
  });

  const activeSince = (days: number) =>
    alumnos.filter((a) => a.ultimaActividad && now.getTime() - new Date(a.ultimaActividad).getTime() <= days * DAY_MS).length;

  // Certificates per month, the last 12 months (UTC), oldest first.
  const months: { mes: string; total: number }[] = [];
  for (let i = MONTHS - 1; i >= 0; i--) {
    months.push({ mes: monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))), total: 0 });
  }
  const monthIndex = new Map(months.map((m, i) => [m.mes, i]));
  for (const s of students) {
    for (const cert of s.certificados ?? []) {
      if (!cert.fecha) continue;
      const i = monthIndex.get(monthKey(new Date(cert.fecha)));
      if (i !== undefined) months[i].total += 1;
    }
  }

  return {
    generadoEn: now.toISOString(),
    totales: {
      alumnos: alumnos.length,
      activos7: activeSince(7),
      activos30: activeSince(30),
      pendientes: alumnos.filter((a) => a.estado === 'pendiente').length,
      bloqueados: alumnos.filter((a) => a.estado === 'bloqueado').length,
      cursosHabilitados: enabled.size,
      leccionesCompletadas: alumnos.reduce((sum, a) => sum + a.leccionesCompletadas, 0),
      segundosEstudio: alumnos.reduce((sum, a) => sum + a.segundosEstudio, 0),
      certificados: alumnos.reduce((sum, a) => sum + a.certificados, 0),
      progresoPromedio: mean(alumnos.flatMap((a) => a.cursos.filter((c) => c.lecciones > 0).map((c) => c.progreso))),
    },
    cursos: cursosResumen,
    alumnos,
    certificadosPorMes: months,
  };
}
