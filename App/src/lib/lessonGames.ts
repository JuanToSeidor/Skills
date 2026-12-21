/**
 * Lesson types and games as the campus course admin edits them.
 * Same shape the backend returns and accepts (backend-app/src/course-admin/lesson-games.ts).
 */

export type LessonType = "juego" | "documentacion" | "sandbox";

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  juego: "Juego",
  documentacion: "Documentación",
  sandbox: "Sandbox",
};

/**
 * Optional markdown around a question (or a whole matching/simulation game):
 * contexto is read before answering, explicacion after. Empty or null = not shown.
 */
export interface QuestionExtras {
  contexto?: string | null;
  explicacion?: string | null;
}

export interface ChoiceOption {
  texto: string;
  esCorrecta: boolean;
  icono: string | null;
}

/** Time attack ignores the extras: the backend clears them. */
export interface ChoiceQuestion extends QuestionExtras {
  pregunta: string;
  opciones: ChoiceOption[];
}

export interface BlankOption {
  texto: string;
  /** Blank it fills: 1, 2 or 3; 0 = a wrong answer that fits nowhere. */
  encaje: number;
}

export interface BlankQuestion extends QuestionExtras {
  /** Sentence with [1], [2] and [3] where the blanks go. */
  frase: string;
  opciones: BlankOption[];
}

export interface MatchingPair {
  concepto: string;
  definicion: string;
  icono: string | null;
}

export interface SimulationRequirement {
  key: string;
  label: string;
  expected: string;
  iconName: string;
  useBrand: boolean;
}

interface GameBase {
  titulo: string;
  subtitulo: string | null;
}

export type Game =
  | (GameBase & { tipo: "juegos.multiple-choice"; preguntas: ChoiceQuestion[] })
  | (GameBase & { tipo: "juegos.time-attack"; tiempoSegundos: number | null; preguntas: ChoiceQuestion[] })
  | (GameBase & { tipo: "juegos.fill-blanks"; preguntas: BlankQuestion[] })
  | (GameBase & QuestionExtras & { tipo: "juegos.matching"; parejas: MatchingPair[] })
  | (GameBase &
      QuestionExtras & {
      tipo: "juegos.crestone-simulation";
      descripcion: string;
      conexion: "source" | "destination";
      requisitos: SimulationRequirement[];
      /** Saved voice-over; send it back to keep it. */
      audio: { id: number; url: string; name: string } | null;
    });

export type GameType = Game["tipo"];

/** Games offered by the "+" of each lesson type, in the order of the design. */
export const GAME_TYPES_BY_LESSON: Record<LessonType, GameType[]> = {
  juego: ["juegos.multiple-choice", "juegos.matching", "juegos.time-attack", "juegos.fill-blanks"],
  documentacion: [],
  sandbox: ["juegos.crestone-simulation"],
};

export const GAME_TYPE_LABELS: Record<GameType, string> = {
  "juegos.multiple-choice": "Multiple choice",
  "juegos.matching": "Matching",
  "juegos.time-attack": "Time attack",
  "juegos.fill-blanks": "Producto en frases",
  "juegos.crestone-simulation": "Simulación Crestone",
};

/** A new game with a sensible starting content, ready to be filled in. */
export function newGame(tipo: GameType): Game {
  const question = (): ChoiceQuestion => ({
    pregunta: "",
    opciones: [
      { texto: "", esCorrecta: true, icono: null },
      { texto: "", esCorrecta: false, icono: null },
    ],
  });
  switch (tipo) {
    case "juegos.multiple-choice":
      return { tipo, titulo: "", subtitulo: null, preguntas: [question()] };
    case "juegos.time-attack":
      return { tipo, titulo: "", subtitulo: null, tiempoSegundos: 60, preguntas: [question()] };
    case "juegos.fill-blanks":
      return {
        tipo,
        titulo: "",
        subtitulo: null,
        preguntas: [{ frase: "", opciones: [{ texto: "", encaje: 1 }, { texto: "", encaje: 0 }] }],
      };
    case "juegos.matching":
      return {
        tipo,
        titulo: "",
        subtitulo: null,
        parejas: [
          { concepto: "", definicion: "", icono: null },
          { concepto: "", definicion: "", icono: null },
        ],
      };
    case "juegos.crestone-simulation":
      return { tipo, titulo: "", subtitulo: null, descripcion: "", conexion: "source", requisitos: [], audio: null };
  }
}
