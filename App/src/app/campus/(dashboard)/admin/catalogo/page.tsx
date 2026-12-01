"use client";

import { useEffect, useMemo, useState } from "react";
import { Chip, Toggle } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { mediaUrl } from "@/components/admin/courseDisplay";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type WorkspaceCourse } from "@/lib/api";
import { ROLES } from "@/lib/roles";

type Filter = "todos" | "habilitados" | "deshabilitados";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "habilitados", label: "Habilitados" },
  { value: "deshabilitados", label: "No habilitados" },
];

/** Case- and accent-insensitive search text. */
const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

interface CourseCardProps {
  course: WorkspaceCourse;
  isSaving: boolean;
  onToggle: (course: WorkspaceCourse, habilitado: boolean) => void;
}

function CourseCard({ course, isSaving, onToggle }: CourseCardProps) {
  return (
    <div
      className={`flex flex-col w-full overflow-hidden rounded-xl border bg-container transition-colors ${
        course.habilitado ? "border-info-main/50" : "border-slate-100"
      }`}
    >
      <div className="relative h-[150px] w-full bg-slate-100">
        {course.miniatura ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(course.miniatura.url)}
            alt={course.miniatura.alt || course.titulo}
            className={`h-full w-full object-cover transition ${course.habilitado ? "" : "grayscale opacity-70"}`}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-neutral-500">Sin miniatura</div>
        )}
        {course.marca && (
          <div className="absolute top-3 left-3">
            <Chip variant="alwayslight" label={course.marca} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-1 px-4 pt-4">
        <h3 className="text-lg font-bold text-neutral-900 line-clamp-1" title={course.titulo}>
          {course.titulo || "Sin título"}
        </h3>
        <p className="text-sm text-neutral-800 line-clamp-2 min-h-[40px]">{course.descripcionCorta || "Sin descripción"}</p>
        <p className="text-xs text-neutral-800">
          {course.nivel ? `${course.nivel} · ` : ""}
          {course.alumnos === 0
            ? "Nadie de tu workspace lo empezó"
            : `${course.alumnos} ${course.alumnos === 1 ? "usuario lo empezó" : "usuarios lo empezaron"}`}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 px-4 py-3">
        <span className={`text-sm font-medium ${course.habilitado ? "text-info-main" : "text-neutral-800"}`}>
          {isSaving ? "Guardando…" : course.habilitado ? "Habilitado" : "No habilitado"}
        </span>
        <Toggle checked={course.habilitado} disabled={isSaving} onChange={(next) => onToggle(course, next)} />
      </div>
    </div>
  );
}

export default function AdminCatalogoPage() {
  const { token, user } = useAuth();
  const [confirm, confirmDialog] = useConfirm();
  const [courses, setCourses] = useState<WorkspaceCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("todos");

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    strapiApi
      .getWorkspaceCourses(token)
      .then((data) => {
        if (!cancelled) setCourses(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const setCourseState = (documentId: string, habilitado: boolean) =>
    setCourses((current) => current.map((c) => (c.documentId === documentId ? { ...c, habilitado } : c)));

  const setSavingFor = (documentId: string, on: boolean) =>
    setSaving((current) => {
      const next = new Set(current);
      if (on) next.add(documentId);
      else next.delete(documentId);
      return next;
    });

  const handleToggle = async (course: WorkspaceCourse, habilitado: boolean) => {
    if (!token) return;
    setActionError(null);

    if (!habilitado && course.alumnos > 0) {
      const ok = await confirm({
        title: `¿Quitar "${course.titulo}" del workspace?`,
        description: `${course.alumnos} ${
          course.alumnos === 1 ? "usuario ya lo empezó y dejará" : "usuarios ya lo empezaron y dejarán"
        } de verlo. Su progreso y sus certificados se conservan y vuelven a estar disponibles si lo habilitas de nuevo.`,
        confirmText: "Quitar curso",
        tone: "warning",
      });
      if (!ok) return;
    }

    // Optimistic: the toggle moves right away and goes back if the server refuses.
    setCourseState(course.documentId, habilitado);
    setSavingFor(course.documentId, true);
    try {
      const saved = await strapiApi.setWorkspaceCourseEnabled(token, course.documentId, habilitado);
      setCourseState(course.documentId, saved);
    } catch (err) {
      setCourseState(course.documentId, course.habilitado);
      setActionError(`${course.titulo}: ${(err as Error).message}`);
    } finally {
      setSavingFor(course.documentId, false);
    }
  };

  const visible = useMemo(() => {
    const q = normalize(search.trim());
    return courses.filter((c) => {
      if (filter === "habilitados" && !c.habilitado) return false;
      if (filter === "deshabilitados" && c.habilitado) return false;
      return !q || normalize(`${c.titulo} ${c.descripcionCorta} ${c.marca ?? ""}`).includes(q);
    });
  }, [courses, search, filter]);

  const enabledCount = courses.filter((c) => c.habilitado).length;

  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <div className="flex flex-col gap-6 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Cursos del workspace</h1>
            <p className="text-neutral-800">
              Elige qué cursos de la plataforma ven los usuarios de {user?.workspace?.nombre || "tu workspace"}.
            </p>
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar curso"
            aria-label="Buscar cursos"
            className="h-10 w-64 rounded-md border border-neutral-800 bg-neutral-400 px-3 text-neutral-900 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-info-main/40"
          />
        </div>

        {isLoading ? (
          <p className="text-neutral-800">Cargando cursos…</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : courses.length === 0 ? (
          <p className="text-neutral-800">Todavía no hay cursos publicados en la plataforma.</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-neutral-800">
                {enabledCount} de {courses.length} {courses.length === 1 ? "curso habilitado" : "cursos habilitados"}
              </p>
              <div role="radiogroup" aria-label="Filtrar cursos" className="flex gap-1 rounded-md bg-neutral-500 p-1">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    role="radio"
                    aria-checked={filter === f.value}
                    onClick={() => setFilter(f.value)}
                    className={`rounded px-3 py-1 text-sm transition-colors ${
                      filter === f.value ? "bg-container font-semibold text-neutral-900 shadow-sm" : "text-neutral-800 hover:text-neutral-900"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {actionError && <p className="text-sm text-red-600">{actionError}</p>}

            {visible.length === 0 ? (
              <p className="text-neutral-800">Ningún curso coincide con la búsqueda o el filtro.</p>
            ) : (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {visible.map((course) => (
                  <CourseCard
                    key={course.documentId}
                    course={course}
                    isSaving={saving.has(course.documentId)}
                    onToggle={handleToggle}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
      {confirmDialog}
    </RoleGuard>
  );
}
