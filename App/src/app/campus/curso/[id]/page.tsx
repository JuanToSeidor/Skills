"use client";

import { backendUrl } from "@/lib/backendUrl";
import React, { use, useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Chip } from "caralstable";
import { useAuth } from "@/context/AuthContext";
import TimeAttackGame from "@/components/campus/TimeAttackGame";
import UnifiedGameSession from "@/components/campus/UnifiedGameSession";
import Journey, { buildLessonsTree } from "@/components/campus/Journey";
import { strapiApi, LivesState } from "@/lib/api";
import { mergeProgress, readCompletedLessons, readStudyTime, writeCompletedLessons, writeStudyTime } from "@/lib/progress";
import { DEFAULT_COURSE_RULES, resolveCourseRules, type CourseRules } from "@/lib/courseRules";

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
  /** Rules set in the course editor's General tab. */
  reglas: CourseRules;
  /** Brand (product) of the course, e.g. "Crestone"; null when it has none. */
  marca: string | null;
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

// A lesson with games can only be completed by winning them, not by finishing its theory.
const lessonHasGames = (lesson: Lesson | null | undefined): boolean =>
  Array.isArray(lesson?.Juego) && lesson.Juego.length > 0;


// Lives (per section) and Bolts live on the server: see strapiApi.getLives / loseLife /
// rechargeLives / buyLives. The page only mirrors the values the server returns.
const HEART_PACK_COST = 15;

interface MarkdownBlock {
  type: 'h1' | 'h2' | 'h3' | 'p' | 'ul' | 'ol' | 'blockquote' | 'code-block' | 'hr' | 'table' | 'callout';
  content: string[];
  lang?: string;
  calloutType?: 'note' | 'tip' | 'important' | 'warning' | 'caution';
}

const parseInlineMarkdown = (text: string): React.ReactNode[] => {
  if (!text) return [];

  const tokens: { type: string; content: string; url?: string }[] = [];
  let currentIndex = 0;

  const inlineRegex = /(\*\*([^*]+)\*\*)|(\*([^*]+)\*)|(`([^`]+)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let match;

  while ((match = inlineRegex.exec(text)) !== null) {
    const matchIndex = match.index;

    if (matchIndex > currentIndex) {
      tokens.push({ type: 'text', content: text.substring(currentIndex, matchIndex) });
    }

    if (match[1]) {
      tokens.push({ type: 'bold', content: match[2] });
    } else if (match[3]) {
      tokens.push({ type: 'italic', content: match[4] });
    } else if (match[5]) {
      tokens.push({ type: 'code', content: match[6] });
    } else if (match[7]) {
      tokens.push({ type: 'link', content: match[8], url: match[9] });
    }

    currentIndex = inlineRegex.lastIndex;
  }

  if (currentIndex < text.length) {
    tokens.push({ type: 'text', content: text.substring(currentIndex) });
  }

  return tokens.map((token, i) => {
    switch (token.type) {
      case 'bold':
        return <strong key={i} className="font-extrabold text-neutral-950">{token.content}</strong>;
      case 'italic':
        return <em key={i} className="italic text-neutral-850">{token.content}</em>;
      case 'code':
        return <code key={i} className="bg-slate-100 text-rose-600 px-1.5 py-0.5 rounded font-mono text-xs border border-slate-200/50">{token.content}</code>;
      case 'link':
        return (
          <a
            key={i}
            href={token.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-info-main hover:text-info-hover font-semibold underline decoration-2 underline-offset-2 transition-colors"
          >
            {token.content}
          </a>
        );
      default:
        return token.content;
    }
  });
};

const parseMarkdownBlocks = (text: string): MarkdownBlock[] => {
  if (!text) return [];
  const lines = text.split('\n');
  const blocks: MarkdownBlock[] = [];

  let currentBlock: MarkdownBlock | null = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code Block handler
    if (currentBlock && currentBlock.type === 'code-block') {
      if (trimmed.startsWith('```')) {
        blocks.push(currentBlock);
        currentBlock = null;
      } else {
        currentBlock.content.push(line);
      }
      continue;
    }

    if (trimmed.startsWith('```')) {
      if (currentBlock) {
        blocks.push(currentBlock);
      }
      const lang = trimmed.slice(3).trim();
      currentBlock = { type: 'code-block', content: [], lang };
      continue;
    }

    // Empty line
    if (!trimmed) {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      continue;
    }

    // Horizontal Rule
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      if (currentBlock) {
        blocks.push(currentBlock);
        currentBlock = null;
      }
      blocks.push({ type: 'hr', content: [] });
      continue;
    }

    // Headings
    if (trimmed.startsWith('# ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h1', content: [trimmed.slice(2)] });
      currentBlock = null;
      continue;
    }
    if (trimmed.startsWith('## ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h2', content: [trimmed.slice(3)] });
      currentBlock = null;
      continue;
    }
    if (trimmed.startsWith('### ')) {
      if (currentBlock) blocks.push(currentBlock);
      blocks.push({ type: 'h3', content: [trimmed.slice(4)] });
      currentBlock = null;
      continue;
    }

    // Blockquotes and Callouts
    if (trimmed.startsWith('>')) {
      const quoteLine = trimmed.slice(1).trim();

      // Check for GitHub-style Alerts/Callouts
      const alertMatch = quoteLine.match(/^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]/i);

      if (alertMatch) {
        if (currentBlock) blocks.push(currentBlock);
        const calloutType = alertMatch[1].toLowerCase() as any;
        const remainder = quoteLine.slice(alertMatch[0].length).trim();
        currentBlock = {
          type: 'callout',
          content: remainder ? [remainder] : [],
          calloutType
        };
        continue;
      }

      if (currentBlock && currentBlock.type === 'callout') {
        currentBlock.content.push(quoteLine);
        continue;
      }

      if (currentBlock && currentBlock.type === 'blockquote') {
        currentBlock.content.push(quoteLine);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'blockquote', content: [quoteLine] };
      }
      continue;
    }

    // Unordered Lists
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      const itemText = trimmed.slice(2);
      if (currentBlock && currentBlock.type === 'ul') {
        currentBlock.content.push(itemText);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'ul', content: [itemText] };
      }
      continue;
    }

    // Ordered Lists
    const olMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (olMatch) {
      const itemText = olMatch[2];
      if (currentBlock && currentBlock.type === 'ol') {
        currentBlock.content.push(itemText);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'ol', content: [itemText] };
      }
      continue;
    }

    // Tables
    if (trimmed.startsWith('|')) {
      if (currentBlock && currentBlock.type === 'table') {
        currentBlock.content.push(line);
      } else {
        if (currentBlock) blocks.push(currentBlock);
        currentBlock = { type: 'table', content: [line] };
      }
      continue;
    }

    // Paragraphs
    if (currentBlock && currentBlock.type === 'p') {
      currentBlock.content.push(line);
    } else {
      if (currentBlock) blocks.push(currentBlock);
      currentBlock = { type: 'p', content: [line] };
    }
  }

  if (currentBlock) {
    blocks.push(currentBlock);
  }

  return blocks;
};

export default function CoursePlayerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: courseIdStr } = use(params);
  const courseId = courseIdStr;

  const { token, user, syncExp } = useAuth();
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
  // Completed lessons, by lesson documentId (stable across re-publishing)
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [sidebarTab, setSidebarTab] = useState<"progreso" | "lista">("lista");
  const [showTrapModal, setShowTrapModal] = useState(false);
  const [showPunishment, setShowPunishment] = useState(false);
  const [showVideoEndScreen, setShowVideoEndScreen] = useState(false);
  const [nextLessonCountdown, setNextLessonCountdown] = useState<number | null>(null);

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
    const currentLessonId = activeLesson.documentId;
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

      // Read full studyTime map from localStorage to sync with backend
      const syncData = readStudyTime(uId);

      // Add current lesson time to sync map
      syncData[`lesson_${currentLessonId}`] = (syncData[`lesson_${currentLessonId}`] || 0) + timeSpentSec;
      syncData[`course_${currentCourseId}`] = (syncData[`course_${currentCourseId}`] || 0) + timeSpentSec;
      writeStudyTime(uId, syncData);

      // Read completed lessons to send full state to backend
      const completed = readCompletedLessons(uId);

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

        // Merge server progress with local entries not yet synced
        const completedLessonsDb = progress.completedLessons || [];
        const studyTimeDb = progress.studyTime || {};
        const merged = mergeProgress(
          { completedLessons: completedLessonsDb, studyTime: studyTimeDb },
          { completedLessons: readCompletedLessons(uId), studyTime: readStudyTime(uId) }
        );
        let mergedCompleted = merged.completedLessons;
        let mergedStudyTime = merged.studyTime;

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

        // If there were any differences, push merged back to backend. The server
        // validates the list and its answer becomes the source of truth.
        const hasCompletedDiff = mergedCompleted.length !== completedLessonsDb.length;
        const hasStudyTimeDiff = JSON.stringify(mergedStudyTime) !== JSON.stringify(studyTimeDb);
        if (hasCompletedDiff || hasStudyTimeDiff) {
          const updated = await strapiApi.updateProgress(token, mergedCompleted, mergedStudyTime);
          mergedCompleted = updated.completedLessons;
          mergedStudyTime = updated.studyTime;
          if (typeof updated.exp === 'number') syncExp(updated.exp);
        }

        setCompletedLessons(mergedCompleted);
        writeCompletedLessons(uId, mergedCompleted);
        writeStudyTime(uId, mergedStudyTime);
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

    const completedCourseLessons = courseLessons.filter(l => completedLessons.includes(l.documentId));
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

  // Get the parsed playable media and optional poster/background image from the active lesson
  const activeMedia = useMemo(() => {
    const defaultRes = { playableUrl: "", imageUrl: "", isAudio: false };
    if (!activeLesson || !activeLesson.Video) return defaultRes;

    const baseUrl = backendUrl();
    const media = activeLesson.Video;
    const mediaList = Array.isArray(media) ? media : [media];

    // Find the video file
    const videoFile = mediaList.find((item: any) => {
      const mime = item?.mime || "";
      const ext = (item?.ext || item?.url || "").toLowerCase();
      return mime.startsWith("video/") || ext.endsWith(".mp4") || ext.endsWith(".webm") || ext.endsWith(".mov");
    });

    // Find the audio file
    const audioFile = mediaList.find((item: any) => {
      const mime = item?.mime || "";
      const ext = (item?.ext || item?.url || "").toLowerCase();
      return mime.startsWith("audio/") || ext.endsWith(".mp3") || ext.endsWith(".wav") || ext.endsWith(".m4a") || ext.endsWith(".ogg");
    });

    // Find the image file
    const imageFile = mediaList.find((item: any) => {
      const mime = item?.mime || "";
      const ext = (item?.ext || item?.url || "").toLowerCase();
      return mime.startsWith("image/") || ext.endsWith(".png") || ext.endsWith(".jpg") || ext.endsWith(".jpeg") || ext.endsWith(".webp") || ext.endsWith(".gif");
    });

    let selectedPlayable = videoFile || audioFile;
    if (!selectedPlayable && mediaList.length > 0) {
      selectedPlayable = mediaList[0];
    }

    let playableUrl = "";
    let isAudio = false;
    if (selectedPlayable) {
      const url = selectedPlayable.url || "";
      playableUrl = url.startsWith("http") ? url : `${baseUrl}${url}`;
      const mime = selectedPlayable.mime || "";
      const ext = (selectedPlayable.ext || selectedPlayable.url || "").toLowerCase();
      isAudio = mime.startsWith("audio/") || ext.endsWith(".mp3") || ext.endsWith(".wav") || ext.endsWith(".m4a") || ext.endsWith(".ogg");
    }

    let imageUrl = "";
    if (imageFile) {
      const url = imageFile.url || "";
      imageUrl = url.startsWith("http") ? url : `${baseUrl}${url}`;
    }

    return { playableUrl, imageUrl, isAudio };
  }, [activeLesson]);

  const activeVideoUrl = activeMedia.playableUrl;

  // Reset play states and reload HTML5 video element when source URL changes
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
      setIsPlaying(false);
      setCurrentTime(0);
    }
  }, [activeVideoUrl]);

  // A section is a lesson's parent (or the lesson itself when it is top-level).
  // Lives are tracked per section, by documentId. Pseudo-lessons (id < 0) have none.
  const sectionDocIdOf = (lesson: Lesson | null | undefined): string | null => {
    if (!lesson || lesson.id < 0) return null;
    const parent = lesson.parentId !== undefined ? lessons.find((l) => l.id === lesson.parentId) : undefined;
    return (parent ?? lesson).documentId;
  };

  // Mirror the server's lives/Bolts state in the UI
  const applyLives = (state: LivesState) => {
    setSectionHearts(state.hearts);
    setFreeRechargesCount(state.freeRechargesToday);
    setXpBalance(state.bolts);
  };

  // Buy a pack of lives with Bolts (validated by the server)
  const buyHeartsForActiveSection = async (): Promise<boolean> => {
    const section = sectionDocIdOf(activeLesson);
    if (!token || !section) return false;
    if (xpBalance < HEART_PACK_COST) {
      showNotification("error", "No tienes suficientes Bolts", `Necesitas al menos ${HEART_PACK_COST} Bolts para comprar el paquete de 3 vidas.`);
      return false;
    }
    try {
      const state = await strapiApi.buyLives(token, section);
      applyLives(state);
      showNotification("success", "¡Compra exitosa!", `Has comprado ${state.heartPackSize} vidas por ${state.heartPackCost} Bolts. (Vidas: ${state.hearts}/${state.maxHearts})`);
      return true;
    } catch (err) {
      const e = err as Error & { state?: LivesState };
      if (e.state) applyLives(e.state);
      showNotification("error", "No se pudo completar la compra", e.message);
      return false;
    }
  };

  // Load lives & Bolts from the server and completed lessons on active lesson change
  useEffect(() => {
    if (!activeLesson) return;
    const uId = user?.id || 'guest';

    const section = sectionDocIdOf(activeLesson);
    if (token && section) {
      strapiApi.getLives(token, section)
        .then(applyLives)
        .catch((err) => console.error('Failed to load lives:', err));
    }

    // Load completed lessons list
    setCompletedLessons(readCompletedLessons(uId));

    // Reset override and lesson completion
    setShowTheoryOverride(false);
    setHasRechargedCurrentLesson(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson?.id, user?.id, token]);

  // Reset showTheoryOverride when lives become > 0
  useEffect(() => {
    if (sectionHearts > 0) {
      setShowTheoryOverride(false);
    }
  }, [sectionHearts]);

  // Mark lesson as completed
  const completeLesson = (lesson: Lesson) => {
    if (lesson.id === -1) return; // course intro pseudo-lesson
    const uId = user?.id || 'guest';
    const completed = readCompletedLessons(uId);

    if (!completed.includes(lesson.documentId)) {
      completed.push(lesson.documentId);
      writeCompletedLessons(uId, completed);
      setCompletedLessons(completed);

      showNotification("success", "¡Lección Completada!", `Has completado "${lesson.Titulo}". Sus lecciones hijas ahora están desbloqueadas.`);

      // Sync completed lessons to Strapi backend
      if (token && user?.id) {
        const syncData = readStudyTime(uId);
        // The server validates the lesson, grants XP for new completions and
        // returns the authoritative progress
        strapiApi.updateProgress(token, completed, syncData).then((res) => {
          if (typeof res.exp === 'number') syncExp(res.exp);
          if (typeof res.bolts === 'number') setXpBalance(res.bolts);
          if (res.boltsGained > 0) {
            showNotification("success", "¡Bolts Ganados!", `Has ganado ${res.boltsGained} Bolts y ${res.expGained} XP por completar "${lesson.Titulo}".`);
          }
          if (Array.isArray(res.completedLessons)) {
            writeCompletedLessons(uId, res.completedLessons);
            setCompletedLessons(res.completedLessons);
          }
        }).catch((err) => {
          console.error('Failed to sync progression to backend on completion:', err);
        });
      }
    }
  };

  // Theory finished (video ended / document read): free recharge (max 3/day).
  // Lessons WITH games are only completed by winning their games (handleGameComplete);
  // finishing the theory only completes lessons that have no games.
  const handleLessonCompletion = () => {
    if (!activeLesson || activeLesson.id === -1) return;

    // 1. Mark lesson as completed only if it has no games
    if (!lessonHasGames(activeLesson)) {
      completeLesson(activeLesson);
    }
    setHasRechargedCurrentLesson(true);

    // 2. Ask the server for a free recharge (it enforces "not full" and the daily limit)
    const section = sectionDocIdOf(activeLesson);
    if (!token || !section || sectionHearts >= 5) return;

    strapiApi.rechargeLives(token, section)
      .then((state) => {
        applyLives(state);
        if (state.recharged) {
          showNotification("success", "¡Vidas recargadas!", `Has recuperado tus ${state.maxHearts} vidas por completar la teoría de esta lección. (Recargas hoy: ${state.freeRechargesToday}/${state.maxFreeRecharges})`);
        } else if (state.reason === 'daily_limit') {
          showNotification("warning", "Límite alcanzado", `Has alcanzado el límite de ${state.maxFreeRecharges} recargas gratuitas por día para esta sección. Puedes comprar corazones con Bolts.`);
          // Back to the lockout screen, where lives can be bought
          if (state.hearts === 0) setShowTheoryOverride(false);
        }
      })
      .catch((err) => console.error('Failed to recharge lives:', err));
  };

  // Video completion listener
  const handleVideoEnded = () => {
    if (!hasRechargedCurrentLesson) {
      handleLessonCompletion();
    }
    // A lesson with games is not finished by watching the video: don't auto-advance.
    // Once the recharge arrives (sectionHearts > 0) the player goes back to the games.
    if (lessonHasGames(activeLesson)) {
      return;
    }
    setShowVideoEndScreen(true);
    setNextLessonCountdown(5);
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
    const section = sectionDocIdOf(activeLesson);
    if (!section || !token) return;

    // Optimistic update so the game reacts instantly; the server's answer wins.
    const newHearts = Math.max(0, sectionHearts - 1);
    setSectionHearts(newHearts);
    strapiApi.loseLife(token, section)
      .then(applyLives)
      .catch((err) => console.error('Failed to sync lost life:', err));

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
        const baseUrl = backendUrl();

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
            Video: courseData.Video,
            reglas: resolveCourseRules(courseData.Reglas),
            marca: courseData.marca?.Nombre || null,
          });
        }

        // 2. Fetch lessons linked to this course (populating Juego dynamic zone deeply)
        const lessonsRes = await fetch(`${baseUrl}/api/lecciones?filters[cursos][documentId][$eq]=${courseId}&populate[0]=leccione&populate[1]=cursos&populate[2]=Video&populate[3]=Juego&populate[4]=Juego.preguntas&populate[5]=Juego.preguntas.opciones&populate[6]=Juego.parejas&populate[7]=Juego.Audio`, {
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

        const virtualCert: Lesson = {
          id: -2,
          documentId: "certificado",
          Titulo: "Certificado de finalización",
          Descripcion: "Obtén tu certificado por completar el curso",
          Contenido: "# ¡Felicidades!\nHas completado todas las lecciones y actividades de este curso con éxito.\n\nDemostraste un gran compromiso y dedicación. Ahora puedes obtener tu certificado que avala los conocimientos adquiridos.",
        };

        const combined = [virtualIntro, ...sorted, virtualCert];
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
    const mainIndex = lessons.findIndex((l) => l.id === lesson.id);
    const prevLessonInMain = mainIndex > 0 ? lessons[mainIndex - 1] : null;
    const isLocked = mainIndex > 0 && prevLessonInMain !== null && prevLessonInMain.id !== -1 && !completedLessons.includes(prevLessonInMain.documentId);

    if (isLocked) {
      // Jumping to the certificate is a trap only when the course sanctions it (General tab rule).
      if (lesson.id === -2 && (course?.reglas ?? DEFAULT_COURSE_RULES).sancionarTrampa) {
        setShowTrapModal(true);
        return;
      }
      showNotification(
        "warning",
        "Lección Bloqueada",
        `Debes completar primero la lección "${prevLessonInMain?.Titulo || 'Anterior'}" para desbloquear esta.`
      );
      return;
    }
    setActiveLesson(lesson);
    setIsPlaying(false);
    setShowVideoEndScreen(false);
    setNextLessonCountdown(null);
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
    // Bolts and XP are granted by the server the first time the lesson is
    // completed (see completeLesson), not on replays.
    if (activeLesson) {
      completeLesson(activeLesson);
    }

    if (nextLesson) {
      handleLessonSelect(nextLesson);
    }
  };

  // Custom Markdown renderer
  const renderMarkdown = (text: string) => {
    if (!text) return null;
    const blocks = parseMarkdownBlocks(text);

    return blocks.map((block, index) => {
      switch (block.type) {
        case 'h1':
          return (
            <h1 key={index} className="text-3xl font-extrabold text-neutral-900 mt-8 mb-4 border-b pb-2 tracking-tight">
              {parseInlineMarkdown(block.content[0])}
            </h1>
          );
        case 'h2':
          return (
            <h2 key={index} className="text-2xl font-bold text-neutral-900 mt-6 mb-3 tracking-tight">
              {parseInlineMarkdown(block.content[0])}
            </h2>
          );
        case 'h3':
          return (
            <h3 key={index} className="text-xl font-bold text-neutral-900 mt-5 mb-2 tracking-tight">
              {parseInlineMarkdown(block.content[0])}
            </h3>
          );
        case 'p':
          return (
            <p key={index} className="text-neutral-750 leading-relaxed mb-4 text-base">
              {parseInlineMarkdown(block.content.join(' '))}
            </p>
          );
        case 'ul':
          return (
            <ul key={index} className="list-disc pl-6 mb-4 space-y-2 text-neutral-700">
              {block.content.map((item, idx) => (
                <li key={idx}>{parseInlineMarkdown(item)}</li>
              ))}
            </ul>
          );
        case 'ol':
          return (
            <ol key={index} className="list-decimal pl-6 mb-4 space-y-2 text-neutral-700">
              {block.content.map((item, idx) => (
                <li key={idx}>{parseInlineMarkdown(item)}</li>
              ))}
            </ol>
          );
        case 'hr':
          return <hr key={index} className="my-8 border-t border-slate-200" />;
        case 'blockquote':
          return (
            <blockquote key={index} className="border-l-4 border-slate-300 pl-4 py-1 italic my-4 text-neutral-600 bg-slate-50/50 rounded-r-lg">
              {block.content.map((c, idx) => (
                <p key={idx} className="mb-2 last:mb-0">{parseInlineMarkdown(c)}</p>
              ))}
            </blockquote>
          );
        case 'callout': {
          const calloutStyles = {
            note: {
              border: 'border-l-4 border-sky-500 bg-sky-50/50 text-sky-900',
              titleColor: 'text-sky-850',
              title: 'Nota',
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clipRule="evenodd" />
                </svg>
              )
            },
            tip: {
              border: 'border-l-4 border-emerald-500 bg-emerald-50/50 text-emerald-900',
              titleColor: 'text-emerald-850',
              title: 'Consejo',
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path d="M10 2a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 2zm0 15a.75.75 0 01.75.75v1.5a.75.75 0 01-1.5 0v-1.5A.75.75 0 0110 17zm5.657-12.657a.75.75 0 010 1.06l-1.06 1.061a.75.75 0 11-1.061-1.06l1.06-1.06a.75.75 0 011.06 0zm-9.193 9.193a.75.75 0 010 1.06l-1.06 1.06a.75.75 0 11-1.061-1.06l1.06-1.06a.75.75 0 011.06 0zm9.193 0a.75.75 0 011.06 0l1.06 1.06a.75.75 0 11-1.06 1.061l-1.06-1.06a.75.75 0 010-1.06zm-11.314-8.133a.75.75 0 011.06 0l1.06 1.06a.75.75 0 11-1.06 1.06l-1.06-1.06a.75.75 0 010-1.06zM10 6a4 4 0 100 8 4 4 0 000-8z" />
                </svg>
              )
            },
            important: {
              border: 'border-l-4 border-indigo-500 bg-indigo-50/50 text-indigo-900',
              titleColor: 'text-indigo-850',
              title: 'Importante',
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-8-5a.75.75 0 01.75.75v4.5a.75.75 0 01-1.5 0v-4.5A.75.75 0 0110 5zm0 10a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              )
            },
            warning: {
              border: 'border-l-4 border-amber-500 bg-amber-50/50 text-amber-900',
              titleColor: 'text-amber-850',
              title: 'Advertencia',
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
                </svg>
              )
            },
            caution: {
              border: 'border-l-4 border-rose-500 bg-rose-50/50 text-rose-900',
              titleColor: 'text-rose-850',
              title: 'Precaución',
              icon: (
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
                </svg>
              )
            }
          };

          const style = calloutStyles[block.calloutType || 'note'];
          return (
            <div key={index} className={`p-4 rounded-xl my-4 ${style.border} flex flex-col gap-1.5 shadow-sm`}>
              <div className={`flex items-center gap-2 font-extrabold text-sm ${style.titleColor}`}>
                {style.icon}
                <span>{style.title}</span>
              </div>
              <div className="text-sm leading-relaxed opacity-95">
                {block.content.map((c, idx) => (
                  <p key={idx} className="mb-1 last:mb-0">{parseInlineMarkdown(c)}</p>
                ))}
              </div>
            </div>
          );
        }
        case 'code-block':
          return (
            <div key={index} className="my-6 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-900 text-slate-100 font-mono text-sm">
              {block.lang && (
                <div className="bg-slate-800 px-4 py-1.5 text-xs font-semibold text-slate-400 border-b border-slate-700/60 flex items-center justify-between">
                  <span>{block.lang}</span>
                  <button
                    onClick={(e) => {
                      const btn = e.currentTarget;
                      navigator.clipboard.writeText(block.content.join('\n'));
                      btn.textContent = '¡Copiado!';
                      setTimeout(() => { btn.textContent = 'Copiar'; }, 2000);
                    }}
                    className="hover:text-slate-200 transition-colors text-[10px] uppercase font-bold"
                  >
                    Copiar
                  </button>
                </div>
              )}
              <pre className="p-4 overflow-x-auto leading-relaxed">
                <code>{block.content.join('\n')}</code>
              </pre>
            </div>
          );
        case 'table': {
          const rows = block.content.map((r) =>
            r
              .split('|')
              .map((cell) => cell.trim())
              .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
          );
          const headers = rows[0] || [];
          const bodyRows = rows.slice(2) || []; // Skip headers and separator

          return (
            <div key={index} className="my-6 overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    {headers.map((h, idx) => (
                      <th key={idx} className="px-4 py-3 text-left font-extrabold text-slate-700 tracking-wider">
                        {parseInlineMarkdown(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-slate-100">
                  {bodyRows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-slate-50/50 transition-colors">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-4 py-3 text-slate-650 font-medium whitespace-nowrap">
                          {parseInlineMarkdown(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        default:
          return null;
      }
    });
  };

  const LockoutView = () => {
    const buyHearts = () => {
      void buyHeartsForActiveSection();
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

  // Countdown logic for video end screen
  useEffect(() => {
    if (showVideoEndScreen && nextLessonCountdown !== null && nextLessonCountdown > 0) {
      const timer = setTimeout(() => {
        setNextLessonCountdown(prev => prev! - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (showVideoEndScreen && nextLessonCountdown === 0) {
      const mainIndex = lessons.findIndex((l) => l.id === activeLesson?.id);
      if (mainIndex !== -1 && mainIndex + 1 < lessons.length) {
        handleLessonSelect(lessons[mainIndex + 1]);
      } else {
        setShowVideoEndScreen(false);
      }
    }
  }, [showVideoEndScreen, nextLessonCountdown, lessons, activeLesson]);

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
      {showPunishment && (
        <div className="fixed inset-0 z-[100] bg-black flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-slate-900 rounded-3xl overflow-hidden border border-[#93d9b4] shadow-2xl shadow-[#93d9b4] flex flex-col items-center">
            <video src="/bug.mp4" autoPlay loop className="w-full h-auto object-cover max-h-[50vh]" />
            <div className="p-8 md:p-12 text-center flex flex-col items-center gap-6">
              <h2 className="text-3xl font-black text-rose-500 uppercase tracking-widest">Penalización</h2>
              <p className="text-xl text-slate-300 font-medium">
                Lo sentimos, no puedes hacer trampa en esta capacitación.
              </p>
              <p className="text-sm text-slate-500">
                Has perdido todas tus vidas, tu experiencia y tu progreso se ha reiniciado.
              </p>
              <Button
                variant="danger"
                className="mt-6 bg-rose-600 hover:bg-rose-700 text-white font-bold px-10 py-3 rounded-xl"
                onClick={() => {
                  const uId = user?.id || 'guest';
                  
                  // Filter out only the current course's lessons from completed
                  const currentCourseLessonIds = new Set(lessons.map(l => l.documentId));
                  const updatedCompleted = completedLessons.filter(id => !currentCourseLessonIds.has(id));

                  setCompletedLessons(updatedCompleted);
                  writeCompletedLessons(uId, updatedCompleted);
                  
                  // Clean up local storage for only this course
                  localStorage.removeItem(`course_progress_${uId}_${courseId}`);
                  localStorage.removeItem(`study_time_course_${uId}_${courseId}`);
                  
                  // Clean up sync data
                  const syncData = readStudyTime(uId);

                  lessons.forEach(l => {
                    localStorage.removeItem(`study_time_lesson_${uId}_${l.documentId}`);
                    delete syncData[`lesson_${l.documentId}`];
                  });
                  delete syncData[`course_${courseIdStr}`];
                  writeStudyTime(uId, syncData);

                  // Penalty applied by the server: course progress, its lives and Bolts reset
                  setXpBalance(0);
                  setSectionHearts(5);
                  if (token) {
                    strapiApi.resetCourse(token, courseIdStr)
                      .then((res) => {
                        setXpBalance(res.bolts);
                        writeCompletedLessons(uId, res.completedLessons);
                        setCompletedLessons(res.completedLessons);
                        writeStudyTime(uId, res.studyTime);
                      })
                      .catch(console.error);
                  }

                  setShowPunishment(false);
                  const firstLesson = lessons.find(l => l.id !== -1 && l.id !== -2) || lessons[0];
                  if (firstLesson) handleLessonSelect(firstLesson);
                }}
              >
                Volver
              </Button>
            </div>
          </div>
        </div>
      )}

      {showTrapModal && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white max-w-md w-full rounded-3xl p-8 text-center shadow-2xl flex flex-col items-center gap-6 animate-scale-up border border-slate-200">
            <div className="w-20 h-20 bg-amber-100 text-amber-500 rounded-full flex items-center justify-center shadow-inner">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h2 className="text-2xl font-black text-slate-800">¿Estás seguro?</h2>
            <p className="text-slate-600 font-medium">
              ¿Deseas saltar tu entrenamiento? Esto puede complicar tus conocimientos en la herramienta.
            </p>
            <div className="flex flex-col gap-3 w-full mt-2">
              <Button
                variant="default"
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 rounded-xl shadow-lg"
                onClick={() => setShowTrapModal(false)}
              >
                Regresar a mi lección
              </Button>
              <Button
                variant="ghost"
                className="w-full text-rose-500 hover:text-rose-600 hover:bg-rose-50 font-bold py-3 rounded-xl transition-colors"
                onClick={() => {
                  setShowTrapModal(false);
                  setShowPunishment(true);
                }}
              >
                Sí, quiero saltarme la capacitación
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 1. Sidebar Contenido Curso */}
      <div
        className={`bg-white border-r border-slate-200 flex flex-col h-full shrink-0 transition-all duration-300 overflow-hidden relative z-20 ${isSidebarOpen ? "w-[360px]" : "w-0 border-r-0"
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
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${sidebarTab === "lista"
              ? "bg-white text-info-main shadow-sm border border-slate-200/40"
              : "text-slate-500 hover:bg-slate-100 hover:text-slate-700"
              }`}
          >
            Lista
          </button>
          <button
            onClick={() => setSidebarTab("progreso")}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${sidebarTab === "progreso"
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
                    const isCompleted = lesson.id === -1 || completedLessons.includes(lesson.documentId);
                    const mainIndex = lessons.findIndex((l) => l.id === lesson.id);
                    const prevLessonInMain = mainIndex > 0 ? lessons[mainIndex - 1] : null;
                    const isLocked = mainIndex > 0 && prevLessonInMain !== null && prevLessonInMain.id !== -1 && !completedLessons.includes(prevLessonInMain.documentId);
                    const depth = lesson.depth || 0;
                    const numText = lessonNumberMap.get(lesson.id) || `${idx + 1}`;

                    return (
                      <div
                        key={lesson.id}
                        onClick={() => handleLessonSelect(lesson)}
                        style={{ paddingLeft: `${12 + depth * 16}px` }}
                        className={`flex items-center justify-between p-3 rounded-xl transition-all border relative ${isLocked
                          ? "bg-neutral-100 border-slate-100 text-neutral-600 cursor-not-allowed opacity-60 hover:bg-slate-50"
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
                            className={`flex h-6 w-6 items-center justify-center rounded-full border shrink-0 transition-all ${isCompleted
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
        <div className={`w-full mx-auto  ${activeLesson && activeGames.length > 0 && !showTheoryOverride
          ? ""
          : "max-w-5xl px-4 md:px-6 py-8 flex flex-col gap-8"
          }`}>

          {activeLesson && (activeTimeAttackGame || activeGames.length > 0) && sectionHearts === 0 && !showTheoryOverride ? (
            <LockoutView />
          ) : activeLesson && activeTimeAttackGame && !showTheoryOverride ? (
            <TimeAttackGame
              revealCorrectAnswer={course?.reglas.mostrarRespuestaCorrecta}
              titulo={activeTimeAttackGame.titulo}
              subtitulo={activeTimeAttackGame.subtitulo}
              tiempoSegundos={activeTimeAttackGame.tiempoSegundos}
              preguntas={activeTimeAttackGame.preguntas}
              onComplete={handleGameComplete}
              onDeductHeart={handleDeductHeart}
            />
          ) : activeLesson && activeGames.length > 0 && !showTheoryOverride ? (
            <UnifiedGameSession
              revealCorrectAnswer={course?.reglas.mostrarRespuestaCorrecta}
              marca={course?.marca}
              titulo={activeLesson.Titulo}
              juegos={activeGames}
              onComplete={handleGameComplete}
              onDeductHeart={handleDeductHeart}
            />
          ) : (
            <>
              {/* Video Player */}
              {activeLesson && activeVideoUrl && (
                <div
                  className="relative bg-black rounded-2xl overflow-hidden aspect-video shadow-2xl group border border-slate-850 animate-fade-in"
                  style={activeMedia.isAudio && activeMedia.imageUrl ? {
                    backgroundImage: `url(${activeMedia.imageUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                  } : {}}
                >
                  <video
                    ref={videoRef}
                    src={activeVideoUrl}
                    poster={activeMedia.imageUrl || undefined}
                    className="w-full h-full object-cover animate-fade-in"
                    onTimeUpdate={handleTimeUpdate}
                    onLoadedMetadata={handleLoadedMetadata}
                    onEnded={handleVideoEnded}
                    onClick={togglePlay}
                    playsInline
                  />

                  {showVideoEndScreen && (
                    <div className="absolute inset-0 z-20 pointer-events-none flex items-end justify-end p-6 md:p-8 animate-fade-in bg-black/60">
                      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 items-center pointer-events-auto">
                        <button
                          className="bg-white text-slate-800 text-sm md:text-base font-medium px-6 py-2.5 rounded-lg shadow-lg hover:bg-slate-100 transition-colors"
                          onClick={() => {
                            setShowVideoEndScreen(false);
                            setNextLessonCountdown(null);
                            document.getElementById('lesson-content')?.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          Ver descripion
                        </button>
                        
                        <button
                          className="relative overflow-hidden bg-[#5D5D5D] text-white text-sm md:text-base font-medium pl-3 pr-5 py-2.5 rounded-lg shadow-lg transition-transform hover:scale-105 flex items-center gap-3 backdrop-blur-sm border border-transparent"
                          onClick={() => {
                            const mainIndex = lessons.findIndex((l) => l.id === activeLesson?.id);
                            if (mainIndex !== -1 && mainIndex + 1 < lessons.length) {
                              handleLessonSelect(lessons[mainIndex + 1]);
                            } else {
                              setShowVideoEndScreen(false);
                            }
                          }}
                        >
                          {/* Progress bar background */}
                          <div 
                            className="absolute left-0 top-0 bottom-0 bg-[#06132b] transition-all duration-1000 ease-linear z-0" 
                            style={{ width: `${nextLessonCountdown !== null ? ((5 - nextLessonCountdown) / 5) * 100 : 0}%` }}
                          />
                          
                          {/* Content */}
                          <div className="relative z-10 flex items-center gap-2.5">
                            {nextLessonCountdown !== null && (
                              <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white text-slate-900 text-sm font-bold shadow-sm">
                                {nextLessonCountdown}
                              </div>
                            )}
                            <span className="tracking-wide">Sigueinte leccion</span>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Audio Badge Indicator */}
                  {activeMedia.isAudio && (
                    <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full flex items-center gap-2 text-white text-xs font-semibold z-10 shadow-sm border border-white/10 select-none">
                      <span className="relative flex h-2 w-2">
                        {isPlaying ? (
                          <>
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                          </>
                        ) : (
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-slate-400"></span>
                        )}
                      </span>
                      {isPlaying ? 'Reproduciendo audio' : 'Audio de la lección'}
                    </div>
                  )}

                  {/* Controles del Video */}
                  {!showVideoEndScreen && (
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
                  )}
                </div>
              )}

              {/* Información y Texto de la Lección */}
              {activeLesson && (
                <div id="lesson-content" className="bg-white border border-slate-200 rounded-2xl p-6 md:p-8 flex flex-col gap-4 shadow-sm animate-fade-in scroll-mt-24">
                  <div className="text-sm text-slate-450 flex items-center gap-1">
                    <span>{activeLesson.id === -2 ? "Finalización" : activeLesson.id === -1 ? "Introducción" : "Lección"}</span>
                    <span>/</span>
                    <span className="text-info-main font-medium">{activeLesson.Titulo}</span>
                  </div>
                  <h1 className="text-3xl font-bold text-neutral-900 border-b pb-4 leading-tight">
                    {activeLesson.Titulo}
                  </h1>
                  <div className="prose prose-slate max-w-none">
                    {renderMarkdown(activeLesson.Contenido)}
                  </div>

                  {activeLesson.id === -2 && (
                    <div className="mt-8 flex flex-col items-center gap-4 bg-emerald-50/50 p-6 md:p-10 rounded-3xl border border-emerald-100 shadow-sm">
                      <div className="h-20 w-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mb-2 shadow-inner">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 7.74-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5" />
                        </svg>
                      </div>
                      <h3 className="text-2xl font-black text-emerald-900 tracking-tight text-center">¡Tu certificado está listo!</h3>
                      <p className="text-emerald-700/80 text-center text-sm md:text-base max-w-lg leading-relaxed">
                        Has demostrado tu dominio completando exitosamente el curso <strong>{course.Titulo}</strong>. Descarga tu certificado y compártelo en tus redes profesionales.
                      </p>
                      <Button
                        variant="info"
                        className="bg-emerald-500 hover:bg-emerald-600 border-emerald-600 text-white font-extrabold px-8 py-3.5 mt-4 shadow-lg hover:shadow-emerald-500/30 transition-all hover:-translate-y-0.5 rounded-xl flex items-center gap-2"
                        onClick={() => router.push("/campus/certificados")}
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
                        </svg>
                        Ir a mis Certificados
                      </Button>
                    </div>
                  )}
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
                  const nextParentDocId = nextLesson.parentId !== undefined
                    ? lessons.find((l) => l.id === nextLesson.parentId)?.documentId
                    : undefined;
                  const isNextLocked = nextLesson.id !== -1 && nextParentDocId !== undefined && !completedLessons.includes(nextParentDocId);
                  return (
                    <div
                      onClick={() => handleLessonSelect(nextLesson)}
                      className={`flex gap-3 items-center justify-between p-4 rounded-xl shadow-sm transition-all flex-1 min-w-[280px] ${isNextLocked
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
          <div className={`p-2 rounded-xl text-white ${notification.type === "success" ? "bg-emerald-500" :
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
                  onClick={async () => {
                    if (await buyHeartsForActiveSection()) {
                      setIsPurchaseModalOpen(false);
                    }
                  }}
                  disabled={xpBalance < HEART_PACK_COST || sectionHearts >= 5}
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
