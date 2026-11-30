"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "caralstable";
import { RoleGuard } from "@/components/RoleGuard";
import { useAuth } from "@/context/AuthContext";
import { strapiApi, type AdminCourseDetail, type AdminLessonDetail, type LessonInput } from "@/lib/api";
import { GAME_TYPES_BY_LESSON, LESSON_TYPE_LABELS, type LessonType } from "@/lib/lessonGames";
import { ROLES } from "@/lib/roles";
import { useConfirm } from "@/components/admin/ConfirmDialog";
import { useUnsavedChangesGuard } from "@/components/admin/useUnsavedChangesGuard";
import { FIELD, Field, SelectShell } from "./CourseGeneralPanel";
import { EditorBreadcrumb, EditorShell } from "./EditorLayout";
import { FileDropzone, type MediaValue } from "./FileDropzone";
import { GamePreview } from "./games/GamePreview";
import { GamesEditor, toEditorGame, type EditorGame } from "./games/GamesEditor";
import { validateGames } from "./games/validateGames";
import { MarkdownEditor } from "./MarkdownEditor";

const LIST_PATH = "/campus/admin/cursos";
const LESSON_TYPES: LessonType[] = ["juego", "documentacion", "sandbox"];

interface LessonEditorProps {
  courseDocumentId: string;
  /** Edit this lesson; without it the editor creates a new submodule of `padre`. */
  lessonDocumentId?: string;
  padre?: string | null;
}

/** Submodule editor (Juego, Documentación or Sandbox) of the campus course admin. */
export function LessonEditor({ courseDocumentId, lessonDocumentId, padre }: LessonEditorProps) {
  const { token } = useAuth();
  const [course, setCourse] = useState<AdminCourseDetail | null>(null);
  const [lesson, setLesson] = useState<AdminLessonDetail | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    Promise.all([
      strapiApi.getAdminCourse(token, courseDocumentId),
      lessonDocumentId ? strapiApi.getAdminLesson(token, courseDocumentId, lessonDocumentId) : Promise.resolve(null),
    ])
      .then(([courseData, lessonData]) => {
        if (cancelled) return;
        setCourse(courseData);
        setLesson(lessonData);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [token, courseDocumentId, lessonDocumentId]);

  const isEditing = Boolean(lessonDocumentId);
  const coursePath = `${LIST_PATH}/${courseDocumentId}?tab=lecciones`;
  const ready = course && (!isEditing || lesson);

  return (
    <RoleGuard allow={[ROLES.courseAdmin]}>
      <div className="flex w-full flex-col gap-2.5">
        <EditorBreadcrumb
          crumbs={[
            { label: "Cursos", href: LIST_PATH },
            { label: course?.titulo || "Curso", href: coursePath },
            { label: isEditing ? lesson?.titulo || "Editar submódulo" : "Nuevo submódulo" },
          ]}
        />
        <div className="flex flex-col">
          <h1 className="text-lg font-semibold leading-7 text-neutral-900">{isEditing ? "Editar submódulo" : "Crear submódulo"}</h1>
          <p className="text-neutral-800">Crea y edita los cursos, módulos y lecciones sin entrar al panel de Strapi.</p>
        </div>

        {loadError ? (
          <Alert variant="danger" title={loadError} />
        ) : !ready ? (
          <p className="text-neutral-800">Cargando…</p>
        ) : (
          <LessonForm
            key={lesson?.documentId ?? "new"}
            courseDocumentId={courseDocumentId}
            lesson={lesson}
            padre={lesson ? lesson.padre : (padre ?? null)}
            coursePath={coursePath}
          />
        )}
      </div>
    </RoleGuard>
  );
}

interface LessonFormProps {
  courseDocumentId: string;
  lesson: AdminLessonDetail | null;
  padre: string | null;
  coursePath: string;
}

function LessonForm({ courseDocumentId, lesson, padre, coursePath }: LessonFormProps) {
  const router = useRouter();
  const { token } = useAuth();
  const ids = { titulo: useId(), tipo: useId() };

  const [titulo, setTitulo] = useState(lesson?.titulo ?? "");
  const [tipo, setTipo] = useState<LessonType>(lesson?.tipo ?? "juego");
  const [contenido, setContenido] = useState(lesson?.contenido ?? "");
  const [video, setVideo] = useState<MediaValue | null>(() => (lesson?.video ? { kind: "remote", ...lesson.video } : null));
  // Games of each type are kept apart, so switching the type back and forth loses nothing.
  const [games, setGames] = useState<EditorGame[]>(() => (lesson?.juegos ?? []).map(toEditorGame));

  const [showSidebar, setShowSidebar] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const allowedTypes = GAME_TYPES_BY_LESSON[tipo];
  const visibleGames = games.filter((g) => allowedTypes.includes(g.game.tipo));
  const hiddenGames = games.length - visibleGames.length;

  const [confirm, confirmDialog] = useConfirm();
  // Unsaved changes: the form compared with how it was loaded.
  const snapshot = JSON.stringify({
    titulo,
    tipo,
    contenido,
    video: video ? (video.kind === "file" ? `file:${video.file.name}:${video.file.size}:${video.file.lastModified}` : video.url) : null,
    games: games.map((g) => ({ game: g.game, audio: g.newAudio ? `${g.newAudio.name}:${g.newAudio.size}` : null })),
  });
  const [initialSnapshot] = useState(snapshot);
  useUnsavedChangesGuard(!isSaving && snapshot !== initialSnapshot, confirm);

  const handleDelete = async () => {
    if (!token || !lesson) return;
    const ok = await confirm({
      title: `¿Eliminar el submódulo "${lesson.titulo || "Sin título"}"?`,
      description: "Se eliminan también todos sus juegos y los alumnos dejarán de verlo en el campus. Esta acción no se puede deshacer.",
      confirmText: "Eliminar submódulo",
      tone: "danger",
    });
    if (!ok) return;
    setIsSaving(true);
    try {
      await strapiApi.deleteAdminLesson(token, courseDocumentId, lesson.documentId);
      router.push(coursePath);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "No se pudo eliminar el submódulo"]);
      setIsSaving(false);
    }
  };

  const handleSave = async () => {
    if (!token) return;
    const problems: string[] = [];
    if (!titulo.trim()) problems.push("El submódulo necesita un título.");
    if (tipo !== "documentacion") problems.push(...validateGames(visibleGames.map((g) => g.game)));
    if (problems.length) {
      setErrors(problems);
      if (!titulo.trim()) setShowSidebar(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (
      hiddenGames > 0 &&
      !(await confirm({
        title: `Se eliminarán ${hiddenGames} juego(s)`,
        description: `Este submódulo tiene juegos que no corresponden al tipo ${LESSON_TYPE_LABELS[tipo]}. Si guardas con este tipo, se eliminan.`,
        confirmText: "Guardar y eliminarlos",
        tone: "danger",
      }))
    ) {
      return;
    }

    const input: LessonInput = { titulo: titulo.trim(), tipo };
    const files: { video?: File | null; audios?: Map<number, File> } = {};
    if (tipo === "documentacion") {
      input.contenido = contenido;
      if (video?.kind === "file") files.video = video.file;
      else if (!video && lesson?.video) input.quitarVideo = true;
      // A lesson turned into documentation keeps no games.
      if (lesson && lesson.juegos.length > 0) input.juegos = [];
    } else {
      input.juegos = visibleGames.map((g) => g.game);
      const audios = new Map<number, File>();
      visibleGames.forEach((g, index) => {
        if (g.newAudio) audios.set(index, g.newAudio);
      });
      files.audios = audios;
    }

    setIsSaving(true);
    setErrors([]);
    try {
      if (lesson) {
        await strapiApi.updateAdminLesson(token, courseDocumentId, lesson.documentId, input, files);
      } else {
        await strapiApi.createAdminLesson(token, courseDocumentId, { ...input, padre }, files);
      }
      router.push(coursePath);
    } catch (err) {
      setErrors([err instanceof Error ? err.message : "No se pudo guardar el submódulo"]);
      setIsSaving(false);
    }
  };

  const readOnly = isPreview || isSaving;

  return (
    <>
      {confirmDialog}
      {errors.length > 0 && (
        <Alert
          variant="danger"
          title={errors.length === 1 ? errors[0] : "Revisa estos puntos antes de guardar"}
          description={errors.length > 1 ? errors.join("\n") : undefined}
          className="whitespace-pre-line"
        />
      )}

      <EditorShell
        sidebarLabel="Configuración del submódulo"
        showSidebar={showSidebar}
        onToggleSidebar={() => setShowSidebar((v) => !v)}
        sidebar={
          <div className="flex flex-col gap-2.5">
            <Field label="Titulo" htmlFor={ids.titulo}>
              <input
                id={ids.titulo}
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                disabled={isSaving}
                placeholder="Nombre del submódulo"
                maxLength={255}
                className={`${FIELD} px-3 py-2`}
              />
            </Field>
            <Field label="Tipo" htmlFor={ids.tipo}>
              <SelectShell>
                <select
                  id={ids.tipo}
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as LessonType)}
                  disabled={isSaving}
                  aria-describedby={`${ids.tipo}-help`}
                  className={`${FIELD} appearance-none py-2 pl-3 pr-10`}
                >
                  {LESSON_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {LESSON_TYPE_LABELS[t]}
                    </option>
                  ))}
                </select>
              </SelectShell>
              <p id={`${ids.tipo}-help`} className="text-sm text-neutral-800">
                {TYPE_HELP[tipo]}
              </p>
            </Field>
            {lesson && (
              <Button
                variant="ghost"
                size="sm"
                iconName="trash"
                onClick={handleDelete}
                disabled={isSaving}
                className="mt-4 self-start border border-neutral-800"
              >
                Eliminar submódulo
              </Button>
            )}
          </div>
        }
        isPreview={isPreview}
        onTogglePreview={() => setIsPreview((v) => !v)}
        onSave={handleSave}
        isSaving={isSaving}
      >
        {hiddenGames > 0 && !isPreview && (
          <Alert
            variant="warning"
            title={`Hay ${hiddenGames} juego(s) que no corresponden al tipo ${LESSON_TYPE_LABELS[tipo]}.`}
            description="Vuelve al tipo anterior para verlos. Si guardas con este tipo, se eliminan."
          />
        )}

        {tipo === "documentacion" ? (
          <>
            {(!isPreview || video) && (
              <FileDropzone
                label="Cargar o arrastrar video"
                accept="video/*"
                value={video}
                onChange={setVideo}
                size="lg"
                disabled={readOnly}
              />
            )}
            <div className="flex w-full flex-1 flex-col items-center p-2.5">
              <div className="flex w-full max-w-[750px] flex-col gap-2.5 py-2.5">
                <h2 className="text-lg font-semibold leading-7 text-neutral-900">{titulo.trim() || "Nombre del submódulo"}</h2>
                <MarkdownEditor
                  initialMarkdown={contenido}
                  onChange={setContenido}
                  readOnly={readOnly}
                  placeholder="Escribe la documentación. Usa / para insertar títulos, listas o imágenes."
                />
              </div>
            </div>
          </>
        ) : isPreview ? (
          <GamePreview titulo={titulo} games={visibleGames} />
        ) : (
          <GamesEditor
            // Remounts per type so the "+" picker starts open for an empty list.
            key={tipo}
            games={visibleGames}
            onChange={(next) => setGames([...next, ...games.filter((g) => !allowedTypes.includes(g.game.tipo))])}
            allowedTypes={allowedTypes}
            confirm={confirm}
            readOnly={isSaving}
          />
        )}
      </EditorShell>
    </>
  );
}

const TYPE_HELP: Record<LessonType, string> = {
  juego: "Juegos de práctica: multiple choice, matching, time attack y producto en frases.",
  documentacion: "Material de lectura con video y texto, como la introducción del curso.",
  sandbox: "Simulaciones de Crestone donde el alumno practica en el entorno real.",
};
