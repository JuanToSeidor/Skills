/**
 * A whole course as one JSON file (course admin "Importar" tab).
 * Same format the backend validates (backend-app/src/course-admin/course-import.ts).
 * Only text: videos, images and voice-overs are uploaded afterwards in the editor.
 */
import type { LessonType } from "./lessonGames";

export const COURSE_FILE_FORMAT = "skills-curso";
export const COURSE_FILE_VERSION = 1;
/** The API accepts JSON bodies up to 1 MB; a text-only course is far smaller. */
export const COURSE_FILE_MAX_BYTES = 900 * 1024;

export type ImportMode = "agregar" | "reemplazar";

/** What a file will create, as the backend read it (dry run). */
export interface ImportSummary {
  curso: { titulo: string | null; campos: string[] };
  modulos: {
    titulo: string;
    tipo: LessonType;
    juegos: number;
    submodulos: { titulo: string; tipo: LessonType; juegos: number }[];
  }[];
  totales: { modulos: number; submodulos: number; juegos: number };
}

/** Example file with every lesson and game type, to start from. */
export const COURSE_FILE_TEMPLATE = {
  formato: COURSE_FILE_FORMAT,
  version: COURSE_FILE_VERSION,
  curso: {
    titulo: "Nombre del curso",
    descripcionCorta: "Una o dos frases que describen el curso.",
    contenido: "## Bienvenida\n\nTexto de la introducción del curso, en **markdown**.",
    reglas: { mostrarRespuestaCorrecta: false, sancionarTrampa: true, puntosPorVelocidad: false },
    certificado: { textoOtorga: "Otorga el presente certificado a", textoFormacion: "Por haber completado la formación" },
  },
  modulos: [
    {
      titulo: "Módulo 1: Primeros pasos",
      contenido: "Material teórico del módulo, en markdown.",
      submodulos: [
        {
          titulo: "Repaso rápido",
          tipo: "juego",
          juegos: [
            {
              tipo: "multiple-choice",
              titulo: "¿Qué recuerdas?",
              subtitulo: null,
              preguntas: [
                {
                  pregunta: "¿Cuál es la respuesta correcta?",
                  contexto: "Opcional. Markdown que se lee antes de responder; admite imágenes: ![texto](https://...)",
                  explicacion: "Opcional. Markdown que se muestra después de responder.",
                  opciones: [
                    { texto: "Esta", esCorrecta: true },
                    { texto: "Esta no", esCorrecta: false },
                  ],
                },
              ],
            },
            {
              tipo: "matching",
              titulo: "Une cada concepto",
              explicacion: "Opcional. Se muestra al terminar de unir todas las parejas.",
              parejas: [
                { concepto: "Concepto A", definicion: "Definición de A" },
                { concepto: "Concepto B", definicion: "Definición de B" },
              ],
            },
            {
              tipo: "time-attack",
              titulo: "Contrarreloj",
              tiempoSegundos: 60,
              preguntas: [
                {
                  pregunta: "Pregunta rápida",
                  opciones: [
                    { texto: "Correcta", esCorrecta: true },
                    { texto: "Incorrecta", esCorrecta: false },
                  ],
                },
              ],
            },
            {
              tipo: "fill-blanks",
              titulo: "Completa la frase",
              preguntas: [
                {
                  frase: "Skills organiza los cursos en [1] y [2].",
                  opciones: [
                    { texto: "módulos", encaje: 1 },
                    { texto: "submódulos", encaje: 2 },
                    { texto: "carpetas", encaje: 0 },
                  ],
                },
              ],
            },
          ],
        },
        {
          titulo: "Para leer más",
          tipo: "documentacion",
          contenido: "Contenido adicional en markdown.",
        },
        {
          titulo: "Práctica en el simulador",
          tipo: "sandbox",
          juegos: [
            {
              tipo: "crestone-simulation",
              titulo: "Crea una conexión",
              descripcion: "Configura la conexión de origen con estos datos.",
              conexion: "source",
              requisitos: [
                { key: "name", label: "Nombre", expected: "Conexion_Ventas", iconName: "", useBrand: false },
                { key: "hostAddress", label: "Host", expected: "10.0.0.1", iconName: "", useBrand: false },
              ],
            },
          ],
        },
      ],
    },
  ],
};

/** Saves a JSON value as a file download. */
export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** "Skills Express: Primeros pasos" → "skills-express-primeros-pasos". */
export function fileSlug(text: string) {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "curso";
}
