"use client";

import { useEffect, useMemo, useState } from "react";
import { Button, Chip, Drawer, Table, type Column } from "caralstable";
import { CaralIcon, type Icons } from "iconcaral2";
import { RoleGuard } from "@/components/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import {
  strapiApi,
  type WorkspaceCourseSummary,
  type WorkspaceStudentSummary,
  type WorkspaceSummary,
} from "@/lib/api";
import { ROLES } from "@/lib/roles";

const dateFormat = new Intl.DateTimeFormat("es", { day: "2-digit", month: "short", year: "numeric" });
const monthFormat = new Intl.DateTimeFormat("es", { month: "short", timeZone: "UTC" });

const fullName = (s: WorkspaceStudentSummary) => [s.nombre, s.apellido].filter(Boolean).join(" ") || "Sin nombre";

/** Case- and accent-insensitive search text. */
const normalize = (value: string) => value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** 5400 → "1 h 30 min"; 0 → "0 min". */
function formatDuration(seconds: number | null) {
  if (seconds === null) return "–";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

/** "Hoy", "Hace 3 días", or the date for older activity. */
function formatActivity(iso: string | null) {
  if (!iso) return "Sin registro";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Hoy";
  if (days === 1) return "Ayer";
  if (days < 30) return `Hace ${days} días`;
  return dateFormat.format(new Date(iso));
}

const STATE_CHIP: Record<WorkspaceStudentSummary["estado"], { label: string; variant: "success" | "warning" | "danger" }> = {
  activo: { label: "Activo", variant: "success" },
  pendiente: { label: "Pendiente", variant: "warning" },
  bloqueado: { label: "Bloqueado", variant: "danger" },
};

function ProgressBar({ value, label }: { value: number | null; label?: string }) {
  if (value === null) return <span className="text-sm text-neutral-800">–</span>;
  return (
    <div className="flex min-w-[120px] items-center gap-2">
      <div
        className="h-2 flex-1 overflow-hidden rounded-full bg-neutral-500"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Progreso"}
      >
        <div className="h-full rounded-full bg-info-main" style={{ width: `${value}%` }} />
      </div>
      <span className="w-10 text-right text-sm font-medium text-neutral-900">{value}%</span>
    </div>
  );
}

function StatCard({ icon, label, value, detail }: { icon: Icons; label: string; value: string; detail?: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-container p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-medium text-neutral-800">
        <span className="flex size-8 items-center justify-center rounded-md bg-info-100 text-info-main" aria-hidden>
          <CaralIcon name={icon} size={18} color="currentColor" />
        </span>
        {label}
      </div>
      <p className="text-3xl font-semibold text-neutral-900">{value}</p>
      {detail && <p className="text-xs text-neutral-800">{detail}</p>}
    </div>
  );
}

/** Certificates issued per month: plain CSS bars, the only dated series there is. */
function CertificatesChart({ months }: { months: WorkspaceSummary["certificadosPorMes"] }) {
  const max = Math.max(1, ...months.map((m) => m.total));
  const total = months.reduce((sum, m) => sum + m.total, 0);
  return (
    <section aria-labelledby="cert-chart" className="flex flex-col gap-4 rounded-lg bg-container p-4 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="cert-chart" className="text-lg font-semibold text-neutral-900">Certificados por mes</h2>
        <span className="text-sm text-neutral-800">{total} en los últimos 12 meses</span>
      </div>
      <ol className="flex h-40 items-end gap-2" aria-label="Certificados emitidos cada mes">
        {months.map((m) => {
          const [year, month] = m.mes.split("-").map(Number);
          const name = monthFormat.format(new Date(Date.UTC(year, month - 1, 1)));
          return (
            <li key={m.mes} className="flex h-full flex-1 flex-col items-center justify-end gap-1" aria-label={`${name} ${year}: ${m.total}`}>
              <span className="text-xs font-medium text-neutral-900">{m.total || ""}</span>
              <div
                className={`w-full max-w-10 rounded-t ${m.total ? "bg-info-main" : "bg-neutral-500"}`}
                style={{ height: `${m.total ? Math.max(6, (m.total / max) * 100) : 3}%` }}
              />
              <span className="text-xs capitalize text-neutral-800">{name.replace(".", "")}</span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** One row per student and started course (students without courses get one row), ";"-separated for Excel. */
function downloadCsv(summary: WorkspaceSummary, workspaceName: string) {
  const header = [
    "Nombre", "Apellido", "Email", "Estado", "Última actividad", "XP", "Certificados",
    "Curso", "Lecciones del curso", "Lecciones completadas", "Progreso (%)", "Tiempo de estudio (min)", "Fecha certificado",
  ];
  const rows: (string | number)[][] = [];
  for (const s of summary.alumnos) {
    const base = [s.nombre, s.apellido, s.email, STATE_CHIP[s.estado].label, s.ultimaActividad?.slice(0, 10) ?? "", s.exp, s.certificados];
    if (s.cursos.length === 0) rows.push([...base, "", "", "", "", "", ""]);
    for (const c of s.cursos) {
      rows.push([...base, c.titulo, c.lecciones, c.completadas, c.progreso, Math.round(c.segundos / 60), c.certificado?.slice(0, 10) ?? ""]);
    }
  }
  const cell = (v: string | number) => {
    const text = String(v);
    return /[";\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [header, ...rows].map((r) => r.map(cell).join(";")).join("\r\n");
  // BOM: Excel reads the accents as UTF-8.
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const slug = normalize(workspaceName).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "workspace";
  link.download = `resumen-${slug}-${summary.generadoEn.slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function WorkspaceSummaryPage() {
  const { token, user } = useAuth();
  const [summary, setSummary] = useState<WorkspaceSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<WorkspaceStudentSummary | null>(null);
  const workspaceName = user?.workspace?.nombre || "tu workspace";

  useEffect(() => {
    if (!token) return;
    strapiApi
      .getWorkspaceSummary(token)
      .then(setSummary)
      .catch((err) => setError(err instanceof Error ? err.message : "No se pudo cargar el resumen"));
  }, [token]);

  const students = useMemo(() => {
    const list = summary?.alumnos ?? [];
    const q = normalize(search.trim());
    return q ? list.filter((s) => normalize(`${fullName(s)} ${s.email}`).includes(q)) : list;
  }, [summary, search]);

  const courseColumns: Column<WorkspaceCourseSummary & { id: string }>[] = [
    {
      key: "titulo",
      header: "Curso",
      render: (c) => (
        <span className="flex flex-col gap-1">
          <span className="font-medium text-neutral-900">{c.titulo || "Sin título"}</span>
          {!c.habilitado && <span className="text-xs text-neutral-800">Ya no está habilitado</span>}
        </span>
      ),
    },
    { key: "lecciones", header: "Lecciones", width: "110px" },
    { key: "alumnos", header: "Alumnos", width: "100px" },
    { key: "terminados", header: "Terminados", width: "120px" },
    { key: "progresoPromedio", header: "Progreso promedio", width: "200px", render: (c) => <ProgressBar value={c.progresoPromedio} /> },
    { key: "segundosPromedio", header: "Tiempo promedio", width: "150px", render: (c) => formatDuration(c.segundosPromedio) },
  ];

  const studentColumns: Column<WorkspaceStudentSummary>[] = [
    {
      key: "nombre",
      header: "Alumno",
      render: (s) => (
        <span className="flex flex-col">
          <span className="font-medium text-neutral-900">{fullName(s)}</span>
          <span className="text-xs text-neutral-800">{s.email}</span>
        </span>
      ),
    },
    {
      key: "estado",
      header: "Estado",
      width: "130px",
      render: (s) => <Chip label={STATE_CHIP[s.estado].label} variant={STATE_CHIP[s.estado].variant} hasBorder />,
    },
    { key: "ultimaActividad", header: "Última actividad", width: "150px", render: (s) => formatActivity(s.ultimaActividad) },
    { key: "cursos", header: "Cursos", width: "90px", render: (s) => s.cursos.length },
    { key: "leccionesCompletadas", header: "Lecciones", width: "100px" },
    { key: "progresoPromedio", header: "Progreso", width: "190px", render: (s) => <ProgressBar value={s.progresoPromedio} /> },
    { key: "segundosEstudio", header: "Tiempo", width: "120px", render: (s) => formatDuration(s.segundosEstudio) },
    { key: "exp", header: "XP", width: "80px" },
    { key: "certificados", header: "Certificados", width: "120px" },
  ];

  const t = summary?.totales;

  return (
    <RoleGuard allow={[ROLES.workspaceAdmin]}>
      <div className="flex w-full flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-neutral-800">Administrador</p>
            <h1 className="text-2xl font-semibold text-neutral-900">Resumen</h1>
            <p className="text-neutral-800">Seguimiento del aprendizaje de los alumnos de {workspaceName}.</p>
          </div>
          <Button
            variant="ghost"
            className="border border-neutral-800"
            disabled={!summary}
            onClick={() => summary && downloadCsv(summary, workspaceName)}
          >
            Exportar CSV
          </Button>
        </div>

        {error ? (
          <p className="text-red-600">{error}</p>
        ) : !summary || !t ? (
          <p className="text-neutral-800">Cargando resumen…</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard
                icon="users"
                label="Alumnos"
                value={String(t.alumnos)}
                detail={`${t.pendientes} sin primer ingreso · ${t.bloqueados} bloqueados`}
              />
              <StatCard icon="bolt" label="Activos últimos 7 días" value={String(t.activos7)} detail={`${t.activos30} en los últimos 30 días`} />
              <StatCard icon="checkList" label="Lecciones completadas" value={String(t.leccionesCompletadas)} detail={`${t.cursosHabilitados} cursos habilitados`} />
              <StatCard icon="clock" label="Tiempo de estudio" value={formatDuration(t.segundosEstudio)} detail="Suma de todos los alumnos" />
              <StatCard icon="certificate" label="Certificados emitidos" value={String(t.certificados)} />
              <StatCard
                icon="chartSimple"
                label="Progreso promedio"
                value={t.progresoPromedio === null ? "–" : `${t.progresoPromedio}%`}
                detail="De los cursos que los alumnos iniciaron"
              />
            </div>

            <CertificatesChart months={summary.certificadosPorMes} />

            <section aria-labelledby="by-course" className="flex flex-col gap-3">
              <h2 id="by-course" className="text-lg font-semibold text-neutral-900">Por curso</h2>
              {summary.cursos.length === 0 ? (
                <p className="text-neutral-800">Tu workspace todavía no tiene cursos habilitados.</p>
              ) : (
                <Table data={summary.cursos.map((c) => ({ ...c, id: c.documentId }))} columns={courseColumns} hasBorder className="!shadow-md" />
              )}
            </section>

            <section aria-labelledby="by-student" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h2 id="by-student" className="text-lg font-semibold text-neutral-900">Por alumno</h2>
                  <p className="text-sm text-neutral-800">
                    {search ? `${students.length} de ${summary.alumnos.length} alumnos` : `${summary.alumnos.length} alumnos`}. Haz clic en uno para ver su
                    progreso por curso.
                  </p>
                </div>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Nombre o email"
                  aria-label="Buscar alumnos"
                  className="h-10 w-64 rounded-md border border-neutral-800 bg-neutral-400 px-3 text-neutral-900 placeholder:text-neutral-800 focus:outline-none focus:ring-2 focus:ring-info-main/40"
                />
              </div>
              {summary.alumnos.length === 0 ? (
                <p className="text-neutral-800">Todavía no hay alumnos en tu workspace.</p>
              ) : students.length === 0 ? (
                <p className="text-neutral-800">Ningún alumno coincide con la búsqueda.</p>
              ) : (
                <Table data={students} columns={studentColumns} hasBorder className="!shadow-md" onRowClick={setSelected} />
              )}
            </section>

            <p className="text-xs text-neutral-800">
              Actualizado {dateFormat.format(new Date(summary.generadoEn))}. La última actividad se registra cuando el alumno guarda progreso o empieza un curso.
            </p>
          </>
        )}
      </div>

      <Drawer isOpen={selected !== null} onClose={() => setSelected(null)} size="lg" title={selected ? fullName(selected) : ""}>
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-800">
              <span>{selected.email}</span>
              <Chip label={STATE_CHIP[selected.estado].label} variant={STATE_CHIP[selected.estado].variant} hasBorder />
              <span>Última actividad: {formatActivity(selected.ultimaActividad)}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard icon="checkList" label="Lecciones" value={String(selected.leccionesCompletadas)} />
              <StatCard icon="clock" label="Tiempo" value={formatDuration(selected.segundosEstudio)} />
              <StatCard icon="bolt" label="XP" value={String(selected.exp)} />
              <StatCard icon="certificate" label="Certificados" value={String(selected.certificados)} />
            </div>
            <h3 className="text-base font-semibold text-neutral-900">Cursos iniciados</h3>
            {selected.cursos.length === 0 ? (
              <p className="text-neutral-800">Todavía no inició ningún curso.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {selected.cursos.map((c) => (
                  <li key={c.documentId} className="flex flex-col gap-2 rounded-lg border border-neutral-500 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-neutral-900">{c.titulo}</span>
                      {c.certificado ? (
                        <Chip label={`Certificado · ${dateFormat.format(new Date(c.certificado))}`} variant="success" hasBorder />
                      ) : (
                        <span className="text-xs text-neutral-800">Sin certificado</span>
                      )}
                    </div>
                    <ProgressBar value={c.progreso} label={`Progreso en ${c.titulo}`} />
                    <p className="text-xs text-neutral-800">
                      {c.completadas} de {c.lecciones} lecciones · {formatDuration(c.segundos)} de estudio
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Drawer>
    </RoleGuard>
  );
}
