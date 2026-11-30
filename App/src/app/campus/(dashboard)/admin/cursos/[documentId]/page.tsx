"use client";

import { use } from "react";
import { CourseEditor, type CourseEditorTab } from "@/components/admin/course-editor/CourseEditor";

const TABS: CourseEditorTab[] = ["introduccion", "certificado", "lecciones", "general", "importar"];

export default function EditarCursoPage({
  params,
  searchParams,
}: {
  params: Promise<{ documentId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { documentId } = use(params);
  const { tab } = use(searchParams);
  const initialTab = TABS.find((t) => t === tab);
  return <CourseEditor key={documentId} documentId={documentId} initialTab={initialTab} />;
}
