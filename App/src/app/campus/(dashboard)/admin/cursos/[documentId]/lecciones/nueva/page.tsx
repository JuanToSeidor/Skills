"use client";

import { use } from "react";
import { LessonEditor } from "@/components/admin/course-editor/LessonEditor";

/** New submodule; `?padre=<module documentId>` says which module it belongs to. */
export default function NuevoSubmoduloPage({
  params,
  searchParams,
}: {
  params: Promise<{ documentId: string }>;
  searchParams: Promise<{ padre?: string }>;
}) {
  const { documentId } = use(params);
  const { padre } = use(searchParams);
  return <LessonEditor key={padre ?? "nuevo"} courseDocumentId={documentId} padre={padre ?? null} />;
}
