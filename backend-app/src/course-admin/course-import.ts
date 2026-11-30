/**
 * A whole course as one JSON file, for the "Importar" tab of the campus course admin.
 * Only text: videos, images and voice-overs are not in the file (they are uploaded in the editor).
 *
 * Format, version 1 (mirrored in App/src/lib/courseFile.ts):
 * {
 *   "formato": "skills-curso", "version": 1,
 *   "curso"?: { titulo?, descripcionCorta?, contenido?, reglas?, certificado? },
 *   "modulos": [
 *     { titulo, contenido?, juegos?, submodulos?: [{ titulo, tipo?, contenido?, juegos? }] }
 *   ]
 * }
 * Games use the same shape as the submodule editor (lesson-games.ts); "tipo" may omit the
 * "juegos." prefix. A lesson's "tipo" is inferred from its games when it is left out.
 */

import { lessonType, LESSON_TYPES, toAdminGame, toDynamicZone, type LessonType } from './lesson-games';
import { sanitizeCertificadoConfig, sanitizeReglas } from './course-fields';

export const COURSE_FILE_FORMAT = 'skills-curso';
export const COURSE_FILE_VERSION = 1;

const LIMITS = { modules: 100, submodules: 100, lessons: 500, title: 255, short: 1000, content: 200_000, errors: 40 };

export interface ImportedLesson {
  titulo: string;
  tipo: LessonType;
  contenido: string;
  /** Strapi dynamic zone entries, already validated. */
  juegos: any[];
  submodulos: ImportedLesson[];
}

export interface CourseImport {
  /** Course fields found in the file, as Strapi data (Titulo, DescripcionCorta…). */
  curso: Record<string, unknown>;
  modulos: ImportedLesson[];
}

/** What the file will create, for the preview before importing. */
export interface ImportSummary {
  curso: { titulo: string | null; campos: string[] };
  modulos: { titulo: string; tipo: LessonType; juegos: number; submodulos: { titulo: string; tipo: LessonType; juegos: number }[] }[];
  totales: { modulos: number; submodulos: number; juegos: number };
}

const isObject = (value: unknown): value is Record<string, any> => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

/** "multiple-choice" → "juegos.multiple-choice". */
function normalizeGames(raw: unknown) {
  if (!Array.isArray(raw)) return raw;
  return raw.map((g) => (isObject(g) && typeof g.tipo === 'string' && !g.tipo.includes('.') ? { ...g, tipo: `juegos.${g.tipo}` } : g));
}

/** Content checks the dynamic zone validation does not make (it only checks the shape). */
function gameProblems(game: any, n: number): string[] {
  const where = `juego ${n}${game.titulo ? ` "${game.titulo}"` : ''}`;
  const problems: string[] = [];
  switch (game.__component) {
    case 'juegos.multiple-choice':
    case 'juegos.time-attack':
      if (game.preguntas.length === 0) problems.push(`${where}: no tiene preguntas.`);
      game.preguntas.forEach((p: any, i: number) => {
        if (!p.pregunta.trim()) problems.push(`${where}, pregunta ${i + 1}: falta el texto.`);
        if (p.opciones.length < 2) problems.push(`${where}, pregunta ${i + 1}: necesita al menos 2 opciones.`);
        if (!p.opciones.some((o: any) => o.esCorrecta)) problems.push(`${where}, pregunta ${i + 1}: marca una opción con "esCorrecta": true.`);
      });
      break;
    case 'juegos.fill-blanks':
      if (game.preguntas.length === 0) problems.push(`${where}: no tiene frases.`);
      game.preguntas.forEach((p: any, i: number) => {
        if (!/\[[123]\]/.test(p.frase)) problems.push(`${where}, frase ${i + 1}: marca los huecos con [1], [2] o [3].`);
        if (!p.opciones.some((o: any) => o.encaje > 0)) problems.push(`${where}, frase ${i + 1}: ninguna opción tiene "encaje" 1, 2 o 3.`);
      });
      break;
    case 'juegos.matching':
      if (game.parejas.length < 2) problems.push(`${where}: necesita al menos 2 parejas.`);
      game.parejas.forEach((p: any, i: number) => {
        if (!p.concepto.trim() || !p.definicion.trim()) problems.push(`${where}, pareja ${i + 1}: falta el concepto o la definición.`);
      });
      break;
  }
  return problems;
}

function readLesson(raw: unknown, where: string, errors: string[], level: 'modulo' | 'submodulo'): ImportedLesson | null {
  if (!isObject(raw)) {
    errors.push(`${where}: debe ser un objeto { "titulo": … }.`);
    return null;
  }
  const titulo = typeof raw.titulo === 'string' ? raw.titulo.trim() : '';
  const label = titulo ? `${where} "${titulo.slice(0, 60)}"` : where;
  if (!titulo) errors.push(`${where}: falta el "titulo".`);
  else if (titulo.length > LIMITS.title) errors.push(`${label}: el título supera los ${LIMITS.title} caracteres.`);

  if (raw.contenido !== undefined && raw.contenido !== null && typeof raw.contenido !== 'string') {
    errors.push(`${label}: "contenido" debe ser texto (markdown).`);
  }
  const contenido = typeof raw.contenido === 'string' ? raw.contenido : '';
  if (contenido.length > LIMITS.content) errors.push(`${label}: el contenido es demasiado largo.`);

  const games = normalizeGames(raw.juegos ?? []);
  let tipo: LessonType;
  if (raw.tipo !== undefined && raw.tipo !== null) {
    if (!(LESSON_TYPES as readonly string[]).includes(raw.tipo)) {
      errors.push(`${label}: "tipo" debe ser "juego", "documentacion" o "sandbox".`);
      return null;
    }
    tipo = raw.tipo;
  } else {
    tipo = lessonType(null, Array.isArray(games) ? games.map((g: any) => ({ __component: g?.tipo })) : []);
  }

  let juegos: any[] = [];
  const checked = toDynamicZone(games, tipo, new Map(), new Set());
  if ('error' in checked) {
    errors.push(`${label}: ${checked.error}`);
  } else {
    juegos = checked.juegos;
    juegos.forEach((game, i) => gameProblems(game, i + 1).forEach((p) => errors.push(`${label}, ${p}`)));
  }

  const submodulos: ImportedLesson[] = [];
  if (raw.submodulos !== undefined && raw.submodulos !== null) {
    if (level === 'submodulo') {
      if (!Array.isArray(raw.submodulos) || raw.submodulos.length > 0) {
        errors.push(`${label}: un submódulo no puede tener submódulos (el curso tiene dos niveles: módulo y submódulo).`);
      }
    } else if (!Array.isArray(raw.submodulos)) {
      errors.push(`${label}: "submodulos" debe ser una lista.`);
    } else if (raw.submodulos.length > LIMITS.submodules) {
      errors.push(`${label}: tiene más de ${LIMITS.submodules} submódulos.`);
    } else {
      raw.submodulos.forEach((child: unknown, i: number) => {
        const lesson = readLesson(child, `${label} › Submódulo ${i + 1}`, errors, 'submodulo');
        if (lesson) submodulos.push(lesson);
      });
    }
  }

  return { titulo: titulo.slice(0, LIMITS.title), tipo, contenido, juegos, submodulos };
}

/** Validate a course file. Every problem is listed (up to a limit), with where it is. */
export function parseCourseFile(raw: unknown): { errores: string[] } | { importacion: CourseImport; resumen: ImportSummary } {
  if (!isObject(raw)) return { errores: ['El archivo debe contener un objeto JSON con "modulos" (y opcionalmente "curso").'] };
  if (raw.formato !== undefined && raw.formato !== COURSE_FILE_FORMAT) {
    return { errores: [`"formato" debe ser "${COURSE_FILE_FORMAT}".`] };
  }
  if (raw.version !== undefined && raw.version !== COURSE_FILE_VERSION) {
    return { errores: [`Versión ${String(raw.version)} no soportada; usa "version": ${COURSE_FILE_VERSION}.`] };
  }

  const errors: string[] = [];
  const curso: Record<string, unknown> = {};
  const campos: string[] = [];

  if (raw.curso !== undefined && raw.curso !== null) {
    if (!isObject(raw.curso)) {
      errors.push('"curso" debe ser un objeto.');
    } else {
      const c = raw.curso;
      if (c.titulo !== undefined) {
        const titulo = typeof c.titulo === 'string' ? c.titulo.trim() : '';
        if (!titulo) errors.push('Curso: "titulo" no puede estar vacío.');
        else if (titulo.length > LIMITS.title) errors.push(`Curso: el título supera los ${LIMITS.title} caracteres.`);
        else (curso.Titulo = titulo), campos.push('título');
      }
      if (c.descripcionCorta !== undefined) {
        if (typeof c.descripcionCorta !== 'string' || c.descripcionCorta.length > LIMITS.short) {
          errors.push(`Curso: "descripcionCorta" debe ser texto de hasta ${LIMITS.short} caracteres.`);
        } else (curso.DescripcionCorta = c.descripcionCorta), campos.push('descripción');
      }
      if (c.contenido !== undefined) {
        if (typeof c.contenido !== 'string' || c.contenido.length > LIMITS.content) errors.push('Curso: "contenido" debe ser texto (markdown).');
        else (curso.Contenido = c.contenido), campos.push('introducción');
      }
      if (c.reglas !== undefined) {
        const reglas = sanitizeReglas(c.reglas);
        if (!reglas) errors.push('Curso: "reglas" debe tener mostrarRespuestaCorrecta, sancionarTrampa o puntosPorVelocidad (true/false).');
        else (curso.Reglas = reglas), campos.push('reglas');
      }
      if (c.certificado !== undefined) {
        const config = sanitizeCertificadoConfig(c.certificado);
        if (!config) errors.push('Curso: "certificado" no tiene opciones válidas (textoOtorga, textoFormacion, mostrarLogo…, mostrarQR).');
        else (curso.CertificadoConfig = config), campos.push('certificado');
      }
    }
  }

  const modulos: ImportedLesson[] = [];
  if (raw.modulos === undefined || raw.modulos === null) {
    if (campos.length === 0 && errors.length === 0) errors.push('El archivo no tiene "modulos" ni datos de "curso".');
  } else if (!Array.isArray(raw.modulos)) {
    errors.push('"modulos" debe ser una lista.');
  } else if (raw.modulos.length > LIMITS.modules) {
    errors.push(`El curso puede tener hasta ${LIMITS.modules} módulos.`);
  } else {
    raw.modulos.forEach((m: unknown, i: number) => {
      const lesson = readLesson(m, `Módulo ${i + 1}`, errors, 'modulo');
      if (lesson) modulos.push(lesson);
    });
    const total = modulos.reduce((sum, m) => sum + 1 + m.submodulos.length, 0);
    if (total > LIMITS.lessons) errors.push(`El archivo tiene ${total} lecciones; el máximo es ${LIMITS.lessons}.`);
  }

  if (errors.length > 0) {
    return {
      errores: errors.length > LIMITS.errors ? [...errors.slice(0, LIMITS.errors), `…y ${errors.length - LIMITS.errors} errores más.`] : errors,
    };
  }

  const resumen: ImportSummary = {
    curso: { titulo: (curso.Titulo as string) ?? null, campos },
    modulos: modulos.map((m) => ({
      titulo: m.titulo,
      tipo: m.tipo,
      juegos: m.juegos.length,
      submodulos: m.submodulos.map((s) => ({ titulo: s.titulo, tipo: s.tipo, juegos: s.juegos.length })),
    })),
    totales: {
      modulos: modulos.length,
      submodulos: modulos.reduce((sum, m) => sum + m.submodulos.length, 0),
      juegos: modulos.reduce((sum, m) => sum + m.juegos.length + m.submodulos.reduce((s, c) => s + c.juegos.length, 0), 0),
    },
  };
  return { importacion: { curso, modulos }, resumen };
}

/** Admin game → game as written in the file (no saved audio: files are not exported). */
function toFileGame(component: any) {
  const game: any = toAdminGame(component);
  if (game.tipo === 'juegos.crestone-simulation') delete game.audio;
  return game;
}

function compareLessons(a: any, b: any) {
  const ao = typeof a.Order === 'number' ? a.Order : null;
  const bo = typeof b.Order === 'number' ? b.Order : null;
  if (ao !== null && bo !== null && ao !== bo) return ao - bo;
  return String(a.Titulo ?? '').localeCompare(String(b.Titulo ?? ''), undefined, { sensitivity: 'base', numeric: true });
}

/**
 * Course (draft) and its lessons (drafts, Juego populated with JUEGO_POPULATE) → course file.
 * Lessons nested deeper than a submodule are listed as submodules of their module.
 */
export function buildCourseFile(course: any, lessons: any[]) {
  const ids = new Set(lessons.map((l) => l.documentId));
  const parentOf = (l: any) => (l.leccione?.documentId && ids.has(l.leccione.documentId) ? l.leccione.documentId : null);
  const childrenOf = (id: string) => lessons.filter((l) => parentOf(l) === id).sort(compareLessons);
  const descendants = (id: string, depth = 0): any[] =>
    depth > 10 ? [] : childrenOf(id).flatMap((child) => [child, ...descendants(child.documentId, depth + 1)]);

  const toFileLesson = (l: any) => {
    const juegos = Array.isArray(l.Juego) ? l.Juego.filter((j: any) => j?.__component) : [];
    return { titulo: l.Titulo ?? '', tipo: lessonType(l.Tipo, juegos), contenido: l.Contenido ?? '', juegos: juegos.map(toFileGame) };
  };

  const curso: Record<string, unknown> = {
    titulo: course.Titulo ?? '',
    descripcionCorta: course.DescripcionCorta ?? '',
    contenido: course.Contenido ?? '',
  };
  if (course.Reglas) curso.reglas = course.Reglas;
  if (course.CertificadoConfig) curso.certificado = course.CertificadoConfig;

  return {
    formato: COURSE_FILE_FORMAT,
    version: COURSE_FILE_VERSION,
    curso,
    modulos: lessons
      .filter((l) => !parentOf(l))
      .sort(compareLessons)
      .map((m) => ({ ...toFileLesson(m), submodulos: descendants(m.documentId).map(toFileLesson) })),
  };
}
