"use client";

import type { MatchingPair } from "@/lib/lessonGames";
import { CaralIcon } from "iconcaral2";
import { AddButton, IconAction, INLINE_INPUT, OptionCard, TimBubble } from "./gameUi";

const MAX_PAIRS = 12;

/** Concept ↔ definition pairs; students match them in random order. */
export function MatchingEditor({
  parejas,
  onChange,
  readOnly,
}: {
  parejas: MatchingPair[];
  onChange: (parejas: MatchingPair[]) => void;
  readOnly?: boolean;
}) {
  const setPair = (index: number, patch: Partial<MatchingPair>) => onChange(parejas.map((p, i) => (i === index ? { ...p, ...patch } : p)));

  return (
    <div className="flex flex-col gap-5">
      <TimBubble>
        <p className="text-xl leading-8 text-neutral-900 md:text-[26px] md:leading-[40px]">Une cada concepto con su definición.</p>
      </TimBubble>

      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1.4fr)_auto] items-stretch gap-x-2.5 gap-y-[18px] pb-2">
        <p className="text-center text-sm font-medium text-neutral-800">Conceptos</p>
        <span />
        <p className="text-center text-sm font-medium text-neutral-800">Definiciones</p>
        <span />
        {parejas.map((pair, index) => (
          <div key={index} className="contents">
            {/* The concept's icon is kept as saved; the campus still shows it. */}
            <OptionCard compact>
              <textarea
                value={pair.concepto}
                onChange={(e) => setPair(index, { concepto: e.target.value })}
                readOnly={readOnly}
                rows={1}
                aria-label={`Concepto ${index + 1}`}
                placeholder="Concepto…"
                className={`${INLINE_INPUT} resize-none font-medium leading-6 text-neutral-800 [field-sizing:content]`}
              />
            </OptionCard>
            <span aria-hidden className="flex items-center justify-center">
              <CaralIcon name="arrowRight" size={24} color="var(--color-neutral-800)" />
            </span>
            <OptionCard compact>
              <textarea
                value={pair.definicion}
                onChange={(e) => setPair(index, { definicion: e.target.value })}
                readOnly={readOnly}
                rows={1}
                aria-label={`Definición ${index + 1}`}
                placeholder="Definición…"
                className={`${INLINE_INPUT} resize-none leading-6 text-neutral-800 [field-sizing:content]`}
              />
            </OptionCard>
            {readOnly ? (
              <span />
            ) : (
              <span className="flex items-center">
                <IconAction
                  icon="x"
                  label={`Quitar pareja ${index + 1}`}
                  disabled={parejas.length <= 2}
                  onClick={() => onChange(parejas.filter((_, i) => i !== index))}
                />
              </span>
            )}
          </div>
        ))}
      </div>

      {!readOnly && parejas.length < MAX_PAIRS && (
        <AddButton onClick={() => onChange([...parejas, { concepto: "", definicion: "", icono: null }])}>Agregar pareja</AddButton>
      )}
    </div>
  );
}
