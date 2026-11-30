/** Rules of a course, set in the "General" tab of the course editor (Strapi field `Reglas`). */
export interface CourseRules {
  /** After a wrong answer, the game shows the right one before moving on. */
  mostrarRespuestaCorrecta: boolean;
  /** Jumping to the locked certificate shows the cheating video and resets the course progress. */
  sancionarTrampa: boolean;
  /** Extra points for finishing fast (the bonus rule is not defined yet). */
  puntosPorVelocidad: boolean;
}

/** Defaults keep how courses behaved before rules existed. */
export const DEFAULT_COURSE_RULES: CourseRules = {
  mostrarRespuestaCorrecta: false,
  sancionarTrampa: true,
  puntosPorVelocidad: false,
};

/** Saved value (any shape) → complete rules, defaults for anything missing. */
export function resolveCourseRules(raw: unknown): CourseRules {
  const saved = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
  const flag = (key: keyof CourseRules) => (typeof saved[key] === "boolean" ? (saved[key] as boolean) : DEFAULT_COURSE_RULES[key]);
  return {
    mostrarRespuestaCorrecta: flag("mostrarRespuestaCorrecta"),
    sancionarTrampa: flag("sancionarTrampa"),
    puntosPorVelocidad: flag("puntosPorVelocidad"),
  };
}
