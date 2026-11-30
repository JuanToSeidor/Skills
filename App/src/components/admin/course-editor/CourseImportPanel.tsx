"use client";

import { useId, useState } from "react";
import { Alert, Button, Chip, Toggle } from "caralstable";
import { CaralIcon } from "iconcaral2";
import { useAuth } from "@/context/AuthContext";
import { CourseImportError, strapiApi } from "@/lib/api";
import {
  COURSE_FILE_MAX_BYTES,
  COURSE_FILE_TEMPLATE,
  downloadJson,
  fileSlug,
  type ImportMode,
  type ImportSummary,
} from "@/lib/courseFile";
import { LESSON_TYPE_LABELS } from "@/lib/lessonGames";
import type { ConfirmOptions } from "@/components/admin/ConfirmDialog";
import { plural } from "./lessonTree";

interface CourseImportPanelProps {
  /** The course being edited; without it the file creates a new course. */
  course: { documentId: string; titulo: string } | null;
  /** Modules the course has now (for the "reemplazar" warning). */
  currentModules: number;
  /** Unsaved changes in the editor, lost when the import reloads it. */
  isDirty: boolean;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Called after importing; `documentId` is the course that holds the import. */
  onImported: (documentId: string) => void;
}

type FileState =
  | { status: "checking"; name: string }
  | { status: "invalid"; name: string; errores: string[] }
  | { status: "valid"; name: string; archivo: unknown; resumen: ImportSummary };

/** "Importar" tab: load a whole course (course data, modules, submodules and games) from one JSON file. */
export function CourseImportPanel({ course, currentModules, isDirty, confirm, onImported }: CourseImportPanelProps) {
  const { token } = useAuth();
  const inputId = useId();
  const [file, setFile] = useState<FileState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [modo, setModo] = useState<ImportMode>("agregar");
  const [incluirCurso, setIncluirCurso] = useState(true);
  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const check = async (picked: File | undefined) => {
    if (!picked || !token) return;
    setError(null);
    const invalid = (errores: string[]) => setFile({ status: "invalid", name: picked.name, errores });
    if (picked.size > COURSE_FILE_MAX_BYTES) return invalid(["El archivo supera los 900 KB. Divide el curso en varios archivos."]);

    setFile({ status: "checking", name: picked.name });
    let archivo: unknown;
    try {
      archivo = JSON.parse(await picked.text());
    } catch (err) {
      return invalid([`No es un JSON válido: ${err instanceof Error ? err.message : "revisa el formato"}.`]);
    }
    try {
      const { resumen } = await strapiApi.importAdminCourse(token, course?.documentId ?? null, { archivo, modo: "agregar", simular: true });
      setFile({ status: "valid", name: picked.name, archivo, resumen });
    } catch (err) {
      if (err instanceof CourseImportError) invalid(err.errores);
      else invalid([err instanceof Error ? err.message : "No se pudo revisar el archivo."]);
    }
  };

  const exportCourse = async () => {
    if (!token || !course) return;
    setError(null);
    setIsWorking(true);
    try {
      downloadJson(`${fileSlug(course.titulo)}.json`, await strapiApi.exportAdminCourse(token, course.documentId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo exportar el curso");
    } finally {
      setIsWorking(false);
    }
  };

  const runImport = async () => {
    if (!token || file?.status !== "valid") return;
    const { resumen } = file;
    const replacing = Boolean(course) && modo === "reemplazar" && currentModules > 0;
    const ok = await confirm(
      !course
        ? {
            title: `¿Crear el curso "${resumen.curso.titulo}"?`,
            description: `Se crea en Borrador con ${what(resumen)}.${isDirty ? " Lo que escribiste en este formulario sin guardar se descarta." : ""}`,
            confirmText: "Crear curso",
            tone: "info",
          }
        : {
            title: replacing ? "¿Reemplazar todas las lecciones?" : "¿Importar el archivo?",
            description:
              (replacing
                ? `Se eliminan los ${plural(currentModules, "módulo")} actuales con sus submódulos y juegos, y se crean ${what(resumen)}. Esta acción no se puede deshacer.`
                : `Se agregan ${what(resumen)} después de los módulos actuales.`) +
              (incluirCurso && resumen.curso.campos.length > 0 ? ` También se reemplazan: ${resumen.curso.campos.join(", ")}.` : "") +
              (isDirty ? " Los cambios sin guardar del editor se descartan." : ""),
            confirmText: replacing ? "Reemplazar lecciones" : "Importar",
            tone: replacing ? "danger" : "info",
          },
    );
    if (!ok) return;

    setIsWorking(true);
    setError(null);
    try {
      const result = await strapiApi.importAdminCourse(token, course?.documentId ?? null, { archivo: file.archivo, modo, incluirCurso });
      onImported(result.documentId ?? course!.documentId);
    } catch (err) {
      if (err instanceof CourseImportError) setFile({ status: "invalid", name: file.name, errores: err.errores });
      else setError(err instanceof Error ? err.message : "No se pudo importar el archivo");
      setIsWorking(false);
    }
  };

  const hasCourseFields = file?.status === "valid" && file.resumen.curso.campos.length > 0;

  return (
    <div className="flex w-full flex-col items-center p-2.5">
      <div className="flex w-full max-w-[750px] flex-col gap-4 py-2.5">
        <div className="flex flex-col">
          <h2 className="text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-900">Importar desde JSON</h2>
          <p className="text-neutral-800">
            Carga el curso completo desde un solo archivo: datos del curso, módulos, submódulos y juegos.
            Los videos, imágenes y audios no se incluyen; súbelos después desde cada editor.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            iconName="arrowDown"
            className="border border-neutral-800"
            onClick={() => downloadJson("plantilla-curso.json", COURSE_FILE_TEMPLATE)}
          >
            Descargar plantilla
          </Button>
          {course && (
            <Button variant="ghost" size="sm" iconName="arrowDown" className="border border-neutral-800" onClick={exportCourse} disabled={isWorking}>
              Exportar este curso
            </Button>
          )}
        </div>

        {error && <Alert variant="danger" title={error} />}

        {!file ? (
          <label
            htmlFor={inputId}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              check(event.dataTransfer.files?.[0]);
            }}
            className={`flex w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-2.5 py-[43px] text-center transition-colors ${
              isDragging ? "bg-info-100 outline-dashed outline-2 outline-info-main" : "bg-neutral-500 hover:brightness-[0.98]"
            }`}
          >
            <CaralIcon name="cloudUp" size={58} color="var(--color-neutral-800)" />
            <span className="text-neutral-800">Cargar o arrastrar archivo JSON</span>
            <input
              id={inputId}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(event) => {
                check(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        ) : (
          <div className="flex items-center gap-2.5 rounded-lg border border-neutral-500 p-2.5">
            <CaralIcon name="checkList" size={20} color="var(--color-neutral-800)" />
            <span className="min-w-0 flex-1 truncate text-neutral-900">{file.name}</span>
            {file.status === "checking" && <span className="text-sm text-neutral-800">Revisando…</span>}
            <Button variant="ghost" size="sm" onClick={() => setFile(null)} disabled={isWorking}>
              Quitar
            </Button>
          </div>
        )}

        {file?.status === "invalid" && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg border border-danger-main p-4">
            <p className="font-semibold text-danger-main">
              {file.errores.length === 1 ? "El archivo tiene 1 problema" : `El archivo tiene ${file.errores.length} problemas`}
            </p>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-neutral-900">
              {file.errores.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            <p className="text-sm text-neutral-800">Corrige el archivo y vuelve a cargarlo. No se importó nada.</p>
          </div>
        )}

        {file?.status === "valid" && (
          <>
            <section aria-label="Contenido del archivo" className="flex flex-col gap-2.5 rounded-lg border border-neutral-500 p-4">
              <div className="flex flex-col">
                <h3 className="text-lg font-semibold leading-7 text-neutral-900">{file.resumen.curso.titulo ?? course?.titulo ?? "Curso"}</h3>
                <p className="text-neutral-800">{what(file.resumen)}</p>
              </div>
              <ol className="flex flex-col gap-2">
                {file.resumen.modulos.map((m, i) => (
                  <li key={i} className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="w-8 shrink-0 font-semibold text-info-main">{String(i + 1).padStart(2, "0")}</span>
                      <span className="min-w-0 flex-1 font-medium text-neutral-900">{m.titulo}</span>
                      {m.juegos > 0 && <span className="text-sm text-neutral-800">{plural(m.juegos, "juego")}</span>}
                    </div>
                    {m.submodulos.length > 0 && (
                      <ol className="ml-4 flex flex-col gap-1 border-l-2 border-info-main pl-4">
                        {m.submodulos.map((s, j) => (
                          <li key={j} className="flex items-center gap-2 text-sm">
                            <span className="w-8 shrink-0 text-neutral-800">
                              {i + 1}.{j + 1}
                            </span>
                            <span className="min-w-0 flex-1 text-neutral-900">{s.titulo}</span>
                            {s.juegos > 0 && <span className="text-neutral-800">{plural(s.juegos, "juego")}</span>}
                            <Chip label={LESSON_TYPE_LABELS[s.tipo]} variant={s.tipo === "juego" ? "info" : "default"} hasBorder />
                          </li>
                        ))}
                      </ol>
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {course && (
              <fieldset className="flex flex-col gap-2 rounded-lg border border-neutral-500 p-4">
                <legend className="px-1 font-semibold text-neutral-900">Cómo importar</legend>
                <ModeOption
                  checked={modo === "agregar"}
                  onChange={() => setModo("agregar")}
                  title="Agregar al final"
                  description="Los módulos del archivo se suman después de los actuales."
                />
                <ModeOption
                  checked={modo === "reemplazar"}
                  onChange={() => setModo("reemplazar")}
                  title="Reemplazar todas las lecciones"
                  description={
                    currentModules > 0
                      ? `Se eliminan los ${plural(currentModules, "módulo")} actuales con sus submódulos y juegos.`
                      : "El curso todavía no tiene módulos."
                  }
                />
                {hasCourseFields && (
                  <div className="mt-2 flex flex-col gap-1 border-t border-neutral-500 pt-3">
                    <Toggle
                      checked={incluirCurso}
                      onChange={setIncluirCurso}
                      label="Actualizar también los datos del curso"
                      className="font-medium text-neutral-900"
                    />
                    <p className="pl-[52px] text-sm text-neutral-800">Se reemplazan: {file.resumen.curso.campos.join(", ")}.</p>
                  </div>
                )}
              </fieldset>
            )}

            {isDirty && <Alert variant="warning" title="Tienes cambios sin guardar en el editor: al importar se descartan." />}

            <div className="flex justify-end">
              <Button variant="info" iconName="arrowUp" onClick={runImport} disabled={isWorking}>
                {isWorking ? "Importando…" : course ? "Importar" : "Crear curso desde el archivo"}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ModeOption({ checked, onChange, title, description }: { checked: boolean; onChange: () => void; title: string; description: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-md p-2 hover:bg-container">
      <input type="radio" name="modo-importacion" checked={checked} onChange={onChange} className="mt-1 h-4 w-4 accent-[var(--color-info-main)]" />
      <span className="flex flex-col">
        <span className="font-medium text-neutral-900">{title}</span>
        <span className="text-sm text-neutral-800">{description}</span>
      </span>
    </label>
  );
}

/** "2 módulos, 3 submódulos y 5 juegos". */
function what(resumen: ImportSummary) {
  const { modulos, submodulos, juegos } = resumen.totales;
  const parts = [plural(modulos, "módulo"), plural(submodulos, "submódulo"), plural(juegos, "juego")];
  return `${parts.slice(0, -1).join(", ")} y ${parts[parts.length - 1]}`;
}
