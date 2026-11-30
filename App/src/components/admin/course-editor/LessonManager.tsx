"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Chip, Table, type Column } from "caralstable";
import { CaralIcon } from "iconcaral2";
import type { AdminLesson } from "@/lib/api";
import { moduleSubsections, plural, type LessonTree, type Subsection } from "./lessonTree";
import { FileDropzone, type MediaValue } from "./FileDropzone";
import { MarkdownEditor } from "./MarkdownEditor";
import { useReorder } from "./useReorder";

const SOON = "Disponible próximamente";

/** Unsaved changes to a module; a key that is missing means "unchanged". */
export interface LessonEdit {
  contenido?: string;
  /** null removes the saved video. */
  video?: MediaValue | null;
}

interface LessonManagerProps {
  tree: LessonTree;
  /** Module documentIds in their current (maybe unsaved) order. */
  order: string[];
  onOrderChange: (order: string[]) => void;
  /** Submodule documentIds of a module in their current (maybe unsaved) order. */
  childOrder: (moduleDocumentId: string) => string[];
  onChildOrderChange: (moduleDocumentId: string, order: string[]) => void;
  /** Opens the course's Introducción tab (the fixed "00" entry). */
  onOpenIntro: () => void;
  /** Unsaved video/text changes, by lesson documentId. */
  edits: Record<string, LessonEdit>;
  onEdit: (lessonDocumentId: string, patch: LessonEdit) => void;
  /** Deletes a module with its submodules (asks first). */
  onDeleteModule: (module: AdminLesson, submodules: number) => void;
  /** Preview mode: the module content is shown as students see it. */
  readOnly?: boolean;
  disabled?: boolean;
  /** Submodule editor of a lesson. */
  lessonHref: (lessonDocumentId: string) => string;
  /** Editor of a new submodule of a module. */
  newSubmoduleHref: (moduleDocumentId: string) => string;
}

/** "Lecciones" tab: course modules (reorderable) with their submodules (reorderable too), and the selected module's detail. */
export function LessonManager({
  tree,
  order,
  onOrderChange,
  childOrder,
  onChildOrderChange,
  onOpenIntro,
  edits,
  onEdit,
  onDeleteModule,
  readOnly,
  disabled,
  lessonHref,
  newSubmoduleHref,
}: LessonManagerProps) {
  const byId = useMemo(() => {
    const map = new Map<string, AdminLesson>(tree.modules.map((m) => [m.documentId, m]));
    tree.children.forEach((list) => list.forEach((l) => map.set(l.documentId, l)));
    return map;
  }, [tree]);
  const modules = order.map((id) => byId.get(id)).filter((m): m is AdminLesson => Boolean(m));
  const childrenOf = (moduleId: string) =>
    childOrder(moduleId)
      .map((id) => byId.get(id))
      .filter((l): l is AdminLesson => Boolean(l));
  const subsectionsOf = (module: AdminLesson, index: number) => moduleSubsections(module, childrenOf(module.documentId), index + 1);
  const subsectionCount = modules.reduce((sum, m, i) => sum + subsectionsOf(m, i).length, 0);

  const [selectedId, setSelectedId] = useState<string | null>(modules[0]?.documentId ?? null);
  const reorder = useReorder(order, onOrderChange, disabled);

  const selectedIndex = modules.findIndex((m) => m.documentId === selectedId);
  const selected = selectedIndex >= 0 ? modules[selectedIndex] : null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-col text-neutral-900">
        <h2 className="text-xl font-semibold leading-7 tracking-[-0.1px]">Gestor de módulos</h2>
        <p>Organiza las lecciones y el material teórico; refuerza lo aprendido con juegos y prácticas.</p>
      </div>
      <p className="text-sm font-medium text-neutral-800">
        {plural(modules.length, "módulo")}&nbsp;&nbsp;/&nbsp;&nbsp;{plural(subsectionCount, "subsección", "subsecciones")}
      </p>

      <div className="grid grid-cols-1 gap-2.5 py-5 xl:grid-cols-[minmax(300px,388px)_minmax(0,1fr)]">
        <section aria-label="Estructura del curso" className="flex flex-col gap-2.5 self-stretch rounded-lg border border-neutral-500 p-2.5">
          <div className="flex items-end gap-2.5">
            <div className="flex min-w-0 flex-1 flex-col">
              <h3 className="text-[17px] font-semibold leading-[26px] text-neutral-900">Estructura del curso</h3>
              <p className="text-xs leading-[18px] text-neutral-800">Módulos y actividades de refuerzo</p>
            </div>
            <Button variant="ghost" size="sm" className="border border-neutral-800" disabled title={SOON}>
              + Agregar módulo
            </Button>
          </div>

          <button
            type="button"
            onClick={onOpenIntro}
            className="flex w-full items-start gap-2.5 rounded-lg bg-neutral-500 p-2.5 text-left text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-800 transition-colors hover:text-neutral-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
            title="Ir a la pestaña Introducción"
          >
            <span>00</span>
            <span>Introducción</span>
          </button>

          {modules.length === 0 ? (
            <p className="rounded-lg border border-dashed border-neutral-800 p-4 text-center text-neutral-800">
              Este curso todavía no tiene lecciones.
            </p>
          ) : (
            <ol className="flex flex-col gap-2.5" aria-describedby="lesson-reorder-help">
              {modules.map((module, index) => {
                const childLessons = childrenOf(module.documentId);
                const isSelected = module.documentId === selectedId;
                const isDragging = module.documentId === reorder.draggingId;
                const number = String(index + 1).padStart(2, "0");
                return (
                  <li
                    key={module.documentId}
                    {...reorder.itemProps(module.documentId)}
                    className={`flex flex-col gap-2.5 rounded-lg p-2.5 transition-[background-color,border-color,opacity,box-shadow] duration-200 motion-reduce:transition-none ${
                      isSelected ? "bg-info-100" : "border border-neutral-500 hover:border-neutral-800"
                    } ${isDragging ? "opacity-50 shadow-lg ring-2 ring-info-main" : ""}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        {...reorder.handleProps(module.documentId, module.titulo || "Módulo")}
                        className="shrink-0 cursor-grab rounded active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main disabled:cursor-not-allowed"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={isSelected ? "/img/grip-activo.svg" : "/img/grip.svg"} alt="" width={15} height={28} draggable={false} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedId(module.documentId)}
                        aria-expanded={isSelected}
                        className="flex min-w-0 flex-1 items-center gap-2.5 rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
                      >
                        <span
                          className={`shrink-0 text-xl font-semibold leading-7 tracking-[-0.1px] ${
                            isSelected ? "text-info-light" : "text-neutral-800"
                          }`}
                        >
                          {number}
                        </span>
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-xl font-semibold leading-7 tracking-[-0.1px] text-seidor-main">
                            {module.titulo || "Sin título"}
                          </span>
                          <span className="text-sm font-medium leading-[14px] text-neutral-800">{moduleSummary(module, childLessons)}</span>
                        </span>
                      </button>
                    </div>

                    {isSelected && (
                      <>
                        <SubmoduleList
                          module={module}
                          moduleNumber={index + 1}
                          childLessons={childLessons}
                          onChildOrderChange={(next) => onChildOrderChange(module.documentId, next)}
                          lessonHref={lessonHref}
                          disabled={disabled}
                        />
                        <Link
                          href={newSubmoduleHref(module.documentId)}
                          aria-disabled={disabled}
                          className={`flex w-full items-center justify-center gap-2 rounded-md border border-neutral-800 px-4 py-1.5 text-sm text-neutral-900 transition-colors hover:border-info-main hover:text-info-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main ${
                            disabled ? "pointer-events-none opacity-50" : ""
                          }`}
                        >
                          <CaralIcon name="plus" size={15} color="currentColor" />
                          Agregar Subsección
                        </Link>
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
          <p id="lesson-reorder-help" className="sr-only">
            Arrastra un módulo o un submódulo para cambiar su orden, o enfoca su asa y usa las flechas arriba y abajo. El orden se guarda con el
            botón Guardar.
          </p>
          <p aria-live="polite" className="sr-only">
            {reorder.announcement}
          </p>
        </section>

        {selected ? (
          <ModuleDetail
            module={selected}
            number={selectedIndex + 1}
            subsections={subsectionsOf(selected, selectedIndex)}
            lessonHref={lessonHref}
            edit={edits[selected.documentId] ?? {}}
            onEdit={(patch) => onEdit(selected.documentId, patch)}
            onDelete={() => onDeleteModule(selected, childrenOf(selected.documentId).length)}
            readOnly={readOnly || disabled}
          />
        ) : (
          <div className="flex items-center justify-center rounded-lg border border-neutral-500 p-10 text-center text-neutral-800">
            Selecciona un módulo para ver su contenido.
          </div>
        )}
      </div>
    </div>
  );
}

interface SubmoduleListProps {
  module: AdminLesson;
  moduleNumber: number;
  childLessons: AdminLesson[];
  onChildOrderChange: (order: string[]) => void;
  lessonHref: (lessonDocumentId: string) => string;
  disabled?: boolean;
}

/**
 * Subsections of the open module: its own games first (fixed), then each submodule with its
 * games, draggable to change the submodule order.
 */
function SubmoduleList({ module, moduleNumber, childLessons, onChildOrderChange, lessonHref, disabled }: SubmoduleListProps) {
  const childIds = childLessons.map((l) => l.documentId);
  const reorder = useReorder(childIds, onChildOrderChange, disabled);
  const rows = moduleSubsections(module, childLessons, moduleNumber);
  const ownGames = rows.filter((r) => r.lessonId === module.documentId);

  if (rows.length === 0) return <p className="py-1 pl-2.5 text-sm text-neutral-800">Este módulo todavía no tiene subsecciones.</p>;

  return (
    <div className="flex gap-2.5 py-2.5 pl-2.5">
      <div className="w-0.5 shrink-0 self-stretch bg-info-main" />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {ownGames.length > 0 && (
          <ul className="flex flex-col gap-4">
            {ownGames.map((sub) => (
              <SubsectionRow key={sub.id} sub={sub} href={lessonHref(sub.lessonId)} />
            ))}
          </ul>
        )}
        {childLessons.length > 0 && (
          <ol className="flex flex-col gap-1" aria-label={`Submódulos de ${module.titulo || "este módulo"}`}>
            {childLessons.map((child) => {
              const group = rows.filter((r) => r.lessonId === child.documentId);
              const isDragging = reorder.draggingId === child.documentId;
              return (
                <li
                  key={child.documentId}
                  {...reorder.itemProps(child.documentId)}
                  className={`-ml-1 flex items-start gap-1.5 rounded-md py-1 pl-1 transition-[background-color,opacity,box-shadow] motion-reduce:transition-none ${
                    isDragging ? "bg-container opacity-60 shadow-md ring-2 ring-info-main" : "hover:bg-container"
                  }`}
                >
                  {childLessons.length > 1 && (
                    <button
                      type="button"
                      {...reorder.handleProps(child.documentId, child.titulo || "Submódulo")}
                      className="mt-0.5 shrink-0 cursor-grab rounded p-0.5 active:cursor-grabbing focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main disabled:cursor-not-allowed"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src="/img/grip-activo.svg" alt="" width={8} height={15} draggable={false} className="h-[15px] w-2" />
                    </button>
                  )}
                  <ul className="flex min-w-0 flex-1 flex-col gap-3">
                    {group.map((sub) => (
                      <SubsectionRow key={sub.id} sub={sub} href={lessonHref(sub.lessonId)} />
                    ))}
                  </ul>
                </li>
              );
            })}
          </ol>
        )}
        <p aria-live="polite" className="sr-only">
          {reorder.announcement}
        </p>
      </div>
    </div>
  );
}

function SubsectionRow({ sub, href }: { sub: Subsection; href: string }) {
  return (
    <li className="flex items-center gap-2.5">
      <Link
        href={href}
        className="min-w-0 flex-1 truncate rounded text-neutral-900 hover:text-info-main hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
        title={`Editar ${sub.titulo} (${sub.resumen})`}
      >
        {sub.numero}&nbsp;&nbsp;{sub.titulo}
      </Link>
      <SubsectionChip subsection={sub} />
    </li>
  );
}

interface ModuleDetailProps {
  module: AdminLesson;
  number: number;
  subsections: Subsection[];
  lessonHref: (lessonDocumentId: string) => string;
  edit: LessonEdit;
  onEdit: (patch: LessonEdit) => void;
  onDelete: () => void;
  readOnly?: boolean;
}

function ModuleDetail({ module, number, subsections, lessonHref, edit, onEdit, onDelete, readOnly }: ModuleDetailProps) {
  const video: MediaValue | null = "video" in edit ? (edit.video ?? null) : module.video ? { kind: "remote", ...module.video } : null;
  const contenido = edit.contenido ?? module.contenido;

  const columns: Column<Subsection>[] = [
    { key: "numero", header: "#", width: "70px" },
    {
      key: "titulo",
      header: "Nombre",
      render: (sub) => (
        <span className="flex flex-col">
          <span className="text-neutral-900">{sub.titulo}</span>
          <span className="text-sm text-neutral-800">{sub.resumen}</span>
        </span>
      ),
    },
    { key: "tipo", header: "Tipo", width: "140px", render: (sub) => <SubsectionChip subsection={sub} /> },
    {
      key: "accion",
      header: "Acción",
      width: "101px",
      render: (sub) => (
        <Link
          href={lessonHref(sub.lessonId)}
          aria-label={`Editar ${sub.titulo}`}
          className="inline-flex items-center justify-center rounded-md border border-neutral-800 px-4 py-1.5 text-sm text-neutral-900 transition-colors hover:border-info-main hover:text-info-main focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main"
        >
          Editar
        </Link>
      ),
    },
  ];

  return (
    <section aria-label={`Módulo ${number}`} className="flex min-w-0 flex-col gap-2.5 self-stretch rounded-lg border border-neutral-500 p-2.5">
      <div className="flex items-start gap-2.5">
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-neutral-800">Módulo {number}</p>
          <h3 className="text-2xl font-semibold leading-8 tracking-[-0.144px] text-neutral-900">{module.titulo || "Sin título"}</h3>
        </div>
        {!readOnly && (
          <Button variant="ghost" size="sm" iconName="trash" className="shrink-0 border border-neutral-800" onClick={onDelete}>
            Eliminar módulo
          </Button>
        )}
      </div>

      <div className="flex flex-col">
        <h4 className="text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-900">Contenido del módulo</h4>
        <p className="text-neutral-800">Lección y material teórico para aprender.</p>
      </div>

      {(!readOnly || video) && (
        <FileDropzone
          key={module.documentId}
          label="Cargar o arrastrar Video Introduccion"
          accept="video/*"
          value={video}
          onChange={(next) => onEdit({ video: next })}
          size="lg"
          disabled={readOnly}
        />
      )}

      <div className="flex w-full flex-col items-center p-2.5">
        <div className="flex w-full max-w-[750px] flex-col gap-2.5 py-2.5">
          <h4 className="text-lg font-semibold leading-7 text-neutral-900">{module.titulo || "Sin título"}</h4>
          {/* Keyed by module: the editor reads its markdown only on mount; unsaved text lives in `edit`. */}
          <MarkdownEditor
            key={module.documentId}
            initialMarkdown={contenido}
            onChange={(markdown) => onEdit({ contenido: markdown })}
            readOnly={readOnly}
            placeholder="Escribe el material teórico del módulo. Usa / para insertar títulos, listas o imágenes."
          />
        </div>
      </div>

      <div className="flex flex-col">
        <h4 className="text-xl font-semibold leading-7 tracking-[-0.1px] text-neutral-900">Submódulos de refuerzo</h4>
        <p className="text-neutral-800">Juegos y prácticas asociados a este módulo.</p>
      </div>
      {subsections.length > 0 ? (
        <Table data={subsections} columns={columns} />
      ) : (
        <p className="text-neutral-800">Este módulo todavía no tiene juegos ni prácticas.</p>
      )}
    </section>
  );
}

function SubsectionChip({ subsection }: { subsection: Subsection }) {
  return (
    <span className="shrink-0" title={subsection.resumen}>
      <Chip label={subsection.etiqueta} variant={subsection.etiqueta === "Juego" ? "info" : "default"} hasBorder />
    </span>
  );
}

function moduleSummary(module: AdminLesson, childLessons: AdminLesson[]) {
  const games = module.juegos.length + childLessons.reduce((sum, child) => sum + child.juegos.length, 0);
  const parts: string[] = [];
  if (module.video || module.contenido.trim()) parts.push("1 lección");
  if (module.contenido.trim()) parts.push("material teórico");
  if (childLessons.length > 0) parts.push(plural(childLessons.length, "submódulo"));
  if (games > 0) parts.push(plural(games, "juego"));
  if (module.status === "draft") parts.push("borrador");
  return parts.length > 0 ? parts.join(" · ") : "Sin contenido";
}
