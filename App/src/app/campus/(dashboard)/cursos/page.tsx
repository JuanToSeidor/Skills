"use client";

import { backendUrl } from "@/lib/backendUrl";
import React, { useEffect, useState, useMemo } from "react";
import { Button, Chip } from "caralstable";
import Coursecampus from "@/components/campus/course";
import { useAuth } from "@/context/AuthContext";
import { strapiApi } from "@/lib/api";
import { fetchAllPages } from "@/lib/fetchAllPages";
import { summarizeLessons, type LessonSummary } from "@/lib/lessonCount";
import { hasRole, ROLES } from "@/lib/roles";
import { mergeProgress, readCompletedLessons, readStudyTime, writeCompletedLessons, writeStudyTime } from "@/lib/progress";

interface Course {
  id: string;
  title: string;
  description: string;
  backgroundImage: string;
  duration?: string;
  /** Course admins only (they list drafts): "draft" = never published, opened in preview. */
  estado?: "draft" | "published" | "modified";
}

export default function CursosPage() {
  const { user, token, reloadUser } = useAuth();
  const baseBackendUrl = backendUrl();
  // Course admins see every course, of every workspace, drafts included (opened in preview).
  const isCourseAdmin = hasRole(user, [ROLES.courseAdmin]);

  interface CourseWithNumeric extends Course {
    numericId: number;
  }

  const [courses, setCourses] = useState<CourseWithNumeric[]>([]);
  const [progressData, setProgressData] = useState<{ completedLessons: string[]; studyTime: Record<string, number> } | null>(null);
  const [lessonsMap, setLessonsMap] = useState<Record<string, string[]>>({});
  const [lessonSummaries, setLessonSummaries] = useState<Record<string, LessonSummary>>({});
  const [isLoading, setIsLoading] = useState(true);

  // Sync progress and fetch lessons map from Strapi on mount/auth load
  useEffect(() => {
    if (!token || !user?.id) return;

    const fetchData = async () => {
      try {
        setIsLoading(true);
        const baseUrl = backendUrl();
        const uId = user.id;

        // 1. Fetch and Sync progression
        const progress = await strapiApi.getProgress(token);
        const completedLessonsDb = progress.completedLessons || [];
        const studyTimeDb = progress.studyTime || {};
        const { completedLessons: mergedCompleted, studyTime: mergedStudyTime } = mergeProgress(
          { completedLessons: completedLessonsDb, studyTime: studyTimeDb },
          { completedLessons: readCompletedLessons(uId), studyTime: readStudyTime(uId) }
        );

        // Sync back if there are differences
        const hasCompletedDiff = mergedCompleted.length !== completedLessonsDb.length;
        const hasStudyTimeDiff = JSON.stringify(mergedStudyTime) !== JSON.stringify(studyTimeDb);
        let finalProgress = { completedLessons: mergedCompleted, studyTime: mergedStudyTime };
        if (hasCompletedDiff || hasStudyTimeDiff) {
          const updated = await strapiApi.updateProgress(token, mergedCompleted, mergedStudyTime);
          finalProgress = { completedLessons: updated.completedLessons, studyTime: updated.studyTime };
        }
        writeCompletedLessons(uId, finalProgress.completedLessons);
        writeStudyTime(uId, finalProgress.studyTime);
        setProgressData(finalProgress);

        // 2. Fetch all lessons map for progress calculations
        // Every page: Strapi caps a page at 100 lessons, fewer than all courses together.
        const draftParam = isCourseAdmin ? "&status=draft" : "";
        const lessonItems = await fetchAllPages<any>(`${baseUrl}/api/lecciones?populate[0]=cursos&populate[1]=leccione&fields[0]=documentId&fields[1]=Titulo${draftParam}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        }).catch(() => null);
        if (lessonItems) {
          const map: Record<string, string[]> = {};
          const byCourse: Record<string, any[]> = {};

          lessonItems.forEach((lesson: any) => {
            const courseDocId = lesson.cursos?.documentId;
            if (courseDocId) {
              if (!map[courseDocId]) {
                map[courseDocId] = [];
              }
              map[courseDocId].push(lesson.documentId);
              (byCourse[courseDocId] ??= []).push(lesson);
            }
          });
          setLessonsMap(map);
          setLessonSummaries(
            Object.fromEntries(Object.entries(byCourse).map(([id, lessons]) => [id, summarizeLessons(lessons)]))
          );
        }

        // 3. Fetch courses. The backend scopes them to the user's workspace
        //    (or to the user's own courses when they have no workspace); course admins get all.
        const courseItems = await fetchAllPages<any>(`${baseUrl}/api/cursos?populate=*${draftParam}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        }).catch(() => null);
        if (courseItems) {
          const mapped = courseItems.map((item: any) => {
            const miniatura = item.Miniatura;
            const imgUrl = Array.isArray(miniatura)
              ? miniatura[0]?.url ?? ""
              : miniatura?.url ?? "";
            const fullImgUrl = imgUrl ? (imgUrl.startsWith("http") ? imgUrl : `${baseUrl}${imgUrl}`) : "";

            const mapa = item.Mapa;
            const mapaUrl = Array.isArray(mapa)
              ? mapa[0]?.url ?? ""
              : mapa?.url ?? "";
            const fullMapaUrl = mapaUrl ? (mapaUrl.startsWith("http") ? mapaUrl : `${baseUrl}${mapaUrl}`) : "";

            return {
              id: item.documentId,
              title: item.Titulo ?? "",
              description: item.DescripcionCorta ?? "",
              backgroundImage: fullImgUrl,
              mapUrl: fullMapaUrl,
              duration: item.duration,
              numericId: item.id,
              estado: item.estadoPublicacion,
            };
          });
          setCourses(mapped);
        }

      } catch (e) {
        console.error("Failed to load Cursos Page data", e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [token, user?.id, isCourseAdmin]);

  const getCourseProgress = (courseDocId: string) => {
    const courseLessonIds = lessonsMap[courseDocId] || [];
    if (courseLessonIds.length === 0) return 0;

    const completedInCourse = courseLessonIds.filter(id =>
      progressData?.completedLessons?.includes(id)
    );

    return Math.round((completedInCourse.length / courseLessonIds.length) * 100);
  };

  const startedCourses = useMemo(() => {
    const userCourseDocIds = user?.cursos?.map((c: any) => c.documentId || c.id) || [];
    return courses.filter(course => userCourseDocIds.includes(course.id));
  }, [courses, user?.cursos]);

  const availableCourses = useMemo(() => {
    const userCourseDocIds = user?.cursos?.map((c: any) => c.documentId || c.id) || [];
    return courses.filter(course => !userCourseDocIds.includes(course.id));
  }, [courses, user?.cursos]);

  const handleStartCourse = async (courseId: string) => {
    if (!token) return;
    try {
      await strapiApi.startCourse(token, courseId);
      await reloadUser();
    } catch (err) {
      console.error("Failed to start course:", err);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full mx-auto pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex gap-2 items-center text-xl">
          <span className="text-neutral-800 font-normal">Hola</span>
          <span className="font-bold text-neutral-900">{user?.username || "Daniel"}</span>
        </div>
        <div className="flex gap-3">
          <Button variant="ghost" iconName="search" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
          <Button variant="ghost" iconName="bell" isIconButton className="border-neutral-500 h-11 w-11 shadow-sm" />
          <Button variant="ghost" className="border-neutral-800 h-11 shadow-sm gap-2">
            <span className="text-info-main font-bold">{user?.Exp ?? 0}</span>
            <Chip hasBorder label="XP" justIcon iconName="bolt" variant="warning" />
          </Button>
        </div>
      </div>

      

      {/* Started Courses Section */}
      <div className="flex flex-col gap-6">
        <h3 className="text-neutral-800 text-xl font-medium">Tus cursos</h3>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-xl overflow-hidden h-[340px] flex flex-col animate-pulse">
                <div className="h-[200px] bg-slate-200" />
                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div className="flex flex-col gap-2">
                    <div className="h-5 bg-slate-200 rounded w-2/3" />
                    <div className="h-3.5 bg-slate-200 rounded w-full" />
                    <div className="h-3.5 bg-slate-200 rounded w-4/5" />
                  </div>
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : startedCourses.length === 0 ? (
          <div className="bg-white border border-slate-200/60 rounded-2xl p-8 text-center max-w-lg shadow-sm flex flex-col items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-info-100 text-info-main flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
              </svg>
            </div>
            <div className="flex flex-col gap-1">
              <h4 className="text-lg font-bold text-slate-800">No tienes cursos iniciados</h4>
              <p className="text-sm text-slate-500 max-w-sm">
                Aún no has comenzado ningún curso de tu lista. ¡Explora los cursos disponibles a continuación y empieza a aprender!
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {startedCourses.map((course) => {
              const progressVal = getCourseProgress(course.id);
              return (
                <Coursecampus key={course.id} course={course} progress={progressVal} lessonSummary={lessonSummaries[course.id]} />
              );
            })}
          </div>
        )}
      </div>

      {/* Available Courses Section */}
      <div className="flex flex-col gap-6 mt-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-neutral-800 text-xl font-medium">Cursos disponibles</h3>
          {isCourseAdmin && (
            <p className="text-sm text-neutral-800">
              Como administrador de cursos ves todos los cursos de la plataforma. Los borradores se abren en modo preview.
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-xl overflow-hidden h-[340px] flex flex-col animate-pulse">
                <div className="h-[200px] bg-slate-200" />
                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div className="flex flex-col gap-2">
                    <div className="h-5 bg-slate-200 rounded w-2/3" />
                    <div className="h-3.5 bg-slate-200 rounded w-full" />
                    <div className="h-3.5 bg-slate-200 rounded w-4/5" />
                  </div>
                  <div className="h-3 bg-slate-200 rounded w-1/4" />
                </div>
              </div>
            ))}
          </div>
        ) : availableCourses.length === 0 ? (
          <div className="text-left py-6 text-slate-400 text-sm italic">
            No tienes otros cursos disponibles en este momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
            {availableCourses.map((course) => {
              const progressVal = getCourseProgress(course.id);
              return (
                <Coursecampus 
                  key={course.id} 
                  course={course} 
                  progress={progressVal}
                  lessonSummary={lessonSummaries[course.id]}
                  isAvailable={true}
                  isDraft={course.estado === "draft"}
                  onStartCourse={() => handleStartCourse(course.id)}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Logo */}
      <div className="w-full flex justify-center py-4 mt-8">
        <div className="opacity-50 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0">
          {user?.workspace?.logo?.url ? (
            <img 
              src={user.workspace.logo.url.startsWith("http") ? user.workspace.logo.url : `${baseBackendUrl}${user.workspace.logo.url}`} 
              alt={user.workspace.nombre} 
              className="h-8 object-contain" 
            />
          ) : (
            <img src="/img/Logo.png" alt="Seidor Analytics" className="h-8 object-contain" />
          )}
        </div>
      </div>
    </div>
  );
}
