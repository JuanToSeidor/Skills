"use client";

import { CaralIcon } from "iconcaral2";
import type { ChoiceOption, ChoiceQuestion } from "@/lib/lessonGames";
import { AddButton, IconAction, INLINE_INPUT, OptionCard, TimBubble } from "./gameUi";
import { QuestionExtrasEditor } from "./QuestionExtrasEditor";

const MAX_OPTIONS = 12;

interface ChoiceGameEditorProps {
  preguntas: ChoiceQuestion[];
  onChange: (preguntas: ChoiceQuestion[]) => void;
  readOnly?: boolean;
  /** Context and explanation per question (multiple choice; time attack has none). */
  withExtras?: boolean;
}

/** Questions with answer cards (multiple choice and time attack), edited in place. */
export function ChoiceGameEditor({ preguntas, onChange, readOnly, withExtras }: ChoiceGameEditorProps) {
  const setQuestion = (index: number, patch: Partial<ChoiceQuestion>) =>
    onChange(preguntas.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  const setOption = (qIndex: number, oIndex: number, patch: Partial<ChoiceOption>) =>
    setQuestion(qIndex, { opciones: preguntas[qIndex].opciones.map((o, i) => (i === oIndex ? { ...o, ...patch } : o)) });

  return (
    <div className="flex flex-col gap-10">
      {preguntas.map((question, qIndex) => (
        <div key={qIndex} className="flex flex-col gap-5">
          <div className="flex items-start gap-2">
            <TimBubble>
              <textarea
                value={question.pregunta}
                onChange={(e) => setQuestion(qIndex, { pregunta: e.target.value })}
                readOnly={readOnly}
                rows={1}
                aria-label={`Pregunta ${qIndex + 1}`}
                placeholder="Escribe la pregunta…"
                className={`${INLINE_INPUT} resize-none text-xl leading-8 text-neutral-900 [field-sizing:content] md:text-[26px] md:leading-[40px]`}
              />
            </TimBubble>
            {!readOnly && preguntas.length > 1 && (
              <IconAction icon="trash" label={`Eliminar pregunta ${qIndex + 1}`} danger onClick={() => onChange(preguntas.filter((_, i) => i !== qIndex))} />
            )}
          </div>

          {withExtras && question.opciones.filter((o) => o.esCorrecta).length > 1 && (
            <p className="text-sm text-info-hard">
              Varias respuestas correctas: el alumno debe marcarlas todas y pulsar «Comprobar» para acertar.
            </p>
          )}

          <div className="grid grid-cols-1 gap-x-2.5 gap-y-[18px] pb-2 sm:grid-cols-2">
            {question.opciones.map((option, oIndex) => (
              <OptionCard key={oIndex} active={option.esCorrecta} compact>
                {/* The option's icon is kept as saved; the check marks the right answer(s). */}
                <button
                  type="button"
                  onClick={() => setOption(qIndex, oIndex, { esCorrecta: !option.esCorrecta })}
                  disabled={readOnly}
                  aria-pressed={option.esCorrecta}
                  aria-label={`${option.esCorrecta ? "Respuesta correcta" : "Marcar como correcta"}: opción ${oIndex + 1}`}
                  title={option.esCorrecta ? "Respuesta correcta (clic para desmarcar)" : "Marcar como correcta"}
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main disabled:cursor-default ${
                    option.esCorrecta
                      ? "border-info-main bg-info-main text-white"
                      : "border-neutral-800 text-neutral-800 enabled:hover:border-info-main enabled:hover:text-info-main"
                  }`}
                >
                  <CaralIcon name="check" size={14} color="currentColor" />
                </button>
                <textarea
                  value={option.texto}
                  onChange={(e) => setOption(qIndex, oIndex, { texto: e.target.value })}
                  readOnly={readOnly}
                  rows={1}
                  aria-label={`Opción ${oIndex + 1} de la pregunta ${qIndex + 1}`}
                  placeholder="Opción…"
                  className={`${INLINE_INPUT} resize-none leading-6 [field-sizing:content] ${option.esCorrecta ? "text-info-hard" : "text-neutral-800"}`}
                />
                {!readOnly && question.opciones.length > 2 && (
                  <IconAction
                    icon="x"
                    label={`Quitar opción ${oIndex + 1}`}
                    onClick={() => setQuestion(qIndex, { opciones: question.opciones.filter((_, i) => i !== oIndex) })}
                  />
                )}
              </OptionCard>
            ))}
            {!readOnly && question.opciones.length < MAX_OPTIONS && (
              <AddButton
                onClick={() => setQuestion(qIndex, { opciones: [...question.opciones, { texto: "", esCorrecta: false, icono: null }] })}
              >
                Agregar opción
              </AddButton>
            )}
          </div>

          {withExtras && (
            <QuestionExtrasEditor
              value={question}
              onChange={(patch) => setQuestion(qIndex, patch)}
              readOnly={readOnly}
              label={`la pregunta ${qIndex + 1}`}
            />
          )}
        </div>
      ))}

      {!readOnly && (
        <AddButton
          onClick={() =>
            onChange([
              ...preguntas,
              {
                pregunta: "",
                opciones: [
                  { texto: "", esCorrecta: true, icono: null },
                  { texto: "", esCorrecta: false, icono: null },
                ],
              },
            ])
          }
        >
          Agregar pregunta
        </AddButton>
      )}
    </div>
  );
}
