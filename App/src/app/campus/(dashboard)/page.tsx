"use client";

import React from "react";
import Image from "next/image";
import { Button, Chip } from "caralstable";
import { useEffect, useState, useMemo } from "react";
import { StatCard } from "@/components/campus/StatCard";
import { CourseCard } from "@/components/CourseCard";
import Coursecampus from "@/components/campus/course";
import { useAuth } from "@/context/AuthContext";
import { strapiApi } from "@/lib/api";

export default function CampusDashboard() {
  const { user, token } = useAuth();

  interface StrapiCourse {
    id: number;
    attributes: {
      title: string;
      description: string;
      miniatura?: {
        data?: {
          attributes?: { url?: string };
        };
      };
      duration?: string;
    };
  }

  const [courses, setCourses] = useState<Array<{ id: string; title: string; description: string; backgroundImage: string; duration?: string }>>([]);
  const [progressData, setProgressData] = useState<{ completedLessons: number[]; studyTime: Record<string, number> } | null>(null);
  const [lessonsMap, setLessonsMap] = useState<Record<string, number[]>>({});

  interface RankingUser {
    id: number;
    username: string;
    Exp: number;
  }

  const [ranking, setRanking] = useState<RankingUser[]>([]);
  const [rankingLoading, setRankingLoading] = useState(true);

  // Deterministic avatar HSL color generator based on username
  const getAvatarColor = (name: string) => {
    if (!name) return "hsl(200, 70%, 55%)";
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 65%, 50%)`;
  };

  const getInitials = (name: string) => {
    if (!name) return "?";
    return name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2);
  };

  useEffect(() => {
    if (!token) {
      return;
    }
    const fetchRanking = async () => {
      try {
        setRankingLoading(true);
        const data = await strapiApi.getRanking(token);
        setRanking(data);
      } catch (err) {
        console.error("Failed to fetch ranking", err);
      } finally {
        setRankingLoading(false);
      }
    };
    fetchRanking();
  }, [token, user?.Exp]);

  const topTen = useMemo(() => ranking.slice(0, 10), [ranking]);

  const currentUserRankInfo = useMemo(() => {
    if (!user) return null;
    const index = ranking.findIndex((item) => item.id === user.id);
    if (index === -1) return null;
    return {
      rank: index + 1,
      user: ranking[index],
      isTopTen: index < 10
    };
  }, [ranking, user]);

  // Sync progression from backend and fetch lesson map on mount/load
  useEffect(() => {
    if (!token || !user?.id) return;

    const syncProgress = async () => {
      try {
        const progress = await strapiApi.getProgress(token);
        const uId = user.id;

        // Sync completed lessons
        const completedLessonsDb = progress.completedLessons || [];
        const completedKey = `completed_lessons_${uId}`;
        const savedCompletedStr = localStorage.getItem(completedKey);
        let completedLocal: number[] = [];
        if (savedCompletedStr) {
          try { completedLocal = JSON.parse(savedCompletedStr); } catch (e) { }
        }

        const mergedCompleted = Array.from(new Set([...completedLessonsDb, ...completedLocal]));
        localStorage.setItem(completedKey, JSON.stringify(mergedCompleted));

        // Sync study time
        const studyTimeDb = progress.studyTime || {};
        const studyTimeSyncKey = `study_time_sync_${uId}`;
        const savedSyncStr = localStorage.getItem(studyTimeSyncKey);
        let studyTimeLocal: Record<string, number> = {};
        if (savedSyncStr) {
          try { studyTimeLocal = JSON.parse(savedSyncStr); } catch (e) { }
        }

        const mergedStudyTime: Record<string, number> = { ...studyTimeDb };
        Object.keys(studyTimeLocal).forEach((key) => {
          mergedStudyTime[key] = Math.max(mergedStudyTime[key] || 0, studyTimeLocal[key]);
        });
        localStorage.setItem(studyTimeSyncKey, JSON.stringify(mergedStudyTime));

        // Update individual lesson/course keys in localStorage
        Object.entries(mergedStudyTime).forEach(([key, val]) => {
          if (key.startsWith('lesson_')) {
            const lessonId = key.replace('lesson_', '');
            localStorage.setItem(`study_time_lesson_${uId}_${lessonId}`, val.toString());
          } else if (key.startsWith('course_')) {
            const cId = key.replace('course_', '');
            localStorage.setItem(`study_time_course_${uId}_${cId}`, val.toString());
          }
        });

        const hasCompletedDiff = mergedCompleted.length !== completedLessonsDb.length;
        const hasStudyTimeDiff = JSON.stringify(mergedStudyTime) !== JSON.stringify(studyTimeDb);
        if (hasCompletedDiff || hasStudyTimeDiff) {
          const updated = await strapiApi.updateProgress(token, mergedCompleted, mergedStudyTime);
          setProgressData({
            completedLessons: updated.completedLessons,
            studyTime: updated.studyTime
          });
        } else {
          setProgressData({
            completedLessons: mergedCompleted,
            studyTime: mergedStudyTime
          });
        }
      } catch (err) {
        console.error('Failed to sync progress on dashboard mount:', err);
      }
    };

    const fetchLessons = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_STRAPI_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";
        const res = await fetch(`${baseUrl}/api/lecciones?populate=cursos&pagination[limit]=1000`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        if (!res.ok) return;
        const json = await res.json();
        const map: Record<string, number[]> = {};

        (json.data || []).forEach((lesson: any) => {
          const courseDocId = lesson.cursos?.documentId;
          if (courseDocId) {
            if (!map[courseDocId]) {
              map[courseDocId] = [];
            }
            map[courseDocId].push(lesson.id);
          }
        });

        setLessonsMap(map);
      } catch (err) {
        console.error("Failed to fetch lessons map on dashboard", err);
      }
    };

    syncProgress();
    fetchLessons();
  }, [token, user?.id]);

  // Compute stats metrics dynamically
  const totalStudyTimeText = useMemo(() => {
    if (!progressData || !progressData.studyTime) return "0 min";

    let totalSeconds = 0;
    Object.entries(progressData.studyTime).forEach(([key, seconds]) => {
      if (key.startsWith('course_') && typeof seconds === 'number') {
        totalSeconds += seconds;
      }
    });

    if (totalSeconds <= 0) return "0 min";

    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);

    if (hours > 0) {
      return `${hours} hrs ${minutes} min`;
    }
    return `${minutes} min`;
  }, [progressData]);

  const totalCompletedLessons = useMemo(() => {
    if (!progressData || !progressData.completedLessons) return 0;
    return progressData.completedLessons.filter(id => id > 0).length;
  }, [progressData]);

  const getCourseProgress = (courseDocId: string) => {
    const courseLessonIds = lessonsMap[courseDocId] || [];
    if (courseLessonIds.length === 0) return 0;

    const completedInCourse = courseLessonIds.filter(id =>
      progressData?.completedLessons?.includes(id)
    );

    return Math.round((completedInCourse.length / courseLessonIds.length) * 100);
  };

  useEffect(() => {
    if (!user?.id || !token) {
      return;
    }
    const fetchUserCourses = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_STRAPI_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";
        // Strapi v5: fetch all user's courses filtered by the 'user' relation
        const requestUrl = `${baseUrl}/api/cursos?populate=*&filters[user][id][$eq]=${user.id}`;
        console.log('Fetching courses from URL:', requestUrl);
        const res = await fetch(requestUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store"
        });
        if (!res.ok) {
          const errBody = await res.text();
          console.error('Failed to fetch courses, status:', res.status, res.statusText, 'body:', errBody);
          return;
        }
        const json = await res.json();
        // Strapi v5: fields are directly on item, no 'attributes' wrapper
        const mapped = (json.data || []).map((item: any) => {
          const miniatura = item.Miniatura;
          // Miniatura can be an array (multiple) or a single object in v5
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
          };
        });
        setCourses(mapped);
      } catch (e) {
        console.error("Failed to fetch user courses", e);
      }
    };
    fetchUserCourses();
  }, [user, token]);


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
          <Button variant="ghost" className="border-neutral-500 h-11 shadow-sm gap-2">
            <span className="text-info-main font-bold">{user?.Exp ?? 0}</span>
            <Chip hasBorder label="XP" justIcon iconName="bolt" variant="warning" />
          </Button>
        </div>
      </div>

      {/* Main Layout Area: Grid structure with Banners/Stats and Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 w-full items-stretch">

        {/* Banners & Stats Area (Col 1-3) */}
        <div className="lg:col-span-3 flex flex-col gap-6 min-w-0">

          {/* Hero Banner */}
          <div className="bg-gradient-to-r from-slate-50 to-blue-50/40 rounded-2xl overflow-hidden relative min-h-[244px] flex flex-col md:flex-row items-center justify-between p-6 md:p-8 border border-slate-100/80 shadow-sm">
            <div className="w-full md:w-[60%] flex flex-col gap-2 z-10">
              <span className="title-gradient font-bold text-sm uppercase tracking-wider">New release</span>
              <h2 className="text-3xl font-extrabold text-slate-800 leading-tight">¡Daiana Basics</h2>
              <p className="text-slate-600 text-sm leading-relaxed max-w-xl">
                Más potente, más simple y lista para transformar tu forma de trabajar con IA.
                <br />
                asi es el nuevo curso de Daiana by SEIDOR, ya disponible AHORA
              </p>
              <div className="mt-4">
                <Button variant="info" size="lg" className="rounded-lg font-semibold px-6 shadow-sm">Saber mas</Button>
              </div>
            </div>
            <div className="w-full md:w-[35%] flex justify-end items-center mt-4 md:mt-0 z-10">
              <img src="/img/robot_banner.png" alt="Robot Daiana" className="h-44 object-contain" />
            </div>
          </div>

          {/* Stats Bar */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <StatCard label="Tiempo total de estudio" value={totalStudyTimeText} icon="clock" variant="info" />
            </div>
            <div className="flex-1">
              <StatCard label="Lecciones completadas" value={totalCompletedLessons.toString()} icon="book" variant="sakura" />
            </div>
            <div className="flex-1">
              <StatCard label="Puntos de experiencia" value={`${user?.Exp ?? 0}`} icon="bolt" variant="warning" subvalue="(i)" />
            </div>
          </div>

          {/* Vidas / Blacksmith Gallery Banner */}
          <div className="bg-[#07153a] bg-gradient-to-r from-[#07153a] to-[#0a1e4f] rounded-2xl overflow-hidden relative min-h-[244px] flex flex-col md:flex-row items-center justify-between p-6 md:p-8 border border-[#0d245c] shadow-lg">
            <div className="w-full md:w-[35%] flex justify-start items-center mb-4 md:mb-0 z-10">
              <img src="/img/vidas_banner.png" alt="Vidas" className="h-44 object-contain" />
            </div>
            <div className="w-full md:w-[60%] flex flex-col gap-2 z-10 text-white">
              <h2 className="text-2xl font-bold">¿Te quedaste sin vidas?</h2>
              <p className="text-slate-300 text-sm leading-relaxed max-w-xl">
                cambia tus puntos de experiencia por nuevos corazones para seguir avanzando con tus lecciones.
              </p>
              <div className="mt-4 flex items-center justify-between w-full">
                <Button variant="info" size="lg" className="rounded-lg font-semibold px-6 shadow-sm">Saber mas</Button>

                {/* Pagination dots */}
                <div className="flex gap-1.5 items-center mr-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                  <span className="w-2 h-2 rounded-full bg-blue-500" />
                  <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* Sidebar: Ranking Widget (Col 4) */}
        <div className="lg:col-span-1 w-full flex flex-col gap-6">
          <div className="bg-container rounded-2xl p-4 flex flex-col gap-4 shadow-md border border-slate-100 relative overflow-hidden h-full">

            {/* Podium Illustration */}
            <div className="relative w-full h-[178px] flex items-end justify-center pb-[11px] px-[10px] rounded-xl overflow-hidden bg-cover bg-center shadow-inner" style={{ backgroundImage: "url('/img/ranking_podium.png')" }}>
              {!rankingLoading && ranking.length > 0 && (
                <div className="flex gap-[48px] items-end justify-center z-10 w-full pb-1">
                  {/* 2nd Place (Left) */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md shrink-0 border border-white/50"
                    style={{ backgroundColor: ranking[1] ? getAvatarColor(ranking[1].username) : "hsl(200, 70%, 55%)" }}
                    title={ranking[1] ? `${ranking[1].username}: ${ranking[1].Exp} XP` : "Vacante"}
                  >
                    {ranking[1] ? getInitials(ranking[1].username) : "2º"}
                  </div>

                  {/* 1st Place (Center) */}
                  <div
                    className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md shrink-0 border border-white/50"
                    style={{ backgroundColor: ranking[0] ? getAvatarColor(ranking[0].username) : "hsl(200, 70%, 55%)" }}
                    title={ranking[0] ? `${ranking[0].username}: ${ranking[0].Exp} XP` : "Vacante"}
                  >
                    {ranking[0] ? getInitials(ranking[0].username) : "1º"}
                  </div>

                  {/* 3rd Place (Right) */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-md shrink-0 border border-white/50"
                    style={{ backgroundColor: ranking[2] ? getAvatarColor(ranking[2].username) : "hsl(200, 70%, 55%)" }}
                    title={ranking[2] ? `${ranking[2].username}: ${ranking[2].Exp} XP` : "Vacante"}
                  >
                    {ranking[2] ? getInitials(ranking[2].username) : "3º"}
                  </div>
                </div>
              )}
            </div>

            {/* Ranking Title */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="font-bold text-lg text-[#07153a] flex items-center gap-2">
                Ranking global
              </h3>
              <span className="text-xs font-semibold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">
                Global
              </span>
            </div>

            {rankingLoading ? (
              <div className="flex flex-col gap-3 py-4 h-full">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="w-7 h-7 bg-slate-100 rounded-full shrink-0" />
                    <div className="w-9 h-9 bg-slate-100 rounded-full shrink-0" />
                    <div className="flex-1 flex flex-col gap-1.5">
                      <div className="h-3.5 bg-slate-100 rounded w-2/3" />
                      <div className="h-2.5 bg-slate-100 rounded w-1/3" />
                    </div>
                  </div>
                ))}
              </div>
            ) : ranking.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm">
                No hay registros de experiencia todavía.
              </div>
            ) : (
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1 select-none h-full">
                {topTen.map((player, index) => {
                  const rank = index + 1;
                  const isSelf = player.id === user?.id;
                  const avatarColor = getAvatarColor(player.username);
                  const initials = getInitials(player.username);

                  // Medal or Badge styled rank
                  let rankBadge;
                  if (rank === 1) rankBadge = <span className="text-lg">🥇</span>;
                  else if (rank === 2) rankBadge = <span className="text-lg">🥈</span>;
                  else if (rank === 3) rankBadge = <span className="text-lg">🥉</span>;
                  else rankBadge = <span className="text-sm font-black text-slate-400 w-5 text-center">{rank}</span>;

                  return (
                    <div
                      key={player.id}
                      className={`flex items-center gap-3 p-2 rounded-xl border transition-all duration-200 ${isSelf
                        ? 'bg-blue-50/70 border-blue-200 shadow-sm'
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-100'
                        }`}
                    >
                      <div className="flex items-center justify-center w-7 shrink-0">
                        {rankBadge}
                      </div>

                      {/* User initials avatar */}
                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-inner shrink-0"
                        style={{ backgroundColor: avatarColor }}
                      >
                        {initials}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className={`text-sm truncate ${isSelf ? 'font-bold text-blue-900' : 'font-semibold text-slate-700'}`}>
                          {player.username} {isSelf && <span className="text-[10px] font-normal bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-full ml-1">Tú</span>}
                        </p>
                        <p className="text-[11px] text-slate-400">Estudiante</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`text-sm font-extrabold ${isSelf ? 'text-blue-600' : 'text-slate-800'}`}>
                          {player.Exp}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 ml-0.5">XP</span>
                      </div>
                    </div>
                  );
                })}

                {/* Show Current User at the bottom if not in top 10 */}
                {currentUserRankInfo && !currentUserRankInfo.isTopTen && (
                  <>
                    <div className="flex items-center justify-center py-1">
                      <div className="h-[1px] bg-slate-100 flex-1" />
                      <span className="text-[10px] text-slate-400 px-3 font-semibold uppercase tracking-wider">Tu posición</span>
                      <div className="h-[1px] bg-slate-100 flex-1" />
                    </div>

                    <div className="flex items-center gap-3 p-2 rounded-xl border bg-blue-50/70 border-blue-200 shadow-sm">
                      <div className="flex items-center justify-center w-7 shrink-0 text-sm font-black text-blue-800">
                        {currentUserRankInfo.rank}
                      </div>

                      <div
                        className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-bold shadow-inner shrink-0"
                        style={{ backgroundColor: getAvatarColor(user?.username || '') }}
                      >
                        {getInitials(user?.username || '')}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-blue-900 truncate">
                          {user?.username} <span className="text-[10px] font-normal bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded-full ml-1">Tú</span>
                        </p>
                        <p className="text-[11px] text-slate-400">Estudiante</p>
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-sm font-extrabold text-blue-600">
                          {user?.Exp ?? 0}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 ml-0.5">XP</span>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Ver Todos Link */}
            <div className="flex gap-2 items-center justify-center py-2 mt-1 border-t border-slate-50 hover:text-blue-600 transition-colors duration-200 cursor-pointer text-slate-500">
              <span className="text-xs font-bold">Ver Todos</span>
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path fillRule="evenodd" d="M12.97 3.97a.75.75 0 0 1 1.06 0l7.5 7.5a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 1 1-1.06-1.06l6.22-6.22H3a.75.75 0 0 1 0-1.5h16.19l-6.22-6.22a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
              </svg>
            </div>
          </div>
        </div>

      </div>

      {/* Courses Section */}
      <div className="flex flex-col gap-6 mt-4">
        <h3 className="text-neutral-500 text-xl font-medium">Tus cursos</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full">
          {courses.map((course) => {
            const progressVal = getCourseProgress(course.id);
            return (
              <Coursecampus key={course.id} course={course} progress={progressVal} />
            );
          })}
        </div>
      </div>

      {/* Logo / Sidebar Footer */}
      <div className="w-full flex justify-center py-4">
        <div className="opacity-50 grayscale transition-all duration-300 hover:opacity-100 hover:grayscale-0">
          <img src="/img/Logo.png" alt="Seidor Analytics" className="h-8 object-contain" />
        </div>
      </div>

    </div>
  );
}
