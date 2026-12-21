"use client";

import { Fragment } from "react";
import type { BlankOption, BlankQuestion } from "@/lib/lessonGames";
import { FIELD } from "../CourseGeneralPanel";
import { Table, type Column } from "caralstable";
import { AddButton, IconAction, INLINE_INPUT, TimBubble } from "./gameUi";
import { QuestionExtrasEditor } from "./QuestionExtrasEditor";

const MAX_OPTIONS = 12;
const BLANK_RE = /\[([1-3])\]/g;

/** Blanks used in a sentence: [1], [2] and/or [3]. */
export function sentenceBlanks(frase: string): number[] {
  return [...new Set([...frase.matchAll(BLANK_RE)].map((m) => Number(m[1])))].sort();
}

/** Sentences with up to three blanks ([1], [2], [3]) and the words that fill them. */
export function FillBlanksEditor({
  preguntas,
  onChange,
  readOnly,
}: {
  preguntas: BlankQuestion[];
  onChange: (preguntas: BlankQuestion[]) => void;
  readOnly?: boolean;
}) {
  const setQuestion = (index: number, patch: Partial<BlankQuestion>) =>
    onChange(preguntas.map((q, i) => (i === index ? { ...q, ...patch } : q)));
  const setOption = (qIndex: number, oIndex: number, patch: Partial<BlankOption>) =>
    setQuestion(qIndex, { opciones: preguntas[qIndex].opciones.map((o, i) => (i === oIndex ? { ...o, ...patch } : o)) });

  return (
    <div className="flex flex-col gap-10">
      {preguntas.map((question, qIndex) => {
        const blanks = sentenceBlanks(question.frase);
        const unfilled = blanks.filter((b) => !question.opciones.some((o) => o.encaje === b));
        return (
          <div key={qIndex} className="flex flex-col gap-5">
            <div className="flex items-start gap-2">
              <TimBubble>
                <textarea
                  value={question.frase}
                  onChange={(e) => setQuestion(qIndex, { frase: e.target.value })}
                  readOnly={readOnly}
                  rows={1}
                  aria-label={`Frase ${qIndex + 1}`}
                  aria-describedby={`blank-help-${qIndex}`}
                  placeholder="Escribe la frase y marca los espacios con [1], [2] y [3]…"
                  className={`${INLINE_INPUT} resize-none text-xl leading-8 text-neutral-900 [field-sizing:content] md:text-[26px] md:leading-[40px]`}
                />
                {!readOnly && (
                  <p id={`blank-help-${qIndex}`} className="text-sm text-neutral-800">
                    Escribe [1], [2] o [3] donde va cada espacio en blanco.
                  </p>
                )}
              </TimBubble>
              {!readOnly && preguntas.length > 1 && (
                <IconAction icon="trash" label={`Eliminar frase ${qIndex + 1}`} danger onClick={() => onChange(preguntas.filter((_, i) => i !== qIndex))} />
              )}
            </div>

            {blanks.length > 0 && <SentencePreview frase={question.frase} opciones={question.opciones} />}
            {unfilled.length > 0 && (
              <p role="status" className="text-sm text-warning-main">
                Falta una opción para {unfilled.map((b) => `[${b}]`).join(", ")}.
              </p>
            )}

            <BlankOptionsTable
              opciones={question.opciones}
              questionNumber={qIndex + 1}
              onChangeOption={(oIndex, patch) => setOption(qIndex, oIndex, patch)}
              onRemove={(oIndex) => setQuestion(qIndex, { opciones: question.opciones.filter((_, i) => i !== oIndex) })}
              readOnly={readOnly}
            />
            {!readOnly && question.opciones.length < MAX_OPTIONS && (
              <AddButton
                onClick={() => setQuestion(qIndex, { opciones: [...question.opciones, { texto: "", encaje: unfilled[0] ?? 0 }] })}
              >
                Agregar opción
              </AddButton>
            )}

            <QuestionExtrasEditor
              value={question}
              onChange={(patch) => setQuestion(qIndex, patch)}
              readOnly={readOnly}
              label={`la frase ${qIndex + 1}`}
            />
          </div>
        );
      })}

      {!readOnly && (
        <AddButton
          onClick={() => onChange([...preguntas, { frase: "", opciones: [{ texto: "", encaje: 1 }, { texto: "", encaje: 0 }] }])}
        >
          Agregar frase
        </AddButton>
      )}
    </div>
  );
}

/** The sentence with each blank filled by its right answer, so the author can read it whole. */
function SentencePreview({ frase, opciones }: { frase: string; opciones: BlankOption[] }) {
  const parts = frase.split(/(\[[1-3]\])/);
  return (
    <p className="rounded-xl border border-neutral-500 px-4 py-3 text-center text-lg leading-loose text-neutral-900" aria-label="Frase completa">
      {parts.map((part, i) => {
        const blank = /^\[([1-3])\]$/.exec(part);
        if (!blank) return <Fragment key={i}>{part}</Fragment>;
        const answer = opciones.find((o) => o.encaje === Number(blank[1]))?.texto.trim();
        return (
          <span
            key={i}
            className={`mx-1 inline-block min-w-[80px] rounded-lg border-2 px-2 align-middle text-base leading-8 ${
              answer ? "border-info-main bg-info-100 text-info-hard" : "border-dashed border-neutral-800 text-neutral-800"
            }`}
          >
            {answer || blank[1]}
          </span>
        );
      })}
    </p>
  );
}

type BlankRow = BlankOption & { id: number };

/** Answer words of one sentence: the word and the blank it fills (or "Distractor"). */
function BlankOptionsTable({
  opciones,
  questionNumber,
  onChangeOption,
  onRemove,
  readOnly,
}: {
  opciones: BlankOption[];
  questionNumber: number;
  onChangeOption: (index: number, patch: Partial<BlankOption>) => void;
  onRemove: (index: number) => void;
  readOnly?: boolean;
}) {
  const columns: Column<BlankRow>[] = [
    { key: "numero", header: "#", width: "55px", render: (row) => row.id + 1 },
    {
      key: "texto",
      header: "Palabra",
      render: (row) => (
        <textarea
          value={row.texto}
          onChange={(e) => onChangeOption(row.id, { texto: e.target.value })}
          readOnly={readOnly}
          rows={1}
          aria-label={`Palabra ${row.id + 1} de la frase ${questionNumber}`}
          placeholder="Palabra…"
          className={`${INLINE_INPUT} w-full resize-none leading-6 [field-sizing:content] ${row.encaje > 0 ? "text-info-hard" : "text-neutral-800"}`}
        />
      ),
    },
    {
      key: "encaje",
      header: "Va en",
      width: "160px",
      render: (row) => (
        <select
          value={row.encaje}
          onChange={(e) => onChangeOption(row.id, { encaje: Number(e.target.value) })}
          disabled={readOnly}
          aria-label={`Dónde va la palabra ${row.id + 1}`}
          className={`${FIELD} px-2 py-1 text-sm`}
        >
          <option value={1}>Espacio [1]</option>
          <option value={2}>Espacio [2]</option>
          <option value={3}>Espacio [3]</option>
          <option value={0}>Distractor</option>
        </select>
      ),
    },
  ];
  if (!readOnly) {
    columns.push({
      key: "accion",
      header: "",
      width: "56px",
      render: (row) =>
        opciones.length > 1 ? <IconAction icon="x" label={`Quitar palabra ${row.id + 1}`} onClick={() => onRemove(row.id)} /> : null,
    });
  }

  return <Table data={opciones.map((o, id) => ({ ...o, id }))} columns={columns} />;
}
