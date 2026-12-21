"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Table, type Column } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { AdminCourseCard } from "@/components/admin/AdminCourseCard";
import { CourseStatusChip, LessonCount, mediaUrl } from "@/components/admin/courseDisplay";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type AdminCourse } from "@/lib/api";
import { ROLES } from "@/lib/roles";

type ViewMode = "table" | "grid";

const editPath = (course: AdminCourse) => `/campus/admin/cursos/${course.documentId}`;
const VIEW_STORAGE_KEY = "admin-cursos-view";

function readStoredView(): ViewMode {
  try {
    return localStorage.getItem(VIEW_STORAGE_KEY) === "grid" ? "grid" : "table";
  } catch {
    return "table";
  }
}

function storeView(view: ViewMode) {
  try {
    localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Storage blocked (private window, etc.): the choice just isn't remembered.
  }
}

interface CourseActions {
  busyId: string | null;
  onToggleVisibility: (course: AdminCourse) => void;
  onDelete: (course: AdminCourse) => void;
}

/** "modified" is published too: the campus shows its last published version. */
const isVisible = (course: AdminCourse) => course.status !== "draft";

const buildColumns = ({ busyId, onToggleVisibility, onDelete }: CourseActions): Column<AdminCourse>[] => [
  { key: "id", header: "ID", width: "80px" },
  {
    key: "titulo",
    header: "Título",
    render: (course) => <span className="font-medium text-neutral-900">{course.titulo || "Sin título"}</span>,
  },
  {
    key: "miniatura",
    header: "Miniatura",
    width: "110px",
    render: (course) =>
      course.miniatura ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={mediaUrl(course.miniatura.thumbnailUrl)}
          alt={course.miniatura.alt || course.titulo}
          className="h-9 w-9 rounded-full object-cover"
        />
      ) : (
        <span className="text-neutral-500">-</span>
      ),
  },
  {
    key: "descripcionCorta",
    header: "Descripción corta",
    render: (course) => (
      <span className="block max-w-md truncate text-neutral-800" title={course.descripcionCorta}>
        {course.descripcionCorta || "-"}
      </span>
    ),
  },
  {
    key: "lecciones",
    header: "Lecciones",
    width: "130px",
    render: (course) => <LessonCount course={course} />,
  },
  {
    key: "status",
    header: "Estado",
    width: "140px",
    render: (course) => <CourseStatusChip status={course.status} />,
  },
  {
    key: "acciones",
    header: "Acciones",
    width: "120px",
    render: (course) => {
      const busy = busyId === course.documentId;
      const visible = isVisible(course);
      return (
        <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
          <Button
            variant="ghost"
            size="sm"
            isIconButton
            iconName={visible ? "eyeSlash" : "eye"}
            disabled={busy}
            title={visible ? "Ocultar del campus" : "Mostrar en el campus"}
            aria-label={visible ? `Ocultar ${course.titulo}` : `Mostrar ${course.titulo}`}
            onClick={() => onToggleVisibility(course)}
          />
          <Button
            variant="ghost"
            size="sm"
            isIconButton
            iconName="trash"
            disabled={busy}
            title="Eliminar curso"
            aria-label={`Eliminar ${course.titulo}`}
            className="hover:!text-danger-main"
            onClick={() => onDelete(course)}
          />
        </div>
      );
    },
  },
];

const VIEW_OPTIONS: { value: ViewMode; label: string; icon: React.ReactNode }[] = [
  {
    value: "table",
    label: "Ver como tabla",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="h-5 w-5" aria-hidden>
        <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
      </svg>
    ),
  },
  {
    value: "grid",
    label: "Ver como cuadrícula",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" className="h-5 w-5" aria-hidden>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
];

function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (view: ViewMode) => void }) {
  return (
    <div role="group" aria-label="Cambiar vista" className="inline-flex rounded-lg border border-slate-200 bg-container p-1 gap-1">
      {VIEW_OPTIONS.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            title={option.label}
            aria-label={option.label}
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors ${
              active ? "bg-info-main text-white" : "text-neutral-800 hover:bg-slate-100"
            }`}
          >
            {option.icon}
          </button>
        );
      })}
    </div>
  );
}

export default function AdminCursosPage() {
  const router = useRouter();
  const { token } = useAuth();
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // RoleGuard renders nothing on the server, so reading storage here can't cause a hydration mismatch.
  const [view, setView] = useState<ViewMode>(readStoredView);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    strapiApi
      .getAdminCourses(token)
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

  const handleToggleVisibility = async (course: AdminCourse) => {
    if (!token) return;
    const hide = isVisible(course);
    if (
      hide &&
      !(await confirm({
        title: `¿Ocultar "${course.titulo || "Sin título"}"?`,
        description: "El curso dejará de verse en el campus para los alumnos hasta que vuelvas a mostrarlo. No se pierde nada.",
        confirmText: "Ocultar curso",
        tone: "warning",
        icon: "eyeSlash",
      }))
    ) {
      return;
    }
    setBusyId(course.documentId);
    setActionError(null);
    try {
      const status = await strapiApi.setAdminCourseVisibility(token, course.documentId, !hide);
      setCourses((prev) => prev.map((c) => (c.documentId === course.documentId ? { ...c, status } : c)));
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (course: AdminCourse) => {
    if (!token) return;
    const ok = await confirm({
      title: `¿Eliminar "${course.titulo || "Sin título"}"?`,
      description:
        "Se eliminarán el curso y todas sus lecciones y juegos. Los alumnos dejarán de verlo. Esta acción no se puede deshacer.",
      confirmText: "Eliminar curso",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(course.documentId);
    setActionError(null);
    try {
      await strapiApi.deleteAdminCourse(token, course.documentId);
      setCourses((prev) => prev.filter((c) => c.documentId !== course.documentId));
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      setBusyId(null);
    }
  };

  const columns = buildColumns({ busyId, onToggleVisibility: handleToggleVisibility, onDelete: handleDelete });

  const handleViewChange = (next: ViewMode) => {
    setView(next);
    storeView(next);
  };

  const handleCreateCourse = () => {
    router.push("/campus/admin/cursos/nuevo");
  };

  return (
    <RoleGuard allow={[ROLES.courseAdmin]}>
      {confirmDialog}
      <div className="flex flex-col gap-6 w-full">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-neutral-800 text-sm font-medium">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Cursos</h1>
            <p className="text-neutral-800">
              Crea y edita los cursos, módulos y lecciones sin entrar al panel de Strapi.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <ViewToggle value={view} onChange={handleViewChange} />
            <Button variant="info" size="lg" iconName="plus" onClick={handleCreateCourse}>
              Crear curso
            </Button>
          </div>
        </div>

        {actionError && <p className="text-red-600">{actionError}</p>}

        {isLoading ? (
          <p className="text-neutral-800">Cargando cursos…</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : courses.length === 0 ? (
          <p className="text-neutral-800">Todavía no hay cursos creados.</p>
        ) : view === "table" ? (
          <Table data={courses} columns={columns} hasBorder className="!shadow-md" onRowClick={(course) => router.push(editPath(course))} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {courses.map((course) => (
              <AdminCourseCard key={course.documentId} course={course} href={editPath(course)} />
            ))}
          </div>
        )}
      </div>
    </RoleGuard>
  );
}
