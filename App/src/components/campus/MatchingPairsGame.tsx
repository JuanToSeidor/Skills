"use client";

import React, { useState, useEffect } from "react";
import { Button } from "caralstable";

interface Pareja {
  concepto: string;
  definicion: string;
  icono?: string;
}

interface MatchingPairsGameProps {
  titulo: string;
  subtitulo?: string;
  parejas: Pareja[];
  onComplete: () => void;
  onClose?: () => void;
}

interface CardItem {
  id: number; // original index in the parejas array
  text: string;
  icono?: string;
}

const renderConceptIcon = (iconName?: string) => {
  const name = iconName ? iconName.toLowerCase().trim() : "";
  switch (name) {
    case "workflow":
    case "workflows":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM18 9.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM6 14.25a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM6 12h8.25c.62 0 1.125.505 1.125 1.125v3.375M14.25 12V8.625c0-.62.505-1.125 1.125-1.125H15.75" />
        </svg>
      );
    case "job":
    case "jobs":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM6 9.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM18 9.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM6 18.75a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM12 12V9.75m0 0a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM12 9.75h3.75M12 9.75H8.25" />
        </svg>
      );
    case "node":
    case "nodos":
    case "nodo":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
        </svg>
      );
    case "connection":
    case "connections":
    case "conexion":
    case "conexiones":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.109A4.125 4.125 0 1 1 11.002 15c1.03 0 1.967.377 2.684 1M18 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM6 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
        </svg>
      );
    default:
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 21l8.982-8.997M17 3.5a2.5 2.5 0 1 1 3.5 3.5L8.25 19.75 3 21l1.25-5.25L17 3.5Z" />
        </svg>
      );
  }
};

// Helper to shuffle array
function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export default function MatchingPairsGame({
  titulo,
  subtitulo,
  parejas,
  onComplete,
  onClose,
}: MatchingPairsGameProps) {
  const [pool, setPool] = useState<number[]>([]); // list of indices of remaining pairs in queue
  const [activeConcepts, setActiveConcepts] = useState<(CardItem | null)[]>([]);
  const [activeDefinitions, setActiveDefinitions] = useState<(CardItem | null)[]>([]);

  // Selection states
  const [selectedConceptId, setSelectedConceptId] = useState<number | null>(null);
  const [selectedDefinitionId, setSelectedDefinitionId] = useState<number | null>(null);

  // Status/Animation states
  const [matchedIds, setMatchedIds] = useState<Set<number>>(new Set());
  const [fadingIds, setFadingIds] = useState<Set<number>>(new Set());
  const [wrongConceptId, setWrongConceptId] = useState<number | null>(null);
  const [wrongDefinitionId, setWrongDefinitionId] = useState<number | null>(null);
  const [successConceptId, setSuccessConceptId] = useState<number | null>(null);
  const [successDefinitionId, setSuccessDefinitionId] = useState<number | null>(null);

  const [gameWon, setGameWon] = useState(false);

  // Initialize Game
  useEffect(() => {
    if (!parejas || parejas.length === 0) return;

    // Create indices pool: [0, 1, 2, ..., n-1]
    const allIndices = parejas.map((_, idx) => idx);

    // Choose first 4 pairs (or fewer if parejas.length < 4)
    const initialCount = Math.min(4, parejas.length);
    const initialIndices = allIndices.slice(0, initialCount);
    const remainingIndices = allIndices.slice(initialCount);

    setPool(remainingIndices);
    setMatchedIds(new Set());
    setFadingIds(new Set());

    // Build initial active card arrays
    const initialConcepts: CardItem[] = initialIndices.map(idx => ({
      id: idx,
      text: parejas[idx].concepto,
      icono: parejas[idx].icono
    }));

    const initialDefinitions: CardItem[] = initialIndices.map(idx => ({
      id: idx,
      text: parejas[idx].definicion
    }));

    // Shuffle independently so they don't align row-by-row
    setActiveConcepts(shuffleArray(initialConcepts));
    setActiveDefinitions(shuffleArray(initialDefinitions));
  }, [parejas]);

  // Safety checks
  if (!parejas || parejas.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm">
        <p className="text-neutral-500 italic">No hay parejas cargadas en este juego.</p>
      </div>
    );
  }

  const progressPercent = (matchedIds.size / parejas.length) * 100;

  const handleConceptSelect = (id: number) => {
    // Prevent selection if animation is playing or card is already matched/fading
    if (wrongConceptId !== null || successConceptId !== null || fadingIds.has(id)) return;

    if (selectedConceptId === id) {
      setSelectedConceptId(null);
      return;
    }

    setSelectedConceptId(id);

    // If definition is already selected, verify match
    if (selectedDefinitionId !== null) {
      checkMatch(id, selectedDefinitionId);
    }
  };

  const handleDefinitionSelect = (id: number) => {
    // Prevent selection if animation is playing or card is already matched/fading
    if (wrongDefinitionId !== null || successDefinitionId !== null || fadingIds.has(id)) return;

    if (selectedDefinitionId === id) {
      setSelectedDefinitionId(null);
      return;
    }

    setSelectedDefinitionId(id);

    // If concept is already selected, verify match
    if (selectedConceptId !== null) {
      checkMatch(selectedConceptId, id);
    }
  };

  const checkMatch = (conceptId: number, defId: number) => {
    if (conceptId === defId) {
      // Correct Match!
      setSuccessConceptId(conceptId);
      setSuccessDefinitionId(defId);
      setSelectedConceptId(null);
      setSelectedDefinitionId(null);

      // Start fading transition
      setFadingIds(prev => {
        const next = new Set(prev);
        next.add(conceptId);
        return next;
      });

      setTimeout(() => {
        // Mark as matched
        setMatchedIds(prev => {
          const next = new Set(prev);
          next.add(conceptId);

          // Check if all pairs are matched
          if (next.size === parejas.length) {
            setGameWon(true);
          }
          return next;
        });

        // Refill empty slot from pool
        setPool(prevPool => {
          const nextPool = [...prevPool];
          const nextPairIdx = nextPool.shift(); // take first item from pool

          // Replace concept card in active list
          setActiveConcepts(prevConcepts =>
            prevConcepts.map(c => {
              if (c && c.id === conceptId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejas[nextPairIdx].concepto,
                    icono: parejas[nextPairIdx].icono
                  };
                }
                return null; // No more pairs left
              }
              return c;
            })
          );

          // Replace definition card in active list
          setActiveDefinitions(prevDefs =>
            prevDefs.map(d => {
              if (d && d.id === defId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejas[nextPairIdx].definicion
                  };
                }
                return null; // No more pairs left
              }
              return d;
            })
          );

          return nextPool;
        });

        // Clear animations and fading state
        setFadingIds(prev => {
          const next = new Set(prev);
          next.delete(conceptId);
          return next;
        });
        setSuccessConceptId(null);
        setSuccessDefinitionId(null);

      }, 400);
    } else {
      // Incorrect Match
      setWrongConceptId(conceptId);
      setWrongDefinitionId(defId);
      setSelectedConceptId(null);
      setSelectedDefinitionId(null);

      setTimeout(() => {
        setWrongConceptId(null);
        setWrongDefinitionId(null);
      }, 400);
    }
  };

  if (gameWon) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in">
        <div className="h-24 w-24 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-12 h-12">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-extrabold text-neutral-900">¡Juego Completado!</h2>
          <p className="text-neutral-500 text-sm md:text-base">Has emparejado todos los conceptos con sus definiciones correctamente.</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5 flex items-center gap-3 w-full justify-center">
          <div className="bg-amber-500 text-white rounded-lg p-1.5 flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path fillRule="evenodd" d="M14.615 1.595a.75.75 0 0 1 .359.852L12.982 9.75h7.268a.75.75 0 0 1 .548 1.262l-10.5 11.25a.75.75 0 0 1-1.272-.71l1.992-7.302H3.75a.75.75 0 0 1-.548-1.262l10.5-11.25a.75.75 0 0 1 .913-.143Z" clipRule="evenodd" />
            </svg>
          </div>
          <span className="font-bold text-amber-800 text-sm">¡Ganaste +10 Puntos de Energía (Bolts)!</span>
        </div>
        <div className="flex gap-3 w-full">
          <Button variant="info" className="flex-1 py-3 text-base font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all" onClick={onComplete}>
            Continuar Curso
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto my-4 font-sans select-none pb-24">
      {/* Inline animations styling */}
      <style dangerouslySetInnerHTML={{
        __html: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-6px); }
          40%, 80% { transform: translateX(6px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}} />

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-teal-500 via-emerald-500 to-cyan-600 text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between">
        <div className="flex flex-col gap-1">
          {subtitulo && <span className="text-xs font-semibold uppercase tracking-wider text-teal-100">{subtitulo}</span>}
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{titulo}</h1>
        </div>
        <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-teal-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
          </svg>
        </div>
      </div>

      {/* Progress & Mascot Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6">
        {/* Navigation & Progress Bar */}
        <div className="flex items-center gap-4 justify-between">
          {onClose && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
              </svg>
            </button>
          )}

          {/* Progress Bar */}
          <div className="flex-1 bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className="bg-emerald-500 h-full transition-all duration-300 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Static Hearts for UI representation */}
          <div className="flex items-center gap-1 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-100 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4.5 h-4.5 text-rose-500">
              <path d="M11.645 20.91l-.007-.003-.022-.012a15.247 15.247 0 01-.383-.218 25.18 25.18 0 01-4.244-3.17C4.688 15.36 2.25 12.174 2.25 8.25 2.25 5.322 4.714 3 7.688 3A5.5 5.5 0 0112 5.052 5.5 5.5 0 0116.313 3c2.973 0 5.437 2.322 5.437 5.25 0 3.925-2.438 7.111-4.739 9.256a25.175 25.175 0 01-4.244 3.17 15.247 15.247 0 01-.383.219l-.022.012-.007.004-.003.001a.752.752 0 01-.704 0l-.003-.001z" />
            </svg>
            <span className="text-xs font-bold text-rose-600">2</span>
          </div>
        </div>

        {/* Mascot & Speech bubble */}
        <div className="flex items-start gap-4 md:gap-6">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-teal-50 overflow-hidden border border-teal-100 shrink-0 flex items-center justify-center shadow-inner">
            <img
              src="/img/tim_skills.png"
              alt="Tim Skills"
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          </div>
          {/* Conversation Bubble */}
          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl rounded-tl-none p-4 md:p-5 relative">
            <div className="absolute top-[-1px] left-[-9px] w-0 h-0 border-t-[10px] border-t-slate-50 border-r-[10px] border-r-transparent border-l-[10px] border-l-transparent transform -scale-x-100" />
            <div className="absolute top-[-2px] left-[-10px] w-0 h-0 border-t-[11px] border-t-slate-200 border-r-[11px] border-r-transparent border-l-[11px] border-l-transparent transform -scale-x-100 z-[-1]" />
            <span className="text-xs font-bold text-teal-600 uppercase tracking-wider block mb-1">Tim Skills</span>
            <p className="text-neutral-800 font-semibold text-base md:text-lg leading-relaxed">
              Selecciona las parejas correspondientes. Asocia cada concepto de la izquierda con su definición de la derecha.
            </p>
          </div>
        </div>
      </div>

      {/* Game columns layout */}
      <div className="grid grid-cols-2 gap-6 md:gap-8">

        {/* Left Column: Concepts */}
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 text-center mb-1">Conceptos</h3>
          {activeConcepts.map((item, idx) => {
            if (!item) {
              return (
                <div
                  key={`concept-empty-${idx}`}
                  className="h-16 md:h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                />
              );
            }

            const isSelected = selectedConceptId === item.id;
            const isFading = fadingIds.has(item.id);
            const isWrong = wrongConceptId === item.id;
            const isSuccess = successConceptId === item.id;

            return (
              <button
                key={`concept-${item.id}`}
                onClick={() => handleConceptSelect(item.id)}
                disabled={isFading}
                className={`flex items-center gap-3 md:gap-4 p-3 md:p-4 h-16 md:h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 translate-x-4 pointer-events-none" : ""
                  } ${isSuccess
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                    : isWrong
                      ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                      : isSelected
                        ? "bg-sky-50 border-sky-500 text-sky-800 scale-[1.01] ring-2 ring-sky-200"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                  }`}
              >
                {/* Concept Icon Wrapper */}
                <div
                  className={`flex h-9 w-9 md:h-11 md:w-11 items-center justify-center rounded-xl transition-colors shrink-0 ${isSuccess
                    ? "bg-emerald-500 text-white"
                    : isWrong
                      ? "bg-rose-500 text-white"
                      : isSelected
                        ? "bg-sky-500 text-white"
                        : "bg-slate-100 text-slate-500"
                    }`}
                >
                  {renderConceptIcon(item.icono)}
                </div>
                <span className="font-bold text-sm md:text-base text-neutral-800 flex-1 truncate line-clamp-2 white-space-normal">
                  {item.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right Column: Definitions */}
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 text-center mb-1">Definiciones</h3>
          {activeDefinitions.map((item, idx) => {
            if (!item) {
              return (
                <div
                  key={`def-empty-${idx}`}
                  className="h-16 md:h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                />
              );
            }

            const isSelected = selectedDefinitionId === item.id;
            const isFading = fadingIds.has(item.id);
            const isWrong = wrongDefinitionId === item.id;
            const isSuccess = successDefinitionId === item.id;

            return (
              <button
                key={`def-${item.id}`}
                onClick={() => handleDefinitionSelect(item.id)}
                disabled={isFading}
                className={`flex items-center p-3 md:p-4 h-16 md:h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 -translate-x-4 pointer-events-none" : ""
                  } ${isSuccess
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                    : isWrong
                      ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                      : isSelected
                        ? "bg-sky-50 border-sky-500 text-sky-800 scale-[1.01] ring-2 ring-sky-200"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                  }`}
              >
                <span className="font-semibold text-xs md:text-sm text-neutral-700 leading-snug flex-1 overflow-hidden line-clamp-3">
                  {item.text}
                </span>
              </button>
            );
          })}
        </div>

      </div>
    </div>
  );
}
