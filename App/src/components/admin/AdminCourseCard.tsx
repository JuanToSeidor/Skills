"use client";

import Link from "next/link";
import type { AdminCourse } from "@/lib/api";
import { CourseStatusChip, LessonCount, mediaUrl } from "./courseDisplay";

/** Course card for the campus course admin. Same look as the student card, without progress. Opens the editor. */
export function AdminCourseCard({ course, href }: { course: AdminCourse; href: string }) {
  return (
    <Link
      href={href}
      aria-label={`Editar ${course.titulo || "curso sin título"}`}
      className="group flex flex-col w-full rounded-xl overflow-hidden border border-slate-100 bg-container transition-all duration-200 hover:-translate-y-1 hover:shadow-lg hover:border-info-main/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-info-main motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative h-[180px] w-full bg-slate-100">
        {course.miniatura ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={mediaUrl(course.miniatura.url)}
            alt={course.miniatura.alt || course.titulo}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-neutral-500">Sin miniatura</div>
        )}
        <div className="absolute top-3 left-3">
          <CourseStatusChip status={course.status} />
        </div>
      </div>

      <div className="flex flex-col gap-1 py-4 px-3.5 border-t border-slate-50">
        <p className="text-xs text-neutral-500">ID {course.id}</p>
        <h3 className="text-lg font-bold text-neutral-900 line-clamp-1 group-hover:text-info-main transition-colors" title={course.titulo}>
          {course.titulo || "Sin título"}
        </h3>
        <p className="text-sm text-neutral-800 line-clamp-2 min-h-[40px]">{course.descripcionCorta || "Sin descripción"}</p>
        <LessonCount course={course} />
      </div>
    </Link>
  );
}
