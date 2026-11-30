import type { AdminLesson } from "@/lib/api";
import { LESSON_TYPE_LABELS } from "@/lib/lessonGames";

export interface LessonTree {
  /** Top-level lessons, in the order the campus shows them. */
  modules: AdminLesson[];
  /** Direct children of each module, by the module's documentId. */
  children: Map<string, AdminLesson[]>;
}

/** Same order as the campus journey (buildLessonsTree): Order first, then title. */
function compareLessons(a: AdminLesson, b: AdminLesson): number {
  if (a.orden !== null && b.orden !== null && a.orden !== b.orden) return a.orden - b.orden;
  return a.titulo.localeCompare(b.titulo, undefined, { sensitivity: "base", numeric: true });
}

/** Builds modules (lessons without a parent in this course) and their submodules. */
export function buildLessonTree(lessons: AdminLesson[]): LessonTree {
  const ids = new Set(lessons.map((l) => l.documentId));
  const modules: AdminLesson[] = [];
  const children = new Map<string, AdminLesson[]>();

  for (const lesson of lessons) {
    // A parent outside this course is ignored, as on the campus: the lesson shows as a module.
    if (lesson.padre && ids.has(lesson.padre)) {
      const list = children.get(lesson.padre) ?? [];
      list.push(lesson);
      children.set(lesson.padre, list);
    } else {
      modules.push(lesson);
    }
  }

  modules.sort(compareLessons);
  children.forEach((list) => list.sort(compareLessons));
  return { modules, children };
}

const GAME_LABELS: Record<string, string> = {
  "juegos.multiple-choice": "Opción múltiple",
  "juegos.matching": "Parejas",
  "juegos.time-attack": "Contrarreloj",
  "juegos.fill-blanks": "Completar frases",
  "juegos.crestone-simulation": "Simulación CRESTONE",
};

export function gameLabel(tipo: string): string {
  return GAME_LABELS[tipo] ?? tipo.replace(/^juegos\./, "");
}

/** One row under a module: a submodule (child lesson), or a game stored in the module itself. */
export interface Subsection {
  id: string;
  /** "1.1", "1.2"… */
  numero: string;
  titulo: string;
  kind: "juego" | "leccion";
  /** Chip text: the submodule type (Juego, Documentación, Sandbox), or "Juego". */
  etiqueta: string;
  /** Second line: what the submodule holds, or the game type. */
  resumen: string;
  /** Lesson the row is edited in (the submodule itself, or the module that holds the game). */
  lessonId: string;
}

/**
 * Subsections of a module, numbered as on the campus: games stored in the module itself first
 * (older courses have some), then its submodules. A submodule's own games are summarised,
 * not listed: they are edited inside the submodule.
 */
export function moduleSubsections(module: AdminLesson, childLessons: AdminLesson[], moduleNumber: number): Subsection[] {
  const rows: Subsection[] = [];
  let n = 0;

  for (const game of module.juegos) {
    rows.push({
      id: `${module.documentId}:${game.id}`,
      numero: `${moduleNumber}.${++n}`,
      titulo: game.titulo.trim() || gameLabel(game.tipo),
      kind: "juego",
      etiqueta: "Juego",
      resumen: gameLabel(game.tipo),
      lessonId: module.documentId,
    });
  }
  for (const child of childLessons) {
    rows.push({
      id: child.documentId,
      numero: `${moduleNumber}.${++n}`,
      titulo: child.titulo || "Sin título",
      kind: "leccion",
      etiqueta: LESSON_TYPE_LABELS[child.tipo],
      resumen: lessonSummary(child),
      lessonId: child.documentId,
    });
  }
  return rows;
}

function lessonSummary(lesson: AdminLesson): string {
  if (lesson.juegos.length > 0) {
    const kinds = [...new Set(lesson.juegos.map((g) => gameLabel(g.tipo)))];
    return `${plural(lesson.juegos.length, "juego")}: ${kinds.join(", ")}`;
  }
  const parts = [lesson.video ? "video" : null, lesson.contenido.trim() ? "material teórico" : null].filter(Boolean);
  return parts.length > 0 ? parts.join(" y ").replace(/^./, (c) => c.toUpperCase()) : "Sin contenido";
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
