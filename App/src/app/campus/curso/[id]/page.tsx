"use client";

import React, { use, useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip } from "caralstable";
import { useAuth } from "@/context/AuthContext";
import TimeAttackGame from "@/components/campus/TimeAttackGame";
import UnifiedGameSession from "@/components/campus/UnifiedGameSession";
import Journey, { buildLessonsTree } from "@/components/campus/Journey";
import { strapiApi } from "@/lib/api";

interface Lesson {
  id: number;
  documentId: string;
  Titulo: string;
  Descripcion: string;
  Contenido: string;
  leccione?: {
    id: number;
    documentId: string;
    Titulo: string;
  };
  parentId?: number;
  depth?: number;
  isParent?: boolean;
  Video?: any;
  Juego?: any;
  Order?: number | null;
}

interface Course {
  id: number;
  documentId: string;
  Titulo: string;
  DescripcionCorta: string;
  DescripcionLarga: string;
  duration?: string;
  backgroundImage?: string;
  mapUrl?: string;
  Contenido?: any;
  Video?: any;
}

// Utility to parse Strapi media URLs (handles relative paths, direct URLs, objects, arrays)
const getMediaUrl = (media: any, baseUrl: string): string => {
  if (!media) return "";
  let url = "";
  if (typeof media === "string") {
    url = media;
  } else if (Array.isArray(media)) {
    url = media[0]?.url ?? "";
  } else if (typeof media === "object") {
    url = media.url ?? "";
  }
  if (!url) return "";
  return url.startsWith("http") ? url : `${baseUrl}${url}`;
};


// buildLessonsTree is now imported from Journey


const loadSectionHearts = (sectionId: number, userId: number | string) => {
  if (typeof window === "undefined") return { hearts: 5, freeRechargesToday: 0, lastRechargeDate: "" };
  const key = `lives_section_${userId}_${sectionId}`;
  const dataStr = localStorage.getItem(key);
  const todayStr = new Date().toISOString().split('T')[0];
  
  if (dataStr) {
    try {
      const data = JSON.parse(dataStr);
      if (data.lastRechargeDate !== todayStr) {
        data.freeRechargesToday = 0;
        data.lastRechargeDate = todayStr;
        localStorage.setItem(key, JSON.stringify(data));
      }
      return data;
    } catch (e) {
      console.error(e);
    }
  }
  
  const defaultData = {
    hearts: 5,
    freeRechargesToday: 0,
    lastRechargeDate: todayStr
  };
  localStorage.setItem(key, JSON.stringify(defaultData));
  return defaultData;
};

const saveXpBalance = (userId: number | string, balance: number) => {
  if (typeof window === "undefined") return;
  const key = `xp_balance_${userId}`;
  localStorage.setItem(key, balance.toString());
};

export default function CoursePlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: courseIdStr } = use(params);
  const courseId = courseIdStr;

  const { token, user, updateExp } = useAuth();
  const router = useRouter();

  const [course, setCourse] = useState<Course | null>(null);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedParents, setExpandedParents] = useState<Record<number, boolean>>({});

  // Localized Hearts & XP States
  const [sectionHearts, setSectionHearts] = useState(5);
  const [freeRechargesCount, setFreeRechargesCount] = useState(0);
  const [xpBalance, setXpBalance] = useState(100);
  const [isPurchaseModalOpen, setIsPurchaseModalOpen] = useState(false);
  const [showTheoryOverride, setShowTheoryOverride] = useState(false);
  const [hasRechargedCurrentLesson, setHasRechargedCurrentLesson] = useState(false);
  const [completedLessons, setCompletedLessons] = useState<number[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"progreso" | "lista">("lista");
  
  const [notification, setNotification] = useState<{
    type: "success" | "warning" | "error" | "info";
    title: string;
    message: string;
  } | null>(null);

  const showNotification = (type: "success" | "warning" | "error" | "info", title: string, message: string) => {
    setNotification({ type, title, message });
  };
  
  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  // Ref to track study time start on lesson load
  const lessonStartTimeRef = useRef<number>(Date.now());

  // Track study time spent on the active lesson
  useEffect(() => {
    if (!activeLesson || !token) return;
    
    lessonStartTimeRef.current = Date.now();
    const currentLessonId = activeLesson.id;
    const currentCourseId = courseIdStr;
    const uId = user?.id || 'guest';
    
    return () => {
      const timeSpentMs = Date.now() - lessonStartTimeRef.current;
      const timeSpentSec = Math.round(timeSpentMs / 1000);
      if (timeSpentSec <= 0) return;
      
      // Update local storage lesson time
      const lessonTimeKey = `study_time_lesson_${uId}_${currentLessonId}`;
      const savedLessonTime = localStorage.getItem(lessonTimeKey);
      const prevLessonTime = savedLessonTime ? parseInt(savedLessonTime, 10) : 0;
      const newLessonTime = prevLessonTime + timeSpentSec;
      localStorage.setItem(lessonTimeKey, newLessonTime.toString());
      
      // Update local storage course time
      const courseTimeKey = `study_time_course_${uId}_${currentCourseId}`;
      const savedCourseTime = localStorage.getItem(courseTimeKey);
      const prevCourseTime = savedCourseTime ? parseInt(savedCourseTime, 10) : 0;
      const newCourseTime = prevCourseTime + timeSpentSec;
      localStorage.setItem(courseTimeKey, newCourseTime.toString());
      
      // Read full studyTime map from localStorage or create it to sync with backend
      const studyTimeSyncKey = `study_time_sync_${uId}`;
      let syncData: Record<string, number> = {};
      const savedSync = localStorage.getItem(studyTimeSyncKey);
      if (savedSync) {
        try { syncData = JSON.parse(savedSync); } catch(e) {}
      }
      
      // Add current lesson time to sync map
      syncData[`lesson_${currentLessonId}`] = (syncData[`lesson_${currentLessonId}`] || 0) + timeSpentSec;
      syncData[`course_${currentCourseId}`] = (syncData[`course_${currentCourseId}`] || 0) + timeSpentSec;
      localStorage.setItem(studyTimeSyncKey, JSON.stringify(syncData));
      
      // Read completed lessons to send full state to backend
      const completedKey = `completed_lessons_${uId}`;
      let completed: number[] = [];
      const savedCompleted = localStorage.getItem(completedKey);
      if (savedCompleted) {
        try { completed = JSON.parse(savedCompleted); } catch(e) {}
      }
      
      // Call Strapi API to update progress in backend
      strapiApi.updateProgress(token, completed, syncData).catch((err) => {
        console.error('Failed to sync progression to backend:', err);
      });
    };
  }, [activeLesson?.id, courseIdStr, token, user?.id]);

  // Sync progression from backend on mount/initialization when token & user are ready
  useEffect(() => {
    if (!token || !user?.id) return;
    
    const syncProgressFromBackend = async () => {
      try {
        const progress = await strapiApi.getProgress(token);
        const uId = user.id;
        
        // Sync completed lessons
        const completedLessonsDb = progress.completedLessons || [];
        const completedKey = `completed_lessons_${uId}`;
        const savedCompletedStr = localStorage.getItem(completedKey);
        let completedLocal: number[] = [];
        if (savedCompletedStr) {
          try { completedLocal = JSON.parse(savedCompletedStr); } catch (e) {}
        }
        
        // Merge local and db completed lessons
        const mergedCompleted = Array.from(new Set([...completedLessonsDb, ...completedLocal]));
        setCompletedLessons(mergedCompleted);
        localStorage.setItem(completedKey, JSON.stringify(mergedCompleted));
        
        // Sync study time
        const studyTimeDb = progress.studyTime || {};
        const studyTimeSyncKey = `study_time_sync_${uId}`;
        const savedSyncStr = localStorage.getItem(studyTimeSyncKey);
        let studyTimeLocal: Record<string, number> = {};
        if (savedSyncStr) {
          try { studyTimeLocal = JSON.parse(savedSyncStr); } catch (e) {}
        }
        
        // Merge study time (take maximum value for each key to avoid losing progress)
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
        
        // If there were any differences, push merged back to backend to keep them fully synced
        const hasCompletedDiff = mergedCompleted.length !== completedLessonsDb.length;
        const hasStudyTimeDiff = JSON.stringify(mergedStudyTime) !== JSON.stringify(studyTimeDb);
        if (hasCompletedDiff || hasStudyTimeDiff) {
          await strapiApi.updateProgress(token, mergedCompleted, mergedStudyTime);
        }
      } catch (err) {
        console.error('Failed to sync backend progress on mount:', err);
      }
    };
    
    syncProgressFromBackend();
  }, [token, user?.id]);

  // Save course progress percentage to localStorage whenever lessons or completedLessons change
  useEffect(() => {
    if (!lessons.length || !user?.id) return;
    
    const uId = user.id;
    const courseLessons = lessons.filter(l => l.id !== -1);
    if (courseLessons.length === 0) return;
    
    const completedCourseLessons = courseLessons.filter(l => completedLessons.includes(l.id));
    const percentage = Math.round((completedCourseLessons.length / courseLessons.length) * 100);
    
    localStorage.setItem(`course_progress_${uId}_${courseId}`, percentage.toString());
  }, [completedLessons, lessons, courseId, user?.id]);

  // Video player states
  const videoRef = useRef<HTMLVideoElement>(null);
  const mainScrollContainerRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  // Get the parsed video URL from the active lesson
  const getActiveLessonVideoUrl = () => {
    if (!activeLesson) return "";
    const baseUrl = process.env.NEXT_PUBLIC_STRAPI_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";
    return getMediaUrl(activeLesson.Video, baseUrl);
  };

  const activeVideoUrl = getActiveLessonVideoUrl();

  // Reset play states and reload HTML5 video element when source URL changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [activeVideoUrl]);

  // Sync hearts, XP, and completed lessons from local storage on active lesson change
  useEffect(() => {
    if (!activeLesson) return;
    const uId = user?.id || 'guest';
    const sId = activeLesson.parentId ?? activeLesson.id;
    
    // Load hearts
    const heartsData = loadSectionHearts(sId, uId);
    setSectionHearts(heartsData.hearts);
    setFreeRechargesCount(heartsData.freeRechargesToday);
    
    // Load XP
    const xpKey = `xp_balance_${uId}`;
    let xp = 100;
    const savedXp = localStorage.getItem(xpKey);
    if (savedXp) {
      const parsedXp = parseInt(savedXp, 10);
      if (!isNaN(parsedXp)) {
        xp = parsedXp;
      }
    } else {
      localStorage.setItem(xpKey, xp.toString());
    }
    setXpBalance(xp);

    // Load completed lessons list
    const completedKey = `completed_lessons_${uId}`;
    const savedCompleted = localStorage.getItem(completedKey);
    if (savedCompleted) {
      try {
        setCompletedLessons(JSON.parse(savedCompleted));
      } catch (e) {
        console.error(e);
      }
    } else {
      setCompletedLessons([]);
    }
    
    // Reset override and lesson completion
    setShowTheoryOverride(false);
    setHasRechargedCurrentLesson(false);
  }, [activeLesson?.id, user?.id]);

  // Reset showTheoryOverride when lives become > 0
  useEffect(() => {
    if (sectionHearts > 0) {
      setShowTheoryOverride(false);
    }
  }, [sectionHearts]);

  // Mark lesson as completed
  const completeLesson = (lessonId: number) => {
    if (lessonId === -1) return;
    const uId = user?.id || 'guest';
    const key = `completed_lessons_${uId}`;
    
    let completed: number[] = [];
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        completed = JSON.parse(saved);
      } catch (e) {
        console.error(e);
      }
    }
    
    if (!completed.includes(lessonId)) {
      completed.push(lessonId);
      localStorage.setItem(key, JSON.stringify(completed));
      setCompletedLessons(completed);
      
      const lesson = lessons.find(l => l.id === lessonId);
      showNotification("success", "¡Lección Completada!", `Has completado "${lesson?.Titulo}". Sus lecciones hijas ahora están desbloqueadas.`);

      // Sync completed lessons to Strapi backend
      if (token && user?.id) {
        const studyTimeSyncKey = `study_time_sync_${uId}`;
        let syncData: Record<string, number> = {};
        const savedSync = localStorage.getItem(studyTimeSyncKey);
        if (savedSync) {
          try { syncData = JSON.parse(savedSync); } catch(e) {}
        }
        strapiApi.updateProgress(token, completed, syncData).catch((err) => {
          console.error('Failed to sync progression to backend on completion:', err);
        });
      }
    }
  };

  // Trigger lesson completion and free recharge (max 3/day)
  const handleLessonCompletion = () => {
    if (!activeLesson || activeLesson.id === -1) return;
    const sId = activeLesson.parentId ?? activeLesson.id;
    const uId = user?.id || 'guest';
    const key = `lives_section_${uId}_${sId}`;
    
    // 1. Mark lesson as completed
    completeLesson(activeLesson.id);
    setHasRechargedCurrentLesson(true);
    updateExp(5);
    
    // 2. Perform free recharge if hearts are not full
    const todayStr = new Date().toISOString().split('T')[0];
    let data = { hearts: 5, freeRechargesToday: 0, lastRechargeDate: todayStr };
    
    const savedHearts = localStorage.getItem(key);
    if (savedHearts) {
      try {
        data = JSON.parse(savedHearts);
      } catch (e) {
        console.error(e);
      }
    }
    
    if (data.hearts >= 5) {
      // Hearts already full, no recharge needed
      return;
    }
    
    if (data.freeRechargesToday >= 3) {
      showNotification("warning", "Límite alcanzado", "Has alcanzado el límite de 3 recargas gratuitas por día para esta sección. Puedes comprar corazones con Bolts.");
      return;
    }
    
    data.hearts = 5;
    data.freeRechargesToday += 1;
    data.lastRechargeDate = todayStr;
    
    localStorage.setItem(key, JSON.stringify(data));
    setSectionHearts(5);
    setFreeRechargesCount(data.freeRechargesToday);
    
    showNotification("success", "¡Vidas recargadas!", `Has recuperado tus 5 vidas por completar la teoría de esta lección. (Recargas hoy: ${data.freeRechargesToday}/3)`);
  };

  // Video completion listener
  const handleVideoEnded = () => {
    if (!hasRechargedCurrentLesson) {
      handleLessonCompletion();
    }
  };

  // Document scrolling listener
  const handleMainScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!activeLesson || activeVideoUrl || (activeLesson.Juego && activeLesson.Juego.length > 0) || hasRechargedCurrentLesson) {
      return;
    }
    
    const target = e.currentTarget;
    const threshold = 15; // px from bottom
    const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + threshold;
    
    if (isAtBottom) {
      handleLessonCompletion();
    }
  };

  // Heart deduction function
  const handleDeductHeart = () => {
    if (!activeLesson) return;
    const sId = activeLesson.parentId ?? activeLesson.id;
    const uId = user?.id || 'guest';
    const key = `lives_section_${uId}_${sId}`;
    
    const todayStr = new Date().toISOString().split('T')[0];
    let data = { hearts: 5, freeRechargesToday: 0, lastRechargeDate: todayStr };
    
    const savedHearts = localStorage.getItem(key);
    if (savedHearts) {
      try {
        data = JSON.parse(savedHearts);
      } catch (e) {
        console.error(e);
      }
    }
    
    const newHearts = Math.max(0, data.hearts - 1);
    data.hearts = newHearts;
    localStorage.setItem(key, JSON.stringify(data));
    setSectionHearts(newHearts);
    
    if (newHearts === 0) {
      showNotification("error", "Sin vidas", "Te has quedado sin vidas. Recarga para continuar.");
    } else {
      showNotification("warning", "¡Respuesta incorrecta!", `Has perdido 1 vida. Te quedan ${newHearts} vidas en esta sección.`);
    }
  };

  // Fetch course and lessons from Strapi
  useEffect(() => {
    if (!token || !courseId) return;

    const fetchCourseData = async () => {
      try {
        setIsLoading(true);
        const baseUrl = process.env.NEXT_PUBLIC_STRAPI_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:1337";

        // 1. Fetch course details
        const courseRes = await fetch(`${baseUrl}/api/cursos/${courseId}?populate=*`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        if (!courseRes.ok) throw new Error("Failed to fetch course details");
        const courseJson = await courseRes.json();
        const courseData = courseJson.data;
        console.log('Fetched courseData in player page:', courseData);

        if (courseData) {
          const miniatura = courseData.Miniatura;
          const imgUrl = Array.isArray(miniatura)
            ? miniatura[0]?.url ?? ""
            : miniatura?.url ?? "";
          const fullImgUrl = imgUrl ? (imgUrl.startsWith("http") ? imgUrl : `${baseUrl}${imgUrl}`) : "";

          const mapa = courseData.Mapa;
          const mapaUrl = Array.isArray(mapa)
            ? mapa[0]?.url ?? ""
            : mapa?.url ?? "";
          const fullMapaUrl = mapaUrl ? (mapaUrl.startsWith("http") ? mapaUrl : `${baseUrl}${mapaUrl}`) : "";

          setCourse({
            id: courseData.id,
            documentId: courseData.documentId,
            Titulo: courseData.Titulo ?? "",
            DescripcionCorta: courseData.DescripcionCorta ?? "",
            DescripcionLarga: courseData.DescripcionLarga ?? "",
            duration: courseData.duration ?? "3h 45m",
            backgroundImage: fullImgUrl,
            mapUrl: fullMapaUrl,
            Contenido: courseData.Contenido,
            Video: courseData.Video
          });
        }

        // 2. Fetch lessons linked to this course (populating Juego dynamic zone deeply)
        const lessonsRes = await fetch(`${baseUrl}/api/lecciones?filters[cursos][documentId][$eq]=${courseId}&populate[0]=leccione&populate[1]=cursos&populate[2]=Video&populate[3]=Juego&populate[4]=Juego.preguntas&populate[5]=Juego.preguntas.opciones&populate[6]=Juego.parejas`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        if (!lessonsRes.ok) throw new Error("Failed to fetch lessons");
        const lessonsJson = await lessonsRes.json();

        const rawLessons = (lessonsJson.data || []).map((item: any) => ({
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

        // Sort lessons based on parent-child hierarchy tree (DFS flat order)
        const sorted = buildLessonsTree(rawLessons);

        // Pre-populate expandedParents so all parent lessons are expanded by default
        const initialExpanded: Record<number, boolean> = {};
        sorted.forEach((l) => {
          if (l.isParent) {
            initialExpanded[l.id] = true;
          }
        });
        setExpandedParents(initialExpanded);

        // Parse Contenido from course data (support string Markdown directly, or fall back to array of blocks)
        const rawContenido = courseData?.Contenido;
        let serializedContenido = "";
        if (typeof rawContenido === "string") {
          serializedContenido = rawContenido + "\n\n";
        } else if (rawContenido && Array.isArray(rawContenido)) {
          serializedContenido = rawContenido.map((block: any) => {
            if (block.type === 'paragraph') {
              return (block.children || []).map((c: any) => c.text).join('');
            }
            if (block.type === 'heading') {
              const text = (block.children || []).map((c: any) => c.text).join('');
              const level = block.level || 1;
              return '#'.repeat(level) + ' ' + text;
            }
            if (block.children) {
              return block.children.map((c: any) => c.text).join('');
            }
            return "";
          }).join('\n') + '\n\n';
        }
        console.log('Serialized course Contenido:', { rawContenido, serializedContenido });

        const virtualIntro: Lesson = {
          id: -1,
          documentId: "intro",
          Titulo: "Presentación del curso",
          Descripcion: courseData ? (courseData.DescripcionCorta ?? "") : "",
          Contenido: serializedContenido || (courseData ? (courseData.DescripcionLarga ?? courseData.DescripcionCorta ?? "") : ""),
          Video: courseData?.Video
        };

        const combined = [virtualIntro, ...sorted];
        setLessons(combined);
        
        // Check for deep linking to a specific lesson via ?lesson=LESSON_ID
        const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
        const lessonQuery = searchParams?.get("lesson");
        let initialLesson = virtualIntro;
        
        if (lessonQuery) {
          const matched = combined.find((l) => l.id === parseInt(lessonQuery));
          if (matched) {
            initialLesson = matched;
          }
        }
        setActiveLesson(initialLesson);
      } catch (err) {
        console.error("Failed to load course player data", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchCourseData();
  }, [courseId, token]);

  // Auto-expand parents when search query matches any child
  useEffect(() => {
    if (!searchQuery.trim()) return;

    const query = searchQuery.toLowerCase();
    const parentsToExpand = { ...expandedParents };
    let changed = false;

    lessons.forEach((lesson) => {
      if (lesson.parentId !== undefined && lesson.Titulo.toLowerCase().includes(query)) {
        let currParentId: number | undefined = lesson.parentId;
        while (currParentId !== undefined) {
          if (!parentsToExpand[currParentId]) {
            parentsToExpand[currParentId] = true;
            changed = true;
          }
          const parent = lessons.find((l) => l.id === currParentId);
          currParentId = parent?.parentId;
        }
      }
    });

    if (changed) {
      setExpandedParents(parentsToExpand);
    }
  }, [searchQuery, lessons]);

  // Video player control functions
  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch((e) => console.log(e));
    }
  };

  const skipTime = (amount: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(videoRef.current.duration || 0, videoRef.current.currentTime + amount));
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const time = parseFloat(e.target.value);
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const vol = parseFloat(e.target.value);
    videoRef.current.volume = vol;
    setVolume(vol);
    setIsMuted(vol === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const nextMute = !isMuted;
    videoRef.current.muted = nextMute;
    setIsMuted(nextMute);
  };

  const toggleFullscreen = () => {
    if (!videoRef.current) return;
    if (videoRef.current.requestFullscreen) {
      videoRef.current.requestFullscreen();
    }
  };

  const formatTime = (timeInSeconds: number) => {
    if (isNaN(timeInSeconds)) return "0:00";
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  // Navigation handlers
  const handleLessonSelect = (lesson: Lesson) => {
    if (lesson.id !== -1 && lesson.parentId !== undefined && !completedLessons.includes(lesson.parentId)) {
      const parentLesson = lessons.find(l => l.id === lesson.parentId);
      showNotification(
        "warning",
        "Lección Bloqueada",
        `Debes completar primero la lección "${parentLesson?.Titulo || 'Padre'}" para desbloquear esta.`
      );
      return;
    }
    setActiveLesson(lesson);
    setIsPlaying(false);
  };

  const activeIndex = lessons.findIndex((l) => l.id === activeLesson?.id);
  const prevLesson = activeIndex > 0 ? lessons[activeIndex - 1] : null;
  const nextLesson = activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : null;

  // Generate hierarchical numbering map dynamically
  const lessonNumberMap = new Map<number, string>();
  let rootCount = 0;
  lessons.forEach((l) => {
    if (l.id === -1) {
      lessonNumberMap.set(l.id, "0");
    } else if (l.parentId === undefined) {
      rootCount++;
      lessonNumberMap.set(l.id, `${rootCount}`);
    }
  });

  const parentChildrenCount = new Map<number, number>();
  lessons.forEach((l) => {
    if (l.parentId !== undefined) {
      const count = (parentChildrenCount.get(l.parentId) || 0) + 1;
      parentChildrenCount.set(l.parentId, count);
      const parentNum = lessonNumberMap.get(l.parentId) || "";
      lessonNumberMap.set(l.id, `${parentNum}.${count}`);
    }
  });

  // Hierarchy and search-aware visibility determination
  const getVisibleLessons = () => {
    if (!searchQuery.trim()) {
      return lessons.filter((lesson) => {
        if (lesson.id === -1) return true;
        let currParentId = lesson.parentId;
        while (currParentId !== undefined) {
          const parent = lessons.find((l) => l.id === currParentId);
          if (!parent) break;
          if (!expandedParents[currParentId]) {
            return false;
          }
          currParentId = parent.parentId;
        }
        return true;
      });
    }

    const query = searchQuery.toLowerCase();
    const matchesQuery = (l: Lesson) => l.Titulo.toLowerCase().includes(query);
    const visibleSet = new Set<number>();

    const checkAndMarkVisible = (lesson: Lesson): boolean => {
      const children = lessons.filter((l) => l.parentId === lesson.id);
      let childMatches = false;
      children.forEach((child) => {
        if (checkAndMarkVisible(child)) {
          childMatches = true;
        }
      });

      const selfMatches = matchesQuery(lesson);
      if (selfMatches || childMatches) {
        visibleSet.add(lesson.id);
        return true;
      }
      return false;
    };

    lessons.forEach((l) => {
      if (l.parentId === undefined) {
        checkAndMarkVisible(l);
      }
    });

    if (lessons.length > 0 && matchesQuery(lessons[0])) {
      visibleSet.add(-1);
    }

    return lessons.filter((l) => visibleSet.has(l.id));
  };

  const visibleLessons = getVisibleLessons();

  // Extract the active Time Attack game if present (standalone)
  const activeTimeAttackGame = useMemo(() => {
    return activeLesson?.Juego?.find(
      (act: any) => act.__component === "juegos.time-attack"
    );
  }, [activeLesson]);

  // Extract all other games to be played in a Unified Game Session
  const activeGames = useMemo(() => {
    return activeLesson?.Juego?.filter(
      (act: any) => act.__component !== "juegos.time-attack"
    ) || [];
  }, [activeLesson]);

  const isGameActive = !!(activeLesson && (activeTimeAttackGame || activeGames.length > 0) && !showTheoryOverride);

  const handleGameComplete = () => {
    const uId = user?.id || 'guest';
    const newXp = xpBalance + 10;
    setXpBalance(newXp);
    saveXpBalance(uId, newXp);
    updateExp(10);
    showNotification("success", "¡Bolts Ganados!", "Has ganado 10 Bolts por completar esta actividad.");

    if (nextLesson) {
      handleLessonSelect(nextLesson);
    }
  };

  // Custom Markdown renderer
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    const lines = text.split("\n");
    return lines.map((line, index) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={index} className="h-4" />;

      if (trimmed.startsWith("# ")) {
        return <h1 key={index} className="text-3xl font-bold text-neutral-900 mt-6 mb-3 border-b pb-2">{trimmed.slice(2)}</h1>;
      }
      if (trimmed.startsWith("## ")) {
        return <h2 key={index} className="text-2xl font-bold text-neutral-950 mt-5 mb-2">{trimmed.slice(3)}</h2>;
      }
      if (trimmed.startsWith("### ")) {
        return <h3 key={index} className="text-xl font-bold text-neutral-900 mt-4 mb-2">{trimmed.slice(4)}</h3>;
      }
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        return <li key={index} className="list-disc list-inside text-neutral-700 ml-4 mb-1">{trimmed.slice(2)}</li>;
      }
      if (trimmed.startsWith("```")) {
        return null; // Skip code blocks tags or custom code block formatting
      }
      return <p key={index} className="text-neutral-800 leading-relaxed mb-4 text-base">{trimmed}</p>;
    });
  };

  const LockoutView = () => {
    const sId = activeLesson ? (activeLesson.parentId ?? activeLesson.id) : 0;
    const uId = user?.id || 'guest';
    
    const buyHearts = () => {
      if (xpBalance < 15) {
        showNotification("error", "No tienes suficientes Bolts", "Necesitas al menos 15 Bolts para comprar el paquete de 3 vidas.");
        return;
      }
      
      const key = `lives_section_${uId}_${sId}`;
      const data = loadSectionHearts(sId, uId);
      
      const newHearts = Math.min(5, data.hearts + 3);
      const newXp = xpBalance - 15;
      
      data.hearts = newHearts;
      localStorage.setItem(key, JSON.stringify(data));
      setSectionHearts(newHearts);
      
      // Update XP
      setXpBalance(newXp);
      saveXpBalance(uId, newXp);
      
      showNotification("success", "¡Compra exitosa!", `Has comprado 3 vidas por 15 Bolts. (Vidas: ${newHearts}/5)`);
    };

    return (
      <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in font-sans">
        <div className="h-20 w-20 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center animate-pulse relative">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-10 h-10">
            <path d="m11.645 20.91l-.007-.003c-.022-.012-.045-.025-.07-.04a22.078 22.078 0 0 1-2.983-2.244C5.98 16.205 3.75 13.06 3.75 9.75c0-2.792 2.208-5 5-5c1.513 0 2.87.665 3.75 1.764c.88-1.099 2.237-1.764 3.75-1.764c2.792 0 5 2.208 5 5c0 3.31-2.23 6.456-4.832 8.874a22.08 22.08 0 0 1-2.982 2.244c-.026.015-.049.028-.07.04c0 0-.012.005-.035.014c-.01.004-.02.008-.035.014c-.015.006-.03.011-.05.018c-.03.009-.074.02-.12.02c-.046 0-.09-.011-.12-.02c-.02-.007-.035-.012-.05-.018a1.36 1.36 0 0 1-.07-.028Z" />
          </svg>
          <span className="absolute -bottom-1 -right-1 bg-rose-600 text-white rounded-full text-xs font-black h-6 w-6 flex items-center justify-center border-2 border-white">0</span>
        </div>
        
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-black text-neutral-900 tracking-tight">¡Te has quedado sin vidas!</h2>
          <p className="text-neutral-500 text-sm">
            Has cometido demasiados errores en esta sección. Para continuar jugando, necesitas vidas (corazones).
          </p>
        </div>
        
        <div className="w-full border-t border-slate-100 pt-2 flex flex-col gap-4">
          {/* Option 1: View Theory */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5 max-w-xs">
              <span className="font-extrabold text-slate-800 text-sm">Recarga gratuita diaria</span>
              <p className="text-slate-500 text-xs leading-relaxed">
                Mira el video completo o lee el documento de la lección para recuperar tus 5 vidas.
              </p>
              <span className="text-[10px] font-bold text-info-main mt-1">
                Límite diario: {freeRechargesCount}/3 recargas utilizadas hoy
              </span>
            </div>
            <Button 
              variant="info" 
              size="sm" 
              onClick={() => setShowTheoryOverride(true)}
              disabled={freeRechargesCount >= 3}
              className="font-bold text-xs shrink-0 self-start sm:self-center"
            >
              Ver teoría
            </Button>
          </div>
          
          {/* Option 2: Buy hearts */}
          <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-4 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex flex-col gap-0.5 max-w-xs">
              <span className="font-extrabold text-rose-800 text-sm">Comprar vidas</span>
              <p className="text-rose-700/70 text-xs leading-relaxed">
                Intercambia 15 Bolts por un paquete de 3 vidas y continúa jugando inmediatamente.
              </p>
              <span className="text-[10px] font-bold text-amber-600 mt-1 flex items-center gap-1">
                Tus Bolts: {xpBalance} ⚡ (Costo: 15 Bolts)
              </span>
            </div>
            <Button 
              variant="warning" 
              size="sm" 
              onClick={buyHearts}
              disabled={xpBalance < 15}
              className="font-bold text-xs bg-amber-500 hover:bg-amber-600 border-amber-600 text-white shrink-0 self-start sm:self-center"
            >
              Comprar (+3 ❤️)
            </Button>
          </div>
        </div>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-info-main border-t-transparent"></div>
          <span className="text-neutral-600 font-medium text-lg">Cargando curso y lecciones...</span>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-slate-50">
        <h2 className="text-2xl font-bold text-neutral-800">Curso no encontrado</h2>
        <Button variant="info" onClick={() => router.push("/campus")}>Volver al Campus</Button>
      </div>
    );
  }

  return (
    <div className="bg-slate-100 flex items-stretch relative h-screen w-screen overflow-hidden font-sans">

      {/* 1. Sidebar Contenido Curso */}
      <div
        className={`bg-white border-r border-slate-200 flex flex-col h-full shrink-0 transition-all duration-300 overflow-hidden relative z-20 ${
          isSidebarOpen ? "w-[360px]" : "w-0 border-r-0"
        }`}
      >
        <div className="border-b border-slate-200 flex items-center justify-between p-4 bg-slate-50">
          <h2 className="font-bold text-neutral-900 text-lg">Contenido del curso</h2>
          <Button
            variant="ghost"
            iconName="x"
            isIconButton
            size="sm"
            onClick={() => setIsSidebarOpen(false)}
          />
        </div>

        {/* Tabs for Sidebar Mode */}
        <div className="flex border-b border-slate-200 bg-slate-50/50 p-1.5 gap-1.5">
          <button
            onClick={() => setSidebarTab("lista")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              sidebarTab === "lista"
                ? "bg-white text-info-main shadow-sm border border-slate-200/40"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            Lista
          </button>
          <button
            onClick={() => setSidebarTab("progreso")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
              sidebarTab === "progreso"
                ? "bg-white text-info-main shadow-sm border border-slate-200/40"
                : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            }`}
          >
            Progreso
          </button>
        </div>

        {sidebarTab === "progreso" ? (
          <div className="flex-1 overflow-y-auto p-4 bg-slate-50/50">
            <Journey
              lessons={lessons}
              completedLessons={completedLessons}
              onSelectLesson={handleLessonSelect}
              mapUrl={course.mapUrl}
              courseTitle={course.Titulo}
              compact={true}
            />
          </div>
        ) : (
          <>
            {/* Buscador */}
            <div className="p-3 bg-white border-b border-slate-100 flex gap-2 items-center">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder="Buscar lección..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:outline-none focus:ring-1 focus:ring-info-main focus:border-info-main"
                />
                <div className="absolute left-3 top-2.5 text-neutral-400">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m21-21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602Z" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Lista de Lecciones */}
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <h3 className="font-bold text-sm text-neutral-800 uppercase tracking-wider mb-2">Introducción</h3>
                <div className="flex flex-col gap-1.5 relative">
                  {visibleLessons.map((lesson, idx) => {
                    const isActive = activeLesson?.id === lesson.id;
                    const isCompleted = lesson.id === -1 || completedLessons.includes(lesson.id);
                    const isLocked = lesson.id !== -1 && lesson.parentId !== undefined && !completedLessons.includes(lesson.parentId);
                    const depth = lesson.depth || 0;
                    const numText = lessonNumberMap.get(lesson.id) || `${idx + 1}`;

                    return (
                      <div
                        key={lesson.id}
                        onClick={() => handleLessonSelect(lesson)}
                        style={{ paddingLeft: `${12 + depth * 16}px` }}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all border relative ${
                          isLocked 
                            ? "bg-slate-50 border-slate-100 text-neutral-400 cursor-not-allowed opacity-60 hover:bg-slate-50"
                            : isActive
                              ? "bg-sky-50 border-sky-400 text-sky-850 shadow-sm cursor-pointer"
                              : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300 cursor-pointer"
                        }`}
                      >
                        {/* Visual connection lines for nested children */}
                        {depth > 0 && Array.from({ length: depth }).map((_, i) => {
                          const lineLeft = 24 + i * 16;
                          const isLast = i === depth - 1;
                          return (
                            <div
                              key={i}
                              className="absolute top-0 bottom-0 w-px bg-slate-200 pointer-events-none"
                              style={{ left: `${lineLeft}px` }}
                            >
                              {isLast && (
                                <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-px bg-slate-200" />
                              )}
                            </div>
                          );
                        })}

                        <div className="flex items-center gap-3 min-w-0 z-10">
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full border shrink-0 transition-all ${
                              isCompleted
                                ? "bg-emerald-500 border-emerald-600 text-white"
                                : isLocked
                                  ? "bg-slate-100 border-slate-200 text-slate-400"
                                  : isActive
                                    ? "bg-sky-50 border-sky-600 text-white"
                                    : "border-slate-300 bg-white"
                            }`}
                          >
                            {isCompleted ? (
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3.5 h-3.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                              </svg>
                            ) : isLocked ? (
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3 text-slate-450">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                              </svg>
                            ) : (
                              <span className={`font-semibold ${numText.length > 2 ? "text-[9px]" : "text-xs"}`}>
                                {numText}
                              </span>
                            )}
                          </div>
                          <span className={`text-sm truncate ${isActive ? "font-semibold" : "font-medium"}`}>
                            {lesson.Titulo}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 z-10">
                          {lesson.isParent && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setExpandedParents((prev) => ({
                                  ...prev,
                                  [lesson.id]: !prev[lesson.id],
                                }));
                              }}
                              className="text-neutral-400 hover:text-neutral-600 hover:bg-slate-100 p-1 rounded-md transition-all"
                            >
                              <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2.5}
                                stroke="currentColor"
                                className={`w-3.5 h-3.5 transition-transform duration-200 ${expandedParents[lesson.id] ? "rotate-180" : ""
                                  }`}
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                              </svg>
                            </button>
                          )}
                          <div className="text-neutral-400 hover:text-neutral-600">
                            {lesson.Juego && lesson.Juego.length > 0 ? (
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4 text-emerald-500">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.375M9 9h3.75M19.5 12a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z" />
                              </svg>
                            ) : (
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                              </svg>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {visibleLessons.length === 0 && (
                  <p className="text-sm text-neutral-500 italic text-center py-4">No se encontraron lecciones.</p>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Botón flotante para abrir sidebar si está cerrado */}
      {!isSidebarOpen && (
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="absolute left-4 top-4 bg-white border border-slate-200 shadow-md p-3 rounded-full hover:bg-slate-50 transition-all z-30 flex items-center justify-center h-11 w-11"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-neutral-700">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
        </button>
      )}

      {/* 2. Contenedor Principal (Header, Reproductor, Markdown, Footer) */}
      <div 
        ref={mainScrollContainerRef}
        onScroll={handleMainScroll}
        className="flex-1 flex flex-col h-full overflow-y-auto bg-slate-50 relative"
      >

        {/* Header */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              iconName="chevronLeft"
              isIconButton
              onClick={() => router.push("/campus")}
            />
            <img src="/img/Logo.png" alt="Skills Logo" className="h-8 object-contain" />
            <div className="h-6 w-px bg-slate-200" />
            <div className="flex items-center gap-1.5 text-slate-800">
              <span className="text-slate-400 text-sm">Curso /</span>
              <span className="font-semibold text-base">{course.Titulo}</span>
            </div>
          </div>

          <div className="flex gap-3 items-center">
            <Button variant="ghost" iconName="sunMoon" isIconButton className="border-slate-200 h-10 w-10 shadow-sm" />
            <Button variant="ghost" iconName="search" isIconButton className="border-slate-200 h-10 w-10 shadow-sm" />
            <Button variant="ghost" iconName="bell" isIconButton className="border-slate-200 h-10 w-10 shadow-sm" />
            
            {/* Localized Hearts Indicator */}
            {activeLesson && activeLesson.id !== -1 && (
              <Button 
                variant="ghost" 
                className="border-slate-200 h-10 shadow-sm gap-1.5 px-3 hover:bg-rose-50 hover:border-rose-200 transition-colors flex items-center justify-center"
                onClick={() => setIsPurchaseModalOpen(true)}
              >
                <span className="text-rose-600 font-extrabold text-sm">{sectionHearts}</span>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-rose-500 animate-pulse">
                  <path d="m11.645 20.91l-.007-.003c-.022-.012-.045-.025-.07-.04a22.078 22.078 0 0 1-2.983-2.244C5.98 16.205 3.75 13.06 3.75 9.75c0-2.792 2.208-5 5-5c1.513 0 2.87.665 3.75 1.764c.88-1.099 2.237-1.764 3.75-1.764c2.792 0 5 2.208 5 5c0 3.31-2.23 6.456-4.832 8.874a22.08 22.08 0 0 1-2.982 2.244c-.026.015-.049.028-.07.04c0 0-.012.005-.035.014c-.01.004-.02.008-.035.014c-.015.006-.03.011-.05.018c-.03.009-.074.02-.12.02c-.046 0-.09-.011-.12-.02c-.02-.007-.035-.012-.05-.018a1.36 1.36 0 0 1-.07-.028Z" />
                </svg>
              </Button>
            )}

            {/* Dynamic XP/Bolts balance */}
            <Button variant="ghost" className="border-slate-200 h-10 shadow-sm gap-2">
              <span className="text-info-main font-bold">{xpBalance}</span>
              <Chip hasBorder label="Bolt" justIcon iconName="bolt" variant="warning" />
            </Button>
          </div>
        </div>

        {/* Cuerpo Principal del Reproductor o Actividad */}
        <div className="max-w-5xl w-full mx-auto px-6 py-8 flex flex-col gap-8">

          {activeLesson && (activeTimeAttackGame || activeGames.length > 0) && sectionHearts === 0 && !showTheoryOverride ? (
            <LockoutView />
          ) : activeLesson && activeTimeAttackGame && !showTheoryOverride ? (
            <TimeAttackGame
              titulo={activeTimeAttackGame.titulo}
              subtitulo={activeTimeAttackGame.subtitulo}
              tiempoSegundos={activeTimeAttackGame.tiempoSegundos}
              preguntas={activeTimeAttackGame.preguntas}
              onComplete={handleGameComplete}
              onDeductHeart={handleDeductHeart}
            />
          ) : activeLesson && activeGames.length > 0 && !showTheoryOverride ? (
            <UnifiedGameSession
              titulo={activeLesson.Titulo}
              juegos={activeGames}
              onComplete={handleGameComplete}
              onDeductHeart={handleDeductHeart}
            />
          ) : (
            <>
              {/* Video Player */}
              {activeLesson && activeVideoUrl && (
                <div className="relative bg-black rounded-2xl overflow-hidden aspect-video shadow-2xl group border border-slate-850 animate-fade-in">
                  <video
                    ref={videoRef}
                    src={activeVideoUrl}
                    className="w-full h-full object-cover"
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={handleVideoEnded}
                    onClick={togglePlay}
                    playsInline
                  />

                  {/* Controles del Video */}
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 flex flex-col gap-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10">
                    {/* Timeline */}
                    <div className="flex items-center gap-3 text-white">
                      <span className="text-xs font-mono select-none">{formatTime(currentTime)}</span>
                      <input
                        type="range"
                        min="0"
                        max={duration || 100}
                        value={currentTime}
                        onChange={handleSeek}
                        className="flex-1 h-1.5 rounded-lg appearance-none cursor-pointer bg-white/30 accent-info-main focus:outline-none"
                      />
                      <span className="text-xs font-mono select-none">{formatTime(duration)}</span>
                    </div>

                    {/* Botones de control */}
                    <div className="flex items-center justify-between">
                      {/* Izquierda: Volumen */}
                      <div className="flex items-center gap-2">
                        <button onClick={toggleMute} className="text-white hover:text-slate-200 p-1.5 rounded-full hover:bg-white/10 transition-colors">
                          {isMuted || volume === 0 ? (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                            </svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                            </svg>
                          )}
                        </button>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.05"
                          value={isMuted ? 0 : volume}
                          onChange={handleVolumeChange}
                          className="w-16 h-1 rounded-lg bg-white/20 accent-white cursor-pointer"
                        />
                      </div>

                      {/* Centro: Play, Seek */}
                      <div className="flex items-center gap-4">
                        <button onClick={() => skipTime(-10)} className="text-white hover:text-slate-200 p-2 rounded-full hover:bg-white/10 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.75-7.5" />
                          </svg>
                        </button>
                        <button onClick={togglePlay} className="bg-white text-black p-3 rounded-full hover:scale-105 active:scale-95 transition-all shadow-lg flex items-center justify-center">
                          {isPlaying ? (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6">
                              <path fillRule="evenodd" d="M6.75 5.25a.75.75 0 0 1 .75-.75H9a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H7.5a.75.75 0 0 1-.75-.75V5.25Zm7.5 0A.75.75 0 0 1 15 4.5h1.5a.75.75 0 0 1 .75.75v13.5a.75.75 0 0 1-.75.75H15a.75.75 0 0 1-.75-.75V5.25Z" clipRule="evenodd" />
                            </svg>
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" className="w-6 h-6 translate-x-0.5">
                              <path fillRule="evenodd" d="M4.5 5.653c0-1.427 1.529-2.33 2.779-1.643l11.54 6.347c1.295.712 1.295 2.573 0 3.286L7.28 19.99c-1.25.687-2.779-.217-2.779-1.643V5.653Z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                        <button onClick={() => skipTime(10)} className="text-white hover:text-slate-200 p-2 rounded-full hover:bg-white/10 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                          </svg>
                        </button>
                      </div>

                      {/* Derecha: Settings, Fullscreen */}
                      <div className="flex items-center gap-2">
                        <button className="text-white hover:text-slate-200 p-1.5 rounded-full hover:bg-white/10 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                          </svg>
                        </button>
                        <button onClick={toggleFullscreen} className="text-white hover:text-slate-200 p-1.5 rounded-full hover:bg-white/10 transition-colors">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9 9M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9 15M20.25 3.75v-4.5m0-4.5h-4.5m4.5 0L15 9m5.25 11.25v-4.5m0 4.5h-4.5m4.5 0-5.25-5.25" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Información y Texto de la Lección */}
              {activeLesson && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 flex flex-col gap-4 shadow-sm animate-fade-in">
                  <div className="text-sm text-slate-450 flex items-center gap-1">
                    <span>Introducción</span>
                    <span>/</span>
                    <span className="text-info-main font-medium">{activeLesson.Titulo}</span>
                  </div>
                  <h1 className="text-3xl font-bold text-neutral-900 border-b pb-4 leading-tight">
                    {activeLesson.Titulo}
                  </h1>
                  <div className="prose prose-slate max-w-none">
                    {renderMarkdown(activeLesson.Contenido)}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Footer de Navegación de Lecciones */}
          {!isGameActive && (
            <div className="flex flex-col sm:flex-row items-stretch justify-between gap-4 mt-4 border-t border-slate-200 pt-6">


              {/* Lección Anterior */}
              {prevLesson ? (
                <div
                  onClick={() => handleLessonSelect(prevLesson)}
                  className="bg-white hover:bg-slate-50 border border-slate-200 cursor-pointer flex gap-3 items-center p-4 rounded-xl shadow-sm transition-all flex-1 min-w-[280px]"
                >
                  <div className="text-neutral-500">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
                    </svg>
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-neutral-400 font-medium text-xs">Lección Anterior</span>
                    <span className="font-bold text-neutral-800 text-sm truncate">{prevLesson.Titulo}</span>
                  </div>
                </div>
              ) : (
                <div className="flex-1 min-w-[280px] opacity-0 pointer-events-none" />
              )}

              {/* Siguiente Lección */}
              {nextLesson ? (
                (() => {
                  const isNextLocked = nextLesson.id !== -1 && nextLesson.parentId !== undefined && !completedLessons.includes(nextLesson.parentId);
                  return (
                    <div
                      onClick={() => handleLessonSelect(nextLesson)}
                      className={`flex gap-3 items-center justify-between p-4 rounded-xl shadow-sm transition-all flex-1 min-w-[280px] ${
                        isNextLocked
                          ? "bg-slate-100 border-slate-200 cursor-not-allowed opacity-60"
                          : "bg-sky-50 hover:bg-sky-100/80 border border-sky-200 cursor-pointer"
                      }`}
                    >
                      <div className="flex flex-col min-w-0">
                        <span className={`${isNextLocked ? "text-slate-400" : "text-sky-600"} font-medium text-xs`}>
                          {isNextLocked ? "Lección Bloqueada 🔒" : "Siguiente Lección"}
                        </span>
                        <span className={`font-bold ${isNextLocked ? "text-slate-500" : "text-sky-850"} text-sm truncate`}>
                          {nextLesson.Titulo}
                        </span>
                      </div>
                      {!isNextLocked && (
                        <div className="text-sky-600">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
                          </svg>
                        </div>
                      )}
                    </div>
                  );
                })()
              ) : (
                <div className="flex-1 min-w-[280px] opacity-0 pointer-events-none" />
              )}

            </div>
          )}

          {/* Footer Logo */}
          <div className="flex justify-center pt-8 opacity-40 hover:opacity-80 transition-opacity">
            <img src="/img/Logo.png" alt="Seidor Analytics" className="h-9 object-contain" />
          </div>

        </div>
      </div>

      {/* Floating Notifications */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 bg-white border border-slate-200 rounded-2xl shadow-xl p-4 flex items-start gap-3 max-w-sm animate-slide-in font-sans">
          <div className={`p-2 rounded-xl text-white ${
            notification.type === "success" ? "bg-emerald-500" :
            notification.type === "warning" ? "bg-amber-500" :
            notification.type === "error" ? "bg-rose-500" : "bg-sky-500"
          }`}>
            {notification.type === "success" ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
            ) : notification.type === "warning" ? (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            )}
          </div>
          <div className="flex-1 flex flex-col gap-0.5">
            <span className="font-extrabold text-slate-800 text-sm">{notification.title}</span>
            <span className="text-slate-500 text-xs">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-600 transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Shop Modal */}
      {isPurchaseModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-6 md:p-8 max-w-md w-full flex flex-col gap-6 relative animate-scale-up font-sans">
            <button 
              onClick={() => setIsPurchaseModalOpen(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            
            <div className="flex flex-col gap-1 text-center items-center">
              <div className="bg-rose-50 p-3 rounded-full text-rose-500 mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-8 h-8 animate-pulse">
                  <path d="m11.645 20.91l-.007-.003c-.022-.012-.045-.025-.07-.04a22.078 22.078 0 0 1-2.983-2.244C5.98 16.205 3.75 13.06 3.75 9.75c0-2.792 2.208-5 5-5c1.513 0 2.87.665 3.75 1.764c.88-1.099 2.237-1.764 3.75-1.764c2.792 0 5 2.208 5 5c0 3.31-2.23 6.456-4.832 8.874a22.08 22.08 0 0 1-2.982 2.244c-.026.015-.049.028-.07.04c0 0-.012.005-.035.014c-.01.004-.02.008-.035.014c-.015.006-.03.011-.05.018c-.03.009-.074.02-.12.02c-.046 0-.09-.011-.12-.02c-.02-.007-.035-.012-.05-.018a1.36 1.36 0 0 1-.07-.028Z" />
                </svg>
              </div>
              <h3 className="text-xl font-black text-slate-800">Tienda de Vidas</h3>
              <p className="text-slate-500 text-xs">Recupera vidas para continuar completando tus actividades.</p>
            </div>
            
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex justify-around items-center">
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Tus Vidas</span>
                <span className="text-2xl font-black text-rose-600 flex items-center gap-1">
                  {sectionHearts} <span className="text-sm font-medium text-slate-400">/ 5</span>
                </span>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div className="flex flex-col items-center">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Tus Bolts</span>
                <span className="text-2xl font-black text-amber-500 flex items-center gap-1">
                  {xpBalance} ⚡
                </span>
              </div>
            </div>
            
            <div className="flex flex-col gap-3">
              <div className="border border-slate-150 hover:border-rose-200 rounded-2xl p-4 flex items-center justify-between gap-4 transition-all bg-white hover:bg-rose-50/10">
                <div className="flex flex-col gap-0.5">
                  <span className="font-extrabold text-slate-800 text-sm">Paquete de 3 Corazones</span>
                  <span className="text-slate-500 text-xs">Cuesta 15 Bolts (5 Bolts por vida)</span>
                </div>
                <Button 
                  variant="warning"
                  onClick={() => {
                    if (xpBalance < 15) {
                      showNotification("error", "No tienes suficientes Bolts", "Necesitas al menos 15 Bolts para comprar el paquete de 3 vidas.");
                      return;
                    }
                    const sId = activeLesson ? (activeLesson.parentId ?? activeLesson.id) : 0;
                    const uId = user?.id || 'guest';
                    const key = `lives_section_${uId}_${sId}`;
                    const data = loadSectionHearts(sId, uId);
                    
                    const newHearts = Math.min(5, data.hearts + 3);
                    const newXp = xpBalance - 15;
                    
                    data.hearts = newHearts;
                    localStorage.setItem(key, JSON.stringify(data));
                    setSectionHearts(newHearts);
                    
                    setXpBalance(newXp);
                    saveXpBalance(uId, newXp);
                    
                    showNotification("success", "¡Compra exitosa!", `Has comprado 3 vidas. (Vidas: ${newHearts}/5)`);
                    setIsPurchaseModalOpen(false);
                  }}
                  disabled={xpBalance < 15 || sectionHearts >= 5}
                  className="font-bold text-xs bg-amber-500 hover:bg-amber-600 border-amber-600 text-white"
                >
                  {sectionHearts >= 5 ? "Lleno" : "15 ⚡"}
                </Button>
              </div>
            </div>
            
            <Button 
              variant="ghost" 
              onClick={() => setIsPurchaseModalOpen(false)}
              className="font-bold text-sm text-slate-500 border-slate-200 mt-2"
            >
              Cerrar
            </Button>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes scaleUp {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes slideIn {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-fade-in {
          animation: fadeIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-scale-up {
          animation: scaleUp 0.3s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        .animate-slide-in {
          animation: slideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />
    </div>
  );
}
