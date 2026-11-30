"use client";

import { use } from "react";
import { LessonEditor } from "@/components/admin/course-editor/LessonEditor";

export default function EditarSubmoduloPage({ params }: { params: Promise<{ documentId: string; lessonId: string }> }) {
  const { documentId, lessonId } = use(params);
  return <LessonEditor key={lessonId} courseDocumentId={documentId} lessonDocumentId={lessonId} />;
}
