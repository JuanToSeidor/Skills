"use client";

import { useId } from "react";
import { Button } from "caralstable";
import { CaralIcon, type Icons } from "iconcaral2";
import type { Marca, NewCourseInput } from "@/lib/api";
import { FileDropzone, type MediaValue } from "./FileDropzone";

export interface CourseGeneralValues {
  titulo: string;
  descripcionCorta: string;
  estado: NewCourseInput["estado"];
  marca: string | null;
  miniatura: MediaValue | null;
}

interface CourseGeneralPanelProps {
  values: CourseGeneralValues;
  onChange: (patch: Partial<CourseGeneralValues>) => void;
  marcas: Marca[];
  disabled?: boolean;
  /** Saved courses only: deletes the course (the parent confirms first). */
  onDelete?: () => void;
}

export const FIELD = "w-full rounded-md border border-neutral-800 bg-neutral-400 text-neutral-900 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-info-main/40 disabled:opacity-60";

/** Left column of the course creator: the general settings of the course. */
export function CourseGeneralPanel({ values, onChange, marcas, disabled, onDelete }: CourseGeneralPanelProps) {
  const ids = { titulo: useId(), descripcion: useId(), estado: useId(), marca: useId() };
  const selectedMarca = marcas.find((m) => m.documentId === values.marca);

  return (
    <div className="flex flex-col gap-2.5">
      <Field label="Titulo" htmlFor={ids.titulo}>
        <input
          id={ids.titulo}
          type="text"
          value={values.titulo}
          placeholder="Nombre"
          disabled={disabled}
          onChange={(e) => onChange({ titulo: e.target.value })}
          className={`${FIELD} px-3 py-2`}
        />
      </Field>

      <Field label="Miniatura">
        <FileDropzone
          label="Cargar o arrastrar portada"
          accept="image/*"
          value={values.miniatura}
          onChange={(miniatura) => onChange({ miniatura })}
          disabled={disabled}
        />
      </Field>

      <Field label="Descripción corta" htmlFor={ids.descripcion}>
        <textarea
          id={ids.descripcion}
          value={values.descripcionCorta}
          placeholder="Resumen que se muestra en la card del curso"
          disabled={disabled}
          onChange={(e) => onChange({ descripcionCorta: e.target.value })}
          className={`${FIELD} h-[195px] resize-none px-3 py-2`}
        />
      </Field>

      <Field label="Estado" htmlFor={ids.estado}>
        <SelectShell>
          <select
            id={ids.estado}
            value={values.estado}
            disabled={disabled}
            onChange={(e) => onChange({ estado: e.target.value as CourseGeneralValues["estado"] })}
            className={`${FIELD} appearance-none py-2 pl-3 pr-11`}
          >
            <option value="draft">Borrador</option>
            <option value="published">Publicado</option>
          </select>
        </SelectShell>
      </Field>

      <Field label="Marca" htmlFor={ids.marca}>
        <SelectShell icon={selectedMarca?.Icon ? (selectedMarca.Icon as Icons) : undefined}>
          <select
            id={ids.marca}
            value={values.marca ?? ""}
            disabled={disabled}
            onChange={(e) => onChange({ marca: e.target.value || null })}
            className={`${FIELD} appearance-none py-2 pr-11 ${selectedMarca?.Icon ? "pl-11" : "pl-3"}`}
          >
            <option value="">Sin marca</option>
            {marcas.map((marca) => (
              <option key={marca.documentId} value={marca.documentId}>
                {marca.Nombre}
              </option>
            ))}
          </select>
        </SelectShell>
      </Field>

      {onDelete && (
        <div className="mt-4 flex flex-col gap-2 border-t border-neutral-800/20 pt-4">
          <Button variant="danger" iconName="trash" disabled={disabled} onClick={onDelete} style={{ width: "100%" }}>
            Eliminar curso
          </Button>
          <p className="text-xs text-neutral-800">Elimina el curso con todas sus lecciones. No se puede deshacer.</p>
        </div>
      )}
    </div>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div className="flex w-full flex-col gap-2.5">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="leading-4 text-neutral-900">
          {label}
        </label>
      ) : (
        <p className="leading-6 text-neutral-900">{label}</p>
      )}
      {children}
    </div>
  );
}

/** Native select with the design's chevron and an optional leading icon. */
export function SelectShell({ icon, children }: { icon?: Icons; children: React.ReactNode }) {
  return (
    <div className="relative w-full">
      {icon && (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
          <CaralIcon name={icon} size={24} />
        </span>
      )}
      {children}
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2">
        <CaralIcon name="chevronDown" size={24} color="var(--color-neutral-900)" />
      </span>
    </div>
  );
}
