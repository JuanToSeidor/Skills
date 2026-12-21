"use client";

import { CaralIcon } from "iconcaral2";
import type { QuestionExtras } from "@/lib/lessonGames";
import { MarkdownEditor } from "../MarkdownEditor";

const SECTIONS = [
  {
    key: "contexto",
    title: "Contexto",
    help: "Se lee antes de responder. Admite imágenes, tablas y todo lo del menú «/».",
  },
  {
    key: "explicacion",
    title: "Explicación",
    help: "Se muestra después de responder. Si el curso no revela la respuesta correcta, solo se ve al acertar.",
  },
] as const;

/**
 * Optional markdown before (contexto) and after (explicacion) a question, or a whole
 * matching/simulation game. Collapsed by default; a filled section shows a dot.
 */
export function QuestionExtrasEditor({
  value,
  onChange,
  readOnly,
  label,
}: {
  value: QuestionExtras;
  onChange: (patch: QuestionExtras) => void;
  readOnly?: boolean;
  /** Names the question in screen-reader labels, e.g. "pregunta 2". */
  label: string;
}) {
  const sections = readOnly ? SECTIONS.filter((s) => value[s.key]?.trim()) : SECTIONS;
  if (sections.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {sections.map((section) => {
        const text = value[section.key] ?? "";
        const filled = text.trim().length > 0;
        return (
          <details key={section.key} className="group rounded-[10px] border border-neutral-500 bg-container">
            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-medium text-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main [&::-webkit-details-marker]:hidden">
              <span className="transition-transform group-open:rotate-90 motion-reduce:transition-none" aria-hidden>
                <CaralIcon name="chevronRigth" size={16} color="currentColor" />
              </span>
              {section.title}
              {!readOnly && <span className="font-normal text-neutral-700">(opcional)</span>}
              {filled && <span className="size-2 rounded-full bg-info-main" aria-label="con contenido" />}
            </summary>
            <div className="flex flex-col gap-2 border-t border-neutral-500 px-4 py-3">
              {!readOnly && <p className="text-xs text-neutral-700">{section.help}</p>}
              <MarkdownEditor
                value={text}
                onChange={(markdown) => onChange({ [section.key]: markdown.trim() ? markdown : null })}
                readOnly={readOnly}
                ariaLabel={`${section.title} de ${label}`}
                placeholder="Escribe '/' para insertar un bloque…"
              />
            </div>
          </details>
        );
      })}
    </div>
  );
}
