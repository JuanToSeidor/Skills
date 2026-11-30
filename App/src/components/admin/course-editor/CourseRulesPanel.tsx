"use client";

import { Toggle } from "caralstable";
import type { CourseRules } from "@/lib/courseRules";

const RULES: { key: keyof CourseRules; title: string; description: string }[] = [
  {
    key: "mostrarRespuestaCorrecta",
    title: "Mostrar la respuesta correcta al equivocarse",
    description:
      "Si el usuario presenta una respuesta errónea, el sistema le mostrará inmediatamente la respuesta correcta antes de pasar a la siguiente pregunta.",
  },
  {
    key: "sancionarTrampa",
    title: "Sancionar a quien salte las reglas",
    description:
      "Los usuarios que intenten saltar al certificado sin terminar las lecciones verán el video de penalización y perderán sus vidas, sus Bolts y el progreso del curso.",
  },
  {
    key: "puntosPorVelocidad",
    title: "Activar puntos extra por velocidad",
    description: "Los usuarios que completen las actividades rápido ganarán puntos adicionales.",
  },
];

/** "General" tab: on/off rules of how the course behaves for students. */
export function CourseRulesPanel({
  rules,
  onChange,
  disabled,
}: {
  rules: CourseRules;
  onChange: (patch: Partial<CourseRules>) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex w-full flex-col items-center p-2.5">
      <div className="flex w-full max-w-[750px] flex-col gap-2.5 py-2.5">
        <div className="flex flex-col">
          <h2 className="text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-900">Reglas del curso</h2>
          <p className="text-neutral-800">Define cómo se comporta el curso para los alumnos. Los cambios se aplican al guardar.</p>
        </div>

        <ul className="flex flex-col divide-y divide-neutral-500 rounded-lg border border-neutral-500">
          {RULES.map((rule) => (
            <li key={rule.key} className="flex flex-col gap-1 p-4">
              {/* The label is the switch's accessible name. */}
              <Toggle
                checked={rules[rule.key]}
                onChange={(checked) => onChange({ [rule.key]: checked })}
                label={rule.title}
                disabled={disabled}
                className="font-medium text-neutral-900"
              />
              <p className="pl-[52px] text-sm text-neutral-800">{rule.description}</p>
              {rule.key === "puntosPorVelocidad" && rules.puntosPorVelocidad && (
                <p className="pl-[52px] text-sm text-warning-main">
                  La opción queda guardada, pero el cálculo del bonus todavía no está activo en el campus.
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
