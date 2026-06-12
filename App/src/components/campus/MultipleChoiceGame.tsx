"use client";

import React, { useState, useEffect } from "react";
import { Button } from "caralstable";

interface Option {
  texto: string;
  esCorrecta: boolean;
  icono?: string;
}

interface Question {
  pregunta: string;
  opciones: Option[];
}

interface MultipleChoiceGameProps {
  titulo: string;
  subtitulo?: string;
  preguntas: Question[];
  onComplete: () => void;
  onClose?: () => void;
}

const renderOptionIcon = (iconName?: string) => {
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

export default function MultipleChoiceGame({
  titulo,
  subtitulo,
  preguntas,
  onComplete,
  onClose,
}: MultipleChoiceGameProps) {
  // Game states
  const [activeQuestions, setActiveQuestions] = useState<Question[]>([]);
  const [failedQuestions, setFailedQuestions] = useState<Question[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);

  // Active question interaction states
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [isChecked, setIsChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Visual/Transition states
  const [shakeActive, setShakeActive] = useState(false);
  const [showReviewTransition, setShowReviewTransition] = useState(false);
  const [isReviewPhase, setIsReviewPhase] = useState(false);
  const [gameWon, setGameWon] = useState(false);
  const [countdown, setCountdown] = useState(3);

  // Initialize and reset game when incoming questions change
  useEffect(() => {
    if (preguntas && preguntas.length > 0) {
      setActiveQuestions(preguntas);
      setFailedQuestions([]);
      setCurrentIdx(0);
      setSelectedOptIdx(null);
      setIsChecked(false);
      setIsCorrect(null);
      setShakeActive(false);
      setShowReviewTransition(false);
      setIsReviewPhase(false);
      setGameWon(false);
    }
  }, [preguntas]);

  // Safety check
  if (!preguntas || preguntas.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm">
        <p className="text-neutral-500 italic">No hay preguntas cargadas en este juego.</p>
      </div>
    );
  }

  // Calculate progress percent based on the current active list
  const totalQuestions = activeQuestions.length;
  const progressPercent = totalQuestions > 0 ? (currentIdx / totalQuestions) * 100 : 0;

  const handleOptionSelect = (idx: number) => {
    // Prevent double clicking while animating/advancing or in transition phases
    if (isChecked || showReviewTransition || gameWon || totalQuestions === 0) return;

    setSelectedOptIdx(idx);
    setIsChecked(true);

    const question = activeQuestions[currentIdx];
    const correct = question.opciones[idx].esCorrecta;
    setIsCorrect(correct);

    // Track failures and transition flows
    let nextFailed = [...failedQuestions];
    if (!correct) {
      const alreadyAdded = failedQuestions.some(q => q.pregunta === question.pregunta);
      if (!alreadyAdded) {
        nextFailed.push(question);
        setFailedQuestions(nextFailed);
      }
      setShakeActive(true);
    }

    const isLastQuestion = currentIdx + 1 >= totalQuestions;

    // Wait a delay so user sees feedback, then advance
    setTimeout(() => {
      if (!correct) {
        setShakeActive(false);
      }

      if (isLastQuestion) {
        if (nextFailed.length > 0) {
          setShowReviewTransition(true);
        } else {
          setGameWon(true);
        }
      } else {
        setCurrentIdx(prev => prev + 1);
        setSelectedOptIdx(null);
        setIsChecked(false);
        setIsCorrect(null);
      }
    }, correct ? 300 : 800);
  };

  const startReview = () => {
    setActiveQuestions([...failedQuestions]);
    setFailedQuestions([]);
    setCurrentIdx(0);
    setSelectedOptIdx(null);
    setIsChecked(false);
    setIsCorrect(null);
    setIsReviewPhase(true);
    setShowReviewTransition(false);
  };

  // Automatically start review round after 3 seconds when transition screen is shown
  useEffect(() => {
    if (!showReviewTransition) {
      setCountdown(3);
      return;
    }

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          startReview();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showReviewTransition]);

  // 1. Show Game Won Screen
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
          <p className="text-neutral-500 text-sm md:text-base">Has respondido correctamente todas las preguntas de la actividad.</p>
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

  // 2. Show Review Transition Screen
  if (showReviewTransition) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in">
        <div className="h-24 w-24 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-12 h-12">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-extrabold text-neutral-900">¡Vamos a repasar tus errores!</h2>
          <p className="text-neutral-500 text-sm md:text-base">
            Repasemos las preguntas que respondiste de forma incorrecta para asegurar el aprendizaje.
          </p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3.5 flex items-center gap-3 w-full justify-center">
          <span className="font-bold text-amber-800 text-sm">
            Total a repasar: {failedQuestions.length} {failedQuestions.length === 1 ? "pregunta" : "preguntas"}
          </span>
        </div>
        <div className="flex items-center justify-center gap-2 text-slate-500 mt-2">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-amber-500"></div>
          <span className="text-sm font-semibold text-neutral-600">
            Iniciando repaso en {countdown} segundos...
          </span>
        </div>
      </div>
    );
  }

  // Safety fallback for empty activeQuestions
  if (totalQuestions === 0) {
    return null;
  }

  const currentQuestion = activeQuestions[currentIdx];

  return (
    <div className="flex flex-col gap-6 w-full max-w-4xl mx-auto my-4 font-sans select-none pb-12">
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
      <div className={`bg-gradient-to-r text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between ${isReviewPhase
        ? "from-amber-500 via-orange-500 to-amber-600"
        : "from-sky-500 via-blue-500 to-indigo-600"
        }`}>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-100">
            {isReviewPhase ? "Modo Repaso de Errores" : (subtitulo || "Actividad")}
          </span>
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{titulo}</h1>
        </div>
        <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
          {isReviewPhase ? (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-amber-100">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
            </svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-sky-100">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" />
            </svg>
          )}
        </div>
      </div>

      {/* Progress & Mascot Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6 animate-fade-in">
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
              className={`h-full transition-all duration-300 ease-out ${isReviewPhase ? "bg-amber-500" : "bg-emerald-500"
                }`}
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
          <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden border shrink-0 flex items-center justify-center shadow-inner ${isReviewPhase ? "bg-amber-50 border-amber-100" : "bg-sky-100 border-sky-200"
            }`}>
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
            <span className={`text-xs font-bold uppercase tracking-wider block mb-1 ${isReviewPhase ? "text-amber-600" : "text-sky-600"
              }`}>
              Tim Skills
            </span>
            <p className="text-neutral-800 font-semibold text-base md:text-lg leading-relaxed">
              {currentQuestion.pregunta}
            </p>
          </div>
        </div>
      </div>

      {/* Options Grid */}
      <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${shakeActive ? "animate-shake" : ""}`}>
        {currentQuestion.opciones.map((option, idx) => {
          const isSelected = selectedOptIdx === idx;
          const showAsIncorrect = isChecked && isSelected && !isCorrect;
          const showAsCorrect = isChecked && ((isSelected && isCorrect) || (option.esCorrecta && isSelected));

          return (
            <button
              key={idx}
              disabled={isChecked}
              onClick={() => handleOptionSelect(idx)}
              className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left cursor-pointer transition-all duration-200 select-none shadow-sm w-full ${showAsCorrect
                ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                : showAsIncorrect
                  ? "bg-rose-50 border-rose-500 text-rose-800"
                  : isSelected
                    ? "bg-sky-50 border-sky-500 text-sky-800 scale-[1.01]"
                    : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                }`}
            >
              {/* Option Icon Wrapper */}
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors shrink-0 ${showAsCorrect
                  ? "bg-emerald-500 text-white"
                  : showAsIncorrect
                    ? "bg-rose-500 text-white"
                    : isSelected
                      ? "bg-sky-500 text-white"
                      : "bg-slate-100 text-slate-500"
                  }`}
              >
                {renderOptionIcon(option.icono)}
              </div>
              <span className="font-semibold text-base flex-1 text-neutral-800">
                {option.texto}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
