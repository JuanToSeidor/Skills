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
