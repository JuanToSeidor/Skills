export interface LessonSummary {
  /** Top-level lessons, without the exam: submodules and games are activities inside them. */
  count: number;
  hasExam: boolean;
}

interface LessonNode {
  documentId: string;
  Titulo?: string | null;
  /** Parent lesson. */
  leccione?: { documentId: string } | null;
}

/** "Examen final", "🏁 Examen final"… Courses mark their exam only by its title. */
const EXAM_TITLE = /^[^\p{L}\p{N}]*examen\b/iu;

/** What a course card announces, from every lesson of the course (parents and children). */
export function summarizeLessons(lessons: LessonNode[]): LessonSummary {
  const ids = new Set(lessons.map((lesson) => lesson.documentId));
  // A lesson whose parent is not visible is shown as top-level, same as in the course map.
  const topLevel = lessons.filter((lesson) => !lesson.leccione || !ids.has(lesson.leccione.documentId));
  const exams = topLevel.filter((lesson) => EXAM_TITLE.test(lesson.Titulo ?? ""));
  return { count: topLevel.length - exams.length, hasExam: exams.length > 0 };
}

/** "1 lección", "6 lecciones · Examen final". */
export function lessonsLabel({ count, hasExam }: LessonSummary): string {
  const lessons = `${count} ${count === 1 ? "lección" : "lecciones"}`;
  return hasExam ? `${lessons} · Examen final` : lessons;
}
