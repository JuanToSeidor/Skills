"use client";
import { backendUrl } from "@/lib/backendUrl";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button, Drawer } from "caralstable";
import { useAuth } from "@/context/AuthContext";
import Journey, { buildLessonsTree } from "@/components/campus/Journey";
import CourseCoverFallback from "@/components/campus/CourseCoverFallback";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { lessonsLabel, type LessonSummary } from "@/lib/lessonCount";

// Define the shape of a course received from Strapi
interface Course {
  id: string | number;
  title: string;
  description: string;
  backgroundImage: string; // URL to thumbnail image; empty shows the default cover
  mapUrl?: string; // optional path map URL
  duration?: string; // optional total duration
}

interface CoursecampusProps {
  course: Course;
  progress?: number;
  isAvailable?: boolean;
  onStartCourse?: () => void;
  /** Lessons of the course and whether it has an exam; left out while unknown. */
  lessonSummary?: LessonSummary;
  /** Never published (course admins only): opens in preview instead of starting. */
  isDraft?: boolean;
}

function BookIcon({ className }: { className: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className={className} aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
    </svg>
  );
}

export default function Coursecampus({ course, progress = 0, isAvailable = false, onStartCourse, lessonSummary, isDraft = false }: CoursecampusProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [lessons, setLessons] = useState<any[]>([]);
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const { token } = useAuth();
  const router = useRouter();

  // Load course lessons and completed progress when the drawer is opened
  useEffect(() => {
    if (!isDrawerOpen || !token) return;

    const fetchDrawerData = async () => {
      try {
        setDrawerLoading(true);
        const baseUrl = backendUrl();

        // 1. Fetch user progress
        const progressRes = await fetch(`${baseUrl}/api/ranking/progress`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        let completed: string[] = [];
        if (progressRes.ok) {
          const progressJson = await progressRes.json();
          completed = progressJson.completedLessons || [];
          setCompletedLessons(completed);
        }

        // 2. Fetch course lessons
        // Every page: Strapi answers 25 lessons by default, and a long course has more.
        const lessonItems = await fetchAllPages<any>(`${baseUrl}/api/lecciones?filters[cursos][documentId][$eq]=${course.id}&populate[0]=leccione&populate[1]=cursos&populate[2]=Video&populate[3]=Juego&populate[4]=Juego.preguntas&populate[5]=Juego.preguntas.opciones&populate[6]=Juego.parejas`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        }).catch(() => null);
        if (lessonItems) {
          const rawLessons = lessonItems.map((item: any) => ({
            id: item.id,
            documentId: item.documentId,
            Titulo: item.Titulo ?? "",
            Descripcion: item.Descripcion ?? "",
            Contenido: item.Contenido ?? "",
            Video: item.Video,
            Juego: item.Juego,
            Order: item.Order,
            leccione: item.leccione ? {
              id: item.leccione.id,
              documentId: item.leccione.documentId,
              Titulo: item.leccione.Titulo
            } : undefined
          }));
          const sorted = buildLessonsTree(rawLessons);
          setLessons(sorted);
        }
      } catch (err) {
        console.error("Failed to load drawer journey data:", err);
      } finally {
        setDrawerLoading(false);
      }
    };

    fetchDrawerData();
  }, [isDrawerOpen, token, course.id]);

  const handlePlay = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (isDraft) {
      // Not published yet: it cannot be started, only explored in the admin preview.
      window.open(`/campus/curso/${course.id}?preview=1`, "_blank", "noopener");
      return;
    }
    if (isAvailable) {
      if (onStartCourse) onStartCourse();
      return;
    }
    router.push(`/campus/curso/${course.id}`);
  };

  const handleSelectLessonFromDrawer = (lesson: any) => {
    setIsDrawerOpen(false);
    router.push(`/campus/curso/${course.id}?lesson=${lesson.id}`);
  };

  return (
    <>
      <div
        className="flex flex-col gap-0 w-full cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg rounded-xl overflow-hidden border border-slate-100 hover:border-info-light bg-container group"
        onClick={handlePlay}
      >
        <div
          className="h-[200px] w-full flex flex-col justify-between p-3 relative overflow-hidden"
          style={
            course.backgroundImage
              ? {
                  backgroundImage: `url(${course.backgroundImage})`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }
              : undefined
          }
        >
          {!course.backgroundImage && <CourseCoverFallback />}
          {isDraft && (
            <span className="relative self-start rounded-md bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950 shadow-sm">Borrador</span>
          )}
          {!isAvailable && (
            <Button
              variant="ghost"
              iconName="dots"
              isIconButton
              className="relative text-slate-700 bg-white/80 border border-slate-200/50 hover:bg-white hover:text-slate-900 h-10 w-10 shadow-sm backdrop-blur-sm self-end rounded-lg transition-all duration-200"
              size="lg"
              onClick={(e) => {
                e.stopPropagation();
                setIsDrawerOpen(true);
              }}
            />
          )}
        </div>

        <div className="flex flex-col py-4 px-3.5 bg-[color:var(--container)] border-t border-slate-50">
          <h1 className="text-xl font-bold text-slate-800 group-hover:text-info-main transition-colors duration-200 line-clamp-1">{course.title}</h1>
          <p className="text-sm text-slate-500 mt-1 line-clamp-2 min-h-[40px]">{course.description}</p>
          {lessonSummary && (
            <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <BookIcon className="w-4 h-4 text-info-main" />
              <span>{lessonsLabel(lessonSummary)}</span>
            </div>
          )}
          
          {isAvailable ? (
            <div className="mt-4" onClick={(e) => e.stopPropagation()}>
              <Button 
                variant="info" 
                className="w-full font-bold text-sm py-2" 
                onClick={() => (isDraft ? handlePlay() : onStartCourse && onStartCourse())}
              >
                {isDraft ? "Ver en preview" : "Empezar"}
              </Button>
            </div>
          ) : (
            /* Card progress bar */
            <div className="mt-4 flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-450 font-medium">Progreso</span>
                <span className="text-info-main font-bold">{progress}%</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className="bg-info-main h-full rounded-full transition-all duration-500 ease-out" 
                  style={{ width: `${progress}%` }} 
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        size="lg"
        title={course.title}
      >
        <div className="flex flex-col gap-6 h-full overflow-y-auto pr-1">
          {/* Course Info Summary */}
          <div className="flex flex-col md:flex-row gap-4 bg-slate-50 border border-slate-150 p-4 rounded-2xl">
            {course.backgroundImage ? (
              <img src={course.backgroundImage} className="w-full md:w-36 h-24 object-cover rounded-xl shrink-0" alt="" />
            ) : (
              <div className="relative w-full md:w-36 h-24 rounded-xl overflow-hidden shrink-0">
                <CourseCoverFallback />
              </div>
            )}
            <div className="flex-1 flex flex-col justify-between min-w-0">
              <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">{course.description}</p>
              <div className="flex items-center justify-between gap-4 mt-2">
                <div className="flex gap-2 items-center">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-info-main">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                  <span className="text-xs font-bold text-slate-700">{course.duration ?? "3h 45m"}</span>
                  {lessonSummary && (
                    <>
                      <BookIcon className="ml-2 w-4 h-4 text-info-main" />
                      <span className="text-xs font-bold text-slate-700">{lessonsLabel(lessonSummary)}</span>
                    </>
                  )}
                </div>
                <div className="flex-1 max-w-[150px] flex flex-col gap-1">
                  <div className="flex justify-between items-center text-[10px] font-bold">
                    <span className="text-slate-450">PROGRESO</span>
                    <span className="text-info-main">{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-info-main h-full rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Journey Map inside Drawer */}
          {drawerLoading ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-3 border-info-main border-t-transparent"></div>
              <span className="text-sm text-slate-500 font-semibold">Cargando mapa de aprendizaje...</span>
            </div>
          ) : lessons.length === 0 ? (
            <div className="text-center py-10 text-slate-400 text-sm">
              No hay lecciones disponibles para este curso todavía.
            </div>
          ) : (
            <div className="flex-1">
              <Journey
                lessons={lessons}
                completedLessons={completedLessons}
                onSelectLesson={handleSelectLessonFromDrawer}
                mapUrl={course.mapUrl}
                courseTitle={course.title}
                courseDescription=""
              />
            </div>
          )}

          {/* Drawer Footer Buttons */}
          <div className="flex gap-3 border-t border-slate-100 pt-4 mt-2">
            <Button variant="info" className="flex-1 font-bold shadow-sm" iconName="play" onClick={handlePlay}>
              Continuar Curso
            </Button>
            <Button variant="ghost" className="font-bold border-slate-200" onClick={() => setIsDrawerOpen(false)}>
              Cancelar
            </Button>
          </div>
        </div>
      </Drawer>
    </>
  );
}