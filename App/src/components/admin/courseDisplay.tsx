import { backendUrl } from "@/lib/backendUrl";
import { Chip } from "caralstable";
import type { AdminCourse } from "@/lib/api";


/** Strapi returns relative upload URLs when files are stored locally. */
export function mediaUrl(url: string) {
  return url.startsWith("http") ? url : `${backendUrl()}${url}`;
}

const STATUS_CHIP: Record<AdminCourse["status"], { label: string; variant: "success" | "indido" | "info" }> = {
  published: { label: "Publicado", variant: "success" },
  modified: { label: "Modificado", variant: "indido" },
  draft: { label: "Borrador", variant: "info" },
};

export function CourseStatusChip({ status }: { status: AdminCourse["status"] }) {
  const chip = STATUS_CHIP[status];
  return <Chip label={chip.label} variant={chip.variant} hasBorder />;
}

/** "12 lecciones" with the modules under it ("en 3 módulos"), for the course admin list and cards. */
export function LessonCount({ course }: { course: Pick<AdminCourse, "lecciones" | "modulos"> }) {
  const { lecciones = 0, modulos = 0 } = course;
  if (lecciones === 0 && modulos === 0) return <span className="text-sm text-neutral-500">Sin lecciones</span>;
  return (
    <span className="flex flex-col text-sm leading-tight">
      <span className="font-medium text-neutral-900">
        {lecciones} {lecciones === 1 ? "lección" : "lecciones"}
      </span>
      <span className="text-xs text-neutral-800">
        en {modulos} {modulos === 1 ? "módulo" : "módulos"}
      </span>
    </span>
  );
}
