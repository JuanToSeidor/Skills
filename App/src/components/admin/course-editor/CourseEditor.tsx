"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button, Tabs } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import CertificateViewer from "@/components/CertificateViewer";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type AdminCourseDetail, type AdminLesson, type Certificate, type LessonInput, type Marca, type StoredMedia } from "@/lib/api";
import { DEFAULT_CERTIFICATE_CONFIG, resolveCertificateConfig, type CertificateConfig } from "@/lib/certificateConfig";
import { resolveCourseRules, type CourseRules } from "@/lib/courseRules";
import { ROLES } from "@/lib/roles";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { useUnsavedChangesGuard } from "@/components/admin/useUnsavedChangesGuard";
import { CertificateEditor } from "./CertificateEditor";
import { CourseGeneralPanel, type CourseGeneralValues } from "./CourseGeneralPanel";
import { CourseImportPanel } from "./CourseImportPanel";
import { CourseRulesPanel } from "./CourseRulesPanel";
import { EditorBreadcrumb, EditorShell } from "./EditorLayout";
import { FileDropzone, mediaValueUrl, type MediaValue } from "./FileDropzone";
import { LessonManager, type LessonEdit } from "./LessonManager";
import { buildLessonTree } from "./lessonTree";
import { MarkdownEditor } from "./MarkdownEditor";

const TABS = [{ label: "Introduccion" }, { label: "Certificado" }, { label: "Lecciones" }, { label: "General" }, { label: "Importar" }];
const Tab = { Intro: 0, Certificate: 1, Lessons: 2, General: 3, Import: 4 } as const;
const LIST_PATH = "/campus/admin/cursos";

export type CourseEditorTab = "introduccion" | "certificado" | "lecciones" | "general" | "importar";
const TAB_BY_NAME: Record<CourseEditorTab, number> = {
  introduccion: Tab.Intro,
  certificado: Tab.Certificate,
  lecciones: Tab.Lessons,
  general: Tab.General,
  importar: Tab.Import,
};

interface CourseEditorProps {
  /** Edit this course; without it the editor creates a new one. */
  documentId?: string;
  initialTab?: CourseEditorTab;
}

/** Course creator and editor of the campus course admin. */
export function CourseEditor({ documentId, initialTab }: CourseEditorProps) {
  const router = useRouter();
  const { token } = useAuth();
  const [course, setCourse] = useState<AdminCourseDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Bumped to load the course again from the server (after an import), opening `tab`.
  const [reload, setReload] = useState<{ count: number; tab?: CourseEditorTab }>({ count: 0 });

  useEffect(() => {
    if (!documentId || !token) return;
    let cancelled = false;
    strapiApi
      .getAdminCourse(token, documentId)
      .then((data) => {
        if (!cancelled) setCourse(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [documentId, token, reload.count]);

  const isEditing = Boolean(documentId);

  /** After an import: show the new course, or this one reloaded, on its Lecciones tab. */
  const handleImported = (importedId: string) => {
    if (importedId === documentId) {
      setCourse(null);
      setReload((prev) => ({ count: prev.count + 1, tab: "lecciones" }));
    } else {
      router.replace(`${LIST_PATH}/${encodeURIComponent(importedId)}?tab=lecciones`);
    }
  };

  return (
    <RoleGuard allow={[ROLES.courseAdmin]}>
      <div className="flex w-full flex-col gap-2.5">
        <EditorBreadcrumb
          crumbs={[{ label: "Cursos", href: LIST_PATH }, { label: isEditing ? course?.titulo || "Editar curso" : "Nuevo curso" }]}
        />

        <div className="flex flex-col">
          <h1 className="text-lg font-semibold leading-7 text-neutral-900">{isEditing ? "Editar curso" : "Crear curso"}</h1>
          <p className="text-neutral-800">Crea y edita los cursos, módulos y lecciones sin entrar al panel de Strapi.</p>
        </div>

        {!isEditing ? (
          <CourseForm onImported={handleImported} />
        ) : loadError ? (
          <Alert variant="danger" title={loadError} />
        ) : !course ? (
          <p className="text-neutral-800">Cargando curso…</p>
        ) : (
          // Mounted once the course is loaded, so every field starts with its saved value.
          <CourseForm
            key={`${course.documentId}:${reload.count}`}
            course={course}
            initialTab={reload.tab ?? initialTab}
            onImported={handleImported}
          />
        )}
      </div>
    </RoleGuard>
  );
}

interface CourseFormProps {
  course?: AdminCourseDetail;
  initialTab?: CourseEditorTab;
  onImported: (courseDocumentId: string) => void;
}

function CourseForm({ course, initialTab, onImported }: CourseFormProps) {
  const router = useRouter();
  const { token } = useAuth();

  const [general, setGeneral] = useState<CourseGeneralValues>(() => ({
    titulo: course?.titulo ?? "",
    descripcionCorta: course?.descripcionCorta ?? "",
    // "modified" is published too: saving as Publicado publishes the latest edits.
    estado: course && course.status !== "draft" ? "published" : "draft",
    marca: course?.marca ?? null,
    miniatura: toMediaValue(course?.miniatura),
  }));
  const [video, setVideo] = useState<MediaValue | null>(() => toMediaValue(course?.video));
  const [certificado, setCertificado] = useState<MediaValue | null>(() => toMediaValue(course?.certificado));
  const [contenido, setContenido] = useState(course?.contenido ?? "");
  // New courses start with every certificate element on, as in the design.
  // Saved courses keep their config (or the defaults the certificate already used).
  const [certificadoConfig, setCertificadoConfig] = useState<CertificateConfig>(() =>
    course ? resolveCertificateConfig(course.certificadoConfig) : { ...DEFAULT_CERTIFICATE_CONFIG, mostrarLogoSeidor: true }
  );

  // New courses get the defaults, which keep how courses behaved before rules existed.
  const [reglas, setReglas] = useState<CourseRules>(() => resolveCourseRules(course?.reglas));

  const [marcas, setMarcas] = useState<Marca[]>([]);
  const [activeTab, setActiveTab] = useState<number>(initialTab ? TAB_BY_NAME[initialTab] : Tab.Intro);
  const [showGeneral, setShowGeneral] = useState(true);
  // Certificate tab: the sample certificate (with the unsaved data) instead of its editor.
  const [showCertificateSample, setShowCertificateSample] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Lessons of a saved course. null while loading; a new course has none yet.
  const [lessons, setLessons] = useState<AdminLesson[] | null>(course ? null : []);
  const [lessonsError, setLessonsError] = useState<string | null>(null);
  // Module order changed in the Lecciones tab; null until the user moves something.
  const [moduleOrder, setModuleOrder] = useState<string[] | null>(null);
  // Submodule order changed in the Lecciones tab, by module documentId.
  const [childOrders, setChildOrders] = useState<Record<string, string[]>>({});
  // Video/text changes made in the Lecciones tab, by lesson documentId; saved with Guardar.
  const [lessonEdits, setLessonEdits] = useState<Record<string, LessonEdit>>({});
  const lessonTree = useMemo(() => buildLessonTree(lessons ?? []), [lessons]);
  const savedModuleOrder = useMemo(() => lessonTree.modules.map((m) => m.documentId), [lessonTree]);
  const savedChildOrder = (moduleId: string) => (lessonTree.children.get(moduleId) ?? []).map((l) => l.documentId);
  const changedChildOrders = Object.entries(childOrders).filter(([moduleId, ids]) => ids.join() !== savedChildOrder(moduleId).join());

  const [confirm, confirmDialog] = useConfirm();

  // Unsaved changes: the form compared with how it was loaded, plus anything changed in the Lecciones tab.
  const formSnapshot = JSON.stringify({ general: { ...general, miniatura: mediaKey(general.miniatura) }, video: mediaKey(video), certificado: mediaKey(certificado), contenido, certificadoConfig, reglas });
  const [initialSnapshot] = useState(formSnapshot);
  const isDirty =
    !isSaving &&
    (formSnapshot !== initialSnapshot ||
      (moduleOrder !== null && moduleOrder.join() !== savedModuleOrder.join()) ||
      changedChildOrders.length > 0 ||
      (lessons ?? []).some((lesson) => lessonEditChanged(lesson, lessonEdits[lesson.documentId])));
  useUnsavedChangesGuard(isDirty, confirm);

  useEffect(() => {
    if (!token) return;
    strapiApi
      .getMarcas(token)
      .then(setMarcas)
      .catch(() => setMarcas([]));
  }, [token]);

  const courseDocumentId = course?.documentId;
  useEffect(() => {
    if (!token || !courseDocumentId) return;
    let cancelled = false;
    strapiApi
      .getAdminLessons(token, courseDocumentId)
      .then((data) => {
        if (!cancelled) setLessons(data);
      })
      .catch((err: Error) => {
        if (!cancelled) setLessonsError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token, courseDocumentId]);

  const handleSave = async () => {
    if (!token) return;
    if (!general.titulo.trim()) {
      setError("El curso necesita un título.");
      setShowGeneral(true);
      return;
    }
    const wasVisible = course && course.status !== "draft";
    if (
      wasVisible &&
      general.estado === "draft" &&
      !(await confirm({
        title: "¿Pasar el curso a Borrador?",
        description: "El curso dejará de verse en el campus para los alumnos hasta que vuelvas a publicarlo.",
        confirmText: "Pasar a Borrador",
        tone: "warning",
      }))
    ) {
      return;
    }

    const input = {
      titulo: general.titulo.trim(),
      descripcionCorta: general.descripcionCorta,
      contenido,
      marca: general.marca,
      estado: general.estado,
      certificadoConfig,
      reglas,
    };
    const files = {
      miniatura: newFile(general.miniatura),
      video: newFile(video),
      certificado: newFile(certificado),
    };

    setIsSaving(true);
    setError(null);
    try {
      if (course) {
        await strapiApi.updateAdminCourse(token, course.documentId, {
          ...input,
          quitar: {
            miniatura: Boolean(course.miniatura) && general.miniatura === null,
            video: Boolean(course.video) && video === null,
            certificado: Boolean(course.certificado) && certificado === null,
          },
        }, files);
        if (moduleOrder && moduleOrder.join() !== savedModuleOrder.join()) {
          await strapiApi.reorderAdminLessons(token, course.documentId, moduleOrder);
        }
        for (const [, ids] of changedChildOrders) {
          if (ids.length > 0) await strapiApi.reorderAdminLessons(token, course.documentId, ids);
        }
        for (const lesson of lessons ?? []) {
          const edit = lessonEdits[lesson.documentId];
          if (!edit) continue;
          const input: LessonInput = {};
          if (edit.contenido !== undefined && edit.contenido !== lesson.contenido) input.contenido = edit.contenido;
          const video = "video" in edit ? newFile(edit.video ?? null) : null;
          if ("video" in edit && edit.video === null && lesson.video) input.quitarVideo = true;
          if (Object.keys(input).length === 0 && !video) continue;
          await strapiApi.updateAdminLesson(token, course.documentId, lesson.documentId, input, { video });
        }
      } else {
        await strapiApi.createAdminCourse(token, input, files);
      }
      router.push(LIST_PATH);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar el curso");
      setIsSaving(false);
    }
  };

  /** Deletes a module and its submodules right away (it is not part of Guardar). */
  const handleDeleteModule = async (module: AdminLesson, submodules: number) => {
    if (!token || !course) return;
    const ok = await confirm({
      title: `¿Eliminar el módulo "${module.titulo || "Sin título"}"?`,
      description:
        (submodules > 0 ? `También se eliminarán sus ${submodules} submódulo(s) con todos sus juegos. ` : "") +
        "Los alumnos dejarán de verlo en el campus. Esta acción no se puede deshacer.",
      confirmText: "Eliminar módulo",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const deleted = new Set(await strapiApi.deleteAdminLesson(token, course.documentId, module.documentId));
      setLessons((prev) => (prev ?? []).filter((l) => !deleted.has(l.documentId)));
      setModuleOrder((prev) => (prev ? prev.filter((id) => !deleted.has(id)) : prev));
      setChildOrders((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !deleted.has(id))));
      setLessonEdits((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !deleted.has(id))));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el módulo");
    }
  };

  /** Deletes the whole course right away (it is not part of Guardar). */
  const handleDeleteCourse = async () => {
    if (!token || !course) return;
    const ok = await confirm({
      title: `¿Eliminar "${course.titulo || "Sin título"}"?`,
      description:
        "Se eliminarán el curso y todas sus lecciones y juegos, incluidos los cambios sin guardar. Los alumnos dejarán de verlo. Esta acción no se puede deshacer.",
      confirmText: "Eliminar curso",
      tone: "danger",
    });
    if (!ok) return;
    // isSaving also turns off the unsaved-changes guard, so leaving the editor doesn't ask again.
    setIsSaving(true);
    setError(null);
    try {
      await strapiApi.deleteAdminCourse(token, course.documentId);
      router.push(LIST_PATH);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo eliminar el curso");
      setIsSaving(false);
    }
  };

  const selectedMarca = marcas.find((m) => m.documentId === general.marca);

  return (
    <>
      {confirmDialog}
      {error && <Alert variant="danger" title={error} />}

      <EditorShell
        sidebarLabel="Configuración general"
        showSidebar={showGeneral}
        onToggleSidebar={() => setShowGeneral((v) => !v)}
        sidebar={
          <CourseGeneralPanel
            values={general}
            onChange={(patch) => setGeneral((prev) => ({ ...prev, ...patch }))}
            marcas={marcas}
            disabled={isSaving}
            onDelete={course ? handleDeleteCourse : undefined}
          />
        }
        toolbar={<Tabs tabs={TABS} activeIndex={activeTab} onChange={setActiveTab} />}
        previewHref={course ? `/campus/curso/${encodeURIComponent(course.documentId)}?preview=1` : null}
        previewUnavailable="Guarda el curso para poder verlo"
        onSave={handleSave}
        isSaving={isSaving}
      >
          {activeTab === Tab.Intro && (
            <>
              <FileDropzone
                  label="Cargar o arrastrar Video Introduccion"
                  accept="video/*"
                  value={video}
                  onChange={setVideo}
                  size="lg"
                  disabled={isSaving}
                />
              <div className="flex w-full flex-1 flex-col items-center p-2.5">
                <div className="flex w-full max-w-[750px] flex-col gap-2.5 py-2.5">
                  <h2 className="text-[30px] font-semibold leading-[35px] tracking-[-0.225px] text-neutral-900">
                    {general.titulo.trim() || "Nombre del curso"}
                  </h2>
                  <MarkdownEditor onChange={setContenido} initialMarkdown={contenido} readOnly={isSaving} />
                </div>
              </div>
            </>
          )}

          {activeTab === Tab.Certificate && (
            <div className="flex justify-end">
              <Button variant="ghost" className="border border-neutral-800" aria-pressed={showCertificateSample} onClick={() => setShowCertificateSample((v) => !v)}>
                {showCertificateSample ? "Editar certificado" : "Ver muestra"}
              </Button>
            </div>
          )}
          {activeTab === Tab.Certificate &&
            (showCertificateSample ? (
              <CertificateViewer
                certificate={previewCertificate(general.titulo, certificadoConfig, selectedMarca)}
                studentName="Nombre Persona"
                verificationUrl={`${window.location.origin}/certificado/MUESTRA`}
                imageUrlOverride={certificado ? mediaValueUrl(certificado) : null}
              />
            ) : (
              <CertificateEditor
                config={certificadoConfig}
                onChange={(patch) => setCertificadoConfig((prev) => ({ ...prev, ...patch }))}
                courseTitle={general.titulo}
                marca={selectedMarca}
                image={certificado}
                onImageChange={setCertificado}
                disabled={isSaving}
              />
            ))}

          {activeTab === Tab.General && (
            <CourseRulesPanel
              rules={reglas}
              onChange={(patch) => setReglas((prev) => ({ ...prev, ...patch }))}
              disabled={isSaving}
            />
          )}

          {activeTab === Tab.Import && (
            <CourseImportPanel
              course={course ? { documentId: course.documentId, titulo: general.titulo.trim() || course.titulo } : null}
              currentModules={lessonTree.modules.length}
              isDirty={isDirty}
              confirm={confirm}
              onImported={onImported}
            />
          )}

          {activeTab === Tab.Lessons &&
            (!course ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-neutral-500 p-10 text-center">
                <p className="font-semibold text-neutral-900">Lecciones</p>
                <p className="text-neutral-800">Guarda el curso primero; después podrás organizar sus módulos y lecciones aquí.</p>
              </div>
            ) : lessonsError ? (
              <Alert variant="danger" title={lessonsError} />
            ) : !lessons ? (
              <p className="text-neutral-800">Cargando lecciones…</p>
            ) : (
              <LessonManager
                tree={lessonTree}
                order={moduleOrder ?? savedModuleOrder}
                onOrderChange={setModuleOrder}
                childOrder={(id) => childOrders[id] ?? savedChildOrder(id)}
                onChildOrderChange={(id, ids) => setChildOrders((prev) => ({ ...prev, [id]: ids }))}
                onDeleteModule={handleDeleteModule}
                onOpenIntro={() => setActiveTab(Tab.Intro)}
                edits={lessonEdits}
                onEdit={(id, patch) => setLessonEdits((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }))}
                disabled={isSaving}
                lessonHref={(id) => `${LIST_PATH}/${course.documentId}/lecciones/${id}`}
                newSubmoduleHref={(id) => `${LIST_PATH}/${course.documentId}/lecciones/nueva?padre=${encodeURIComponent(id)}`}
              />
            ))}
      </EditorShell>
    </>
  );
}

/** Whether a module's pending edit differs from what is saved. */
function lessonEditChanged(lesson: AdminLesson, edit: LessonEdit | undefined) {
  if (!edit) return false;
  if (edit.contenido !== undefined && edit.contenido !== lesson.contenido) return true;
  return "video" in edit && mediaKey(edit.video ?? null) !== mediaKey(toMediaValue(lesson.video));
}

/** Comparable identity of a media field, for the unsaved-changes check. */
function mediaKey(value: MediaValue | null) {
  if (!value) return null;
  return value.kind === "file" ? `file:${value.file.name}:${value.file.size}:${value.file.lastModified}` : `remote:${value.url}`;
}

function toMediaValue(media: StoredMedia | null | undefined): MediaValue | null {
  return media ? { kind: "remote", ...media } : null;
}

/** Only files picked in this session are uploaded; saved ones are left as they are. */
function newFile(value: MediaValue | null): File | null {
  return value?.kind === "file" ? value.file : null;
}

/** Sample certificate for the Preview button: the real viewer with the unsaved course data. */
function previewCertificate(titulo: string, config: CertificateConfig, marca: Marca | undefined): Certificate {
  return {
    id: 0,
    documentId: "preview",
    codigo: "MUESTRA-0000",
    fecha: new Date().toISOString(),
    marca: marca?.Icon ?? undefined,
    curso: {
      id: 0,
      Titulo: titulo.trim() || "[Nombre del Curso o Programa]",
      CertificadoConfig: config,
      marca: marca ? { Nombre: marca.Nombre, LogoLight: marca.LogoLight, LogoDark: marca.LogoDark } : null,
    },
  };
}
