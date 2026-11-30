import React, { useEffect, useRef, useState } from "react";
import { Button } from "caralstable";

export interface Lesson {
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

export interface JourneyProps {
  lessons: Lesson[];
  completedLessons: string[]; // lesson documentIds
  onSelectLesson: (lesson: Lesson) => void;
  mapUrl?: string;
  courseTitle: string;
  courseDescription?: string;
  compact?: boolean;
}

// Process parent-child hierarchy and flatten into DFS order
export const buildLessonsTree = (raw: Lesson[]): Lesson[] => {
  if (raw.length === 0) return [];

  // Map of all lessons by ID for quick lookup
  const lessonMap = new Map<number, Lesson>();
  raw.forEach((l) => lessonMap.set(l.id, l));

  // Map of parentId -> children[]
  const parentToChildren = new Map<number, Lesson[]>();
  const rootLessons: Lesson[] = [];

  raw.forEach((l) => {
    const parentId = l.leccione?.id;
    if (parentId && lessonMap.has(parentId)) {
      if (!parentToChildren.has(parentId)) {
        parentToChildren.set(parentId, []);
      }
      parentToChildren.get(parentId)!.push(l);
    } else {
      rootLessons.push(l);
    }
  });

  const compareLessons = (a: Lesson, b: Lesson): number => {
    const hasOrderA = a.Order !== undefined && a.Order !== null;
    const hasOrderB = b.Order !== undefined && b.Order !== null;
    
    if (hasOrderA && hasOrderB) {
      if (a.Order !== b.Order) {
        return a.Order! - b.Order!;
      }
    }
    return (a.Titulo ?? "").localeCompare(b.Titulo ?? "", undefined, { sensitivity: "base", numeric: true });
  };

  // Sort root lessons by Order / alphabetically
  rootLessons.sort(compareLessons);

  // Sort children lists by Order / alphabetically
  parentToChildren.forEach((children) => {
    children.sort(compareLessons);
  });

  const flatOrdered: Lesson[] = [];

  const traverse = (lesson: Lesson, depth: number) => {
    const children = parentToChildren.get(lesson.id) || [];
    const isParent = children.length > 0;

    flatOrdered.push({
      ...lesson,
      depth,
      parentId: lesson.leccione?.id,
      isParent,
    });

    children.forEach((child) => {
      traverse(child, depth + 1);
    });
  };

  rootLessons.forEach((root) => {
    traverse(root, 0);
  });

  return flatOrdered;
};

export default function Journey({
  lessons,
  completedLessons,
  onSelectLesson,
  mapUrl,
  courseTitle,
  courseDescription,
  compact = false,
}: JourneyProps) {
  const [pathD, setPathD] = useState<string>("");
  const [activeTooltipId, setActiveTooltipId] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  // Filter out the virtual introduction lesson (-1) to draw the learning journey
  const pathLessons = lessons.filter((l) => l.id !== -1);

  // Identify the current active step (first unlocked lesson that is not completed)
  const currentActiveLesson = pathLessons.find((l, idx) => {
    const isLocked = idx > 0 && !completedLessons.includes(pathLessons[idx - 1].documentId);
    const isCompleted = completedLessons.includes(l.documentId);
    return !isLocked && !isCompleted;
  }) || pathLessons[0];

  useEffect(() => {
    const updatePath = () => {
      const container = containerRef.current;
      if (!container) return;

      const nodes = container.querySelectorAll("[data-node-index]");
      if (nodes.length === 0) return;

      const points: { x: number; y: number }[] = [];
      const containerRect = container.getBoundingClientRect();

      nodes.forEach((node) => {
        const rect = node.getBoundingClientRect();
        // Calculate node center coordinates relative to the container
        const x = rect.left + rect.width / 2 - containerRect.left;
        const y = rect.top + rect.height / 2 - containerRect.top;
        points.push({ x, y });
      });

      if (points.length > 1) {
        let d = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length; i++) {
          const p0 = points[i - 1];
          const p1 = points[i];
          // Use cubic bezier curves to form a smooth serpentine S-curve
          const cpY1 = p0.y + (p1.y - p0.y) / 2;
          const cpY2 = cpY1;
          d += ` C ${p0.x} ${cpY1}, ${p1.x} ${cpY2}, ${p1.x} ${p1.y}`;
        }
        setPathD(d);
      }
    };

    // Calculate once DOM is rendered
    const timer = setTimeout(updatePath, 250);

    // Observe size changes to keep the connection line perfectly aligned
    const resizeObserver = new ResizeObserver(() => {
      updatePath();
    });
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }

    // Recalculate on image load to handle late reflows
    window.addEventListener("load", updatePath);

    return () => {
      clearTimeout(timer);
      resizeObserver.disconnect();
      window.removeEventListener("load", updatePath);
    };
  }, [lessons]);

  // Close tooltip when clicking outside
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        activeTooltipId !== null &&
        tooltipRef.current &&
        !tooltipRef.current.contains(e.target as Node)
      ) {
        // Only close if we clicked outside the active node too
        const clickedNode = (e.target as HTMLElement).closest("[data-node-id]");
        if (!clickedNode) {
          setActiveTooltipId(null);
        }
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [activeTooltipId]);

  // Custom styling for premium tech grid or background image
  const containerStyle: React.CSSProperties = mapUrl
    ? {
        backgroundImage: `linear-gradient(rgba(11, 19, 41, 0.5), rgba(11, 19, 41, 0.7)), url(${mapUrl})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : {
        backgroundColor: "#07122a",
        backgroundImage: `
          radial-gradient(circle at 10% 20%, rgba(14, 165, 233, 0.15) 0%, transparent 45%),
          radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 45%),
          linear-gradient(rgba(255, 255, 255, 0.02) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 255, 255, 0.02) 1px, transparent 1px)
        `,
        backgroundSize: "100% 100%, 100% 100%, 40px 40px, 40px 40px",
      };

  // Compute layout dimensions dynamically based on mode
  const xOffsetMax = compact ? 20 : 35;
  const nodeWidth = compact ? "w-20" : "w-28";
  const nodeHeight = compact ? "h-14" : "h-20";
  const innerCircleSize = compact ? "w-8 h-8" : "w-10 h-10";

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto font-sans">
      {/* Intro Hero Header (Omitted in compact mode) */}
      {!compact && (
        <div className="bg-white border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col gap-3 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-info-main uppercase tracking-wider">
            <span>Mapa de Aprendizaje</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-350" />
            <span>{pathLessons.length} Lecciones</span>
          </div>
          <h1 className="text-3xl font-black text-neutral-900 leading-tight">
            {courseTitle}
          </h1>
          {courseDescription && (
            <p className="text-slate-600 text-sm leading-relaxed max-w-3xl">
              {courseDescription}
            </p>
          )}
        </div>
      )}

      {/* Serpent Learning Path */}
      <div
        ref={containerRef}
        className={`relative w-full overflow-hidden rounded-3xl border border-slate-200/50 shadow-xl flex flex-col items-center transition-all duration-300 ${
          compact ? "gap-6 py-12 px-4 min-h-[500px]" : "gap-10 py-24 px-8 min-h-[700px]"
        }`}
        style={containerStyle}
      >
        {/* SVG Bezier path linking the nodes */}
        {pathD && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
            {/* Background path line */}
            <path
              d={pathD}
              fill="none"
              stroke="rgba(255, 255, 255, 0.08)"
              strokeWidth="8"
              strokeLinecap="round"
            />
            {/* Foreground animated path line */}
            <path
              d={pathD}
              fill="none"
              stroke="url(#journeyGradient)"
              strokeWidth="4"
              strokeLinecap="round"
              className="journey-path-animate"
            />
            {/* Gradient definition */}
            <defs>
              <linearGradient id="journeyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0ea5e9" />
                <stop offset="50%" stopColor="#10b981" />
                <stop offset="100%" stopColor="#6366f1" />
              </linearGradient>
            </defs>
          </svg>
        )}

        {/* Learning Path Nodes */}
        {pathLessons.map((node, idx) => {
          // Serpentine horizontal offset - exactly one full S period every 8 steps
          const angle = (idx * Math.PI) / 4;
          const xOffset = Math.sin(angle) * xOffsetMax;

          const isCompleted = completedLessons.includes(node.documentId);
          const isLocked = idx > 0 && !completedLessons.includes(pathLessons[idx - 1].documentId);
          const isActive = node.id === currentActiveLesson?.id;
          const isParent = node.isParent;

          // Determine activities inside the lesson
          let activityType = "Lectura";
          if (node.Juego && node.Juego.length > 0) {
            activityType = "Actividad Interactiva";
          } else if (node.Video) {
            activityType = "Video Tutorial";
          } else if (node.id === -2) {
            activityType = "Certificado";
          }

          // Custom badge configurations for node indicators
          const innerCircleClass = isCompleted
            ? "bg-emerald-600/30 text-white border border-emerald-400/20"
            : isLocked
            ? "bg-slate-900/40 text-slate-500 border border-slate-750"
            : isActive
            ? "bg-sky-600/40 text-white border border-sky-400/35 animate-pulse"
            : "bg-white text-slate-800 shadow-sm border border-slate-200/50";

          return (
            <div
              key={node.id}
              data-node-index={idx}
              data-node-id={node.id}
              className={`relative flex flex-col items-center z-10 select-none ${
                compact ? "pb-3" : "pb-4"
              }`}
              style={{
                transform: `translateX(${xOffset}%)`,
              }}
            >
              {/* Isometric 3D Stepping Stone Button Container */}
              <button
                onClick={() =>
                  setActiveTooltipId(activeTooltipId === node.id ? null : node.id)
                }
                className={`relative transition-all duration-300 transform active:scale-95 group focus:outline-none flex items-center justify-center ${nodeWidth} ${nodeHeight}`}
              >
                {/* Active Outline Ping (Rotated isometrically) */}
                {isActive && (
                  <div
                    className="absolute inset-0 rounded-2xl border-2 border-sky-400 animate-ping opacity-60 pointer-events-none"
                    style={{
                      transform: "rotateX(60deg) rotateZ(-45deg)",
                    }}
                  />
                )}

                {/* 3D Extrusion Layer (Thickness depth) */}
                <div
                  className={`absolute inset-0 rounded-2xl transition-all duration-300 ${
                    isCompleted
                      ? `bg-emerald-700 ${compact ? "border-b-[4px]" : "border-b-[6px]"} border-emerald-800`
                      : isLocked
                      ? `bg-slate-900/80 ${compact ? "border-b-[4px]" : "border-b-[6px]"} border-slate-950`
                      : isActive
                      ? `bg-sky-700 ${compact ? "border-b-[4px]" : "border-b-[6px]"} border-sky-850 shadow-[0_12px_28px_rgba(14,165,233,0.4)]`
                      : `bg-slate-500 ${compact ? "border-b-[4px]" : "border-b-[6px]"} border-slate-600`
                  }`}
                  style={{
                    transform: `translateY(${compact ? "6px" : "10px"}) rotateX(60deg) rotateZ(-45deg)`,
                  }}
                />

                {/* Top Isometric Face Layer */}
                <div
                  className={`absolute inset-0 rounded-2xl border transition-all duration-300 ${
                    isCompleted
                      ? "bg-emerald-500 border-emerald-450"
                      : isLocked
                      ? "bg-slate-800 border-slate-700 opacity-60"
                      : isActive
                      ? "bg-sky-500 border-sky-400"
                      : "bg-slate-100 border-slate-250 group-hover:bg-slate-50"
                  }`}
                  style={{
                    transform: "rotateX(60deg) rotateZ(-45deg)",
                  }}
                />

                {/* Upright Icon/Text Layer (Not rotated, sits flat on top of the tile) */}
                <div className={`absolute inset-0 flex items-center justify-center ${compact ? "pb-1.5" : "pb-2.5"} pointer-events-none z-20`}>
                  <div
                    className={`flex items-center justify-center rounded-full transition-all duration-300 ${innerCircleSize} ${innerCircleClass}`}
                  >
                    {isCompleted ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={4}
                        stroke="currentColor"
                        className={compact ? "w-4.5 h-4.5 text-white" : "w-5.5 h-5.5 text-white"}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m4.5 12.75 6 6 9-13.5"
                        />
                      </svg>
                    ) : isLocked ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2.5}
                        stroke="currentColor"
                        className={compact ? "w-3.5 h-3.5" : "w-4.5 h-4.5"}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                        />
                      </svg>
                    ) : (
                      <span className={`font-black leading-none ${compact ? "text-xs" : "text-base"}`}>
                        {isParent ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className={compact ? "w-4.5 h-4.5" : "w-5.5 h-5.5"}
                          >
                            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                          </svg>
                        ) : node.id === -2 ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className={compact ? "w-4.5 h-4.5" : "w-5.5 h-5.5"}
                          >
                            <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12Zm13.36-1.814a.75.75 0 1 0-1.22-.872l-3.236 4.53L9.53 11.22a.75.75 0 0 0-1.06 1.06l2.25 2.25a.75.75 0 0 0 1.14-.094l4.5-6.25Z" clipRule="evenodd" />
                            <path d="M12 1.5a.75.75 0 0 1 .75.75V4.5a.75.75 0 0 1-1.5 0V2.25A.75.75 0 0 1 12 1.5ZM5.25 4.5A.75.75 0 0 1 4.5 5.25v2.25a.75.75 0 0 1-1.5 0V5.25A2.25 2.25 0 0 1 5.25 3h2.25a.75.75 0 0 1 0 1.5H5.25ZM19.5 4.5a.75.75 0 0 1-.75-.75h-2.25a.75.75 0 0 1 0-1.5h2.25A2.25 2.25 0 0 1 21 5.25v2.25a.75.75 0 0 1-1.5 0V5.25ZM3 19.5a.75.75 0 0 1 .75.75h2.25a.75.75 0 0 1 0 1.5H5.25A2.25 2.25 0 0 1 3 19.5v-2.25a.75.75 0 0 1 1.5 0v2.25ZM20.25 19.5a.75.75 0 0 1-.75.75h-2.25a.75.75 0 0 1 0 1.5h2.25a2.25 2.25 0 0 0 2.25-2.25v-2.25a.75.75 0 0 0-1.5 0v2.25Z" />
                          </svg>
                        ) : (
                          idx + 1
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Section Milestone Indicator Flag (Upright) */}
                {isParent && (
                  <span className={`absolute bg-indigo-600 text-white rounded-full font-black uppercase tracking-wider shadow-md z-30 pointer-events-none ${
                    compact ? "-top-1 -right-1 text-[7px] px-1 py-0.2" : "-top-1.5 -right-1.5 text-[9px] px-1.5 py-0.5 border border-indigo-400"
                  }`}>
                    Sección
                  </span>
                )}
              </button>

              {/* Node Title (Shows under the node, offset properly for 3D depth) */}
              <div className={`absolute top-full text-center pointer-events-none ${compact ? "mt-2 w-28" : "mt-4 w-36"}`}>
                <span
                  className={`leading-tight block truncate ${
                    compact
                      ? "text-[10px] font-semibold text-slate-350"
                      : "text-xs font-bold text-slate-300"
                  } ${
                    isActive
                      ? compact
                        ? "text-sky-350"
                        : "text-sky-350 text-[13px] drop-shadow-[0_2px_4px_rgba(14,165,233,0.4)]"
                      : isLocked
                      ? "text-slate-500"
                      : "text-slate-300"
                  }`}
                >
                  {node.Titulo}
                </span>
              </div>

              {/* Floating Tooltip Card */}
              {activeTooltipId === node.id && (
                <div
                  ref={tooltipRef}
                  className={`absolute bottom-full left-1/2 -translate-x-1/2 z-50 rounded-2xl border border-slate-100/10 shadow-2xl bg-white/95 backdrop-blur-md p-4 text-slate-800 flex flex-col gap-3 animate-scale-up ${
                    compact ? "w-60 mb-3" : "w-72 mb-5"
                  }`}
                >
                  {/* Tooltip Header */}
                  <div className="flex justify-between items-start">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full border ${
                        isCompleted
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : isLocked
                          ? "bg-slate-100 border-slate-200 text-slate-500"
                          : "bg-sky-50 border-sky-200 text-sky-700 animate-pulse"
                      }`}
                    >
                      {isCompleted
                        ? "Completada"
                        : isLocked
                        ? "Bloqueada"
                        : "Disponible"}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">
                      {activityType}
                    </span>
                  </div>

                  {/* Tooltip Title & Description */}
                  <div className="flex flex-col gap-0.5">
                    <h3 className="font-extrabold text-sm text-neutral-900 leading-snug">
                      {node.Titulo}
                    </h3>
                    {node.Descripcion && (
                      <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-3">
                        {node.Descripcion}
                      </p>
                    )}
                  </div>

                  {/* Action Button */}
                  {!isLocked ? (
                    <Button
                      variant={isCompleted ? "ghost" : "info"}
                      size="sm"
                      onClick={() => {
                        setActiveTooltipId(null);
                        onSelectLesson(node);
                      }}
                      className="w-full font-bold text-xs rounded-xl shadow-sm"
                    >
                      {isCompleted ? "Repasar" : "Iniciar Lección"}
                    </Button>
                  ) : (
                    <div 
                      className={`text-[11px] font-semibold text-slate-400 bg-slate-50 border border-slate-150 p-2.5 rounded-xl flex items-center justify-center gap-1.5 ${node.id === -2 ? 'cursor-not-allowed hover:bg-slate-100 transition-colors' : ''}`}
                      onClick={node.id === -2 ? () => {
                        setActiveTooltipId(null);
                        onSelectLesson(node);
                      } : undefined}
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2.5}
                        stroke="currentColor"
                        className="w-3.5 h-3.5 text-slate-450"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
                        />
                      </svg>
                      <span>Completa el paso anterior para desbloquear</span>
                    </div>
                  )}

                  {/* Small triangular anchor for tooltip */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-white/95 filter drop-shadow-[0_2px_1px_rgba(0,0,0,0.05)]" />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Connection Path Styling */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes journey-flow {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: -20; }
        }
        .journey-path-animate {
          stroke-dasharray: 8, 8;
          animation: journey-flow 1.5s linear infinite;
        }
        @keyframes journey-pulse {
          0%, 100% {
            transform: scale(1);
            box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.4);
          }
          50% {
            transform: scale(1.05);
            box-shadow: 0 0 0 8px rgba(14, 165, 233, 0);
          }
        }
        .journey-node-active-pulse {
          animation: journey-pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
        .text-sky-350 {
          color: #38bdf8;
        }
        .line-clamp-3 {
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;  
          overflow: hidden;
        }
        .animate-scale-up {
          animation: scaleUp 0.2s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }
        @keyframes scaleUp {
          from {
            opacity: 0;
            transform: translate(-50%, 8px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0) scale(1);
          }
        }
        `,
      }} />
    </div>
  );
}
