"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "caralstable";
import GameSuccessScreen from "./GameSuccessScreen";

interface Option {
  texto: string;
  esCorrecta: boolean;
  icono?: string;
}

interface Question {
  pregunta: string;
  opciones: Option[];
}

interface TimeAttackGameProps {
  titulo: string;
  subtitulo?: string;
  tiempoSegundos?: number;
  preguntas: Question[];
  onComplete: () => void;
  onClose?: () => void;
  onDeductHeart?: () => void;
  /** Course rule: after a wrong answer, show the right one before moving on. */
  revealCorrectAnswer?: boolean;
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
    case "x":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      );
    case "check":
      return (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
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

export default function TimeAttackGame({
  titulo,
  subtitulo,
  tiempoSegundos = 60,
  preguntas,
  onComplete,
  onClose,
  onDeductHeart,
  revealCorrectAnswer = false,
}: TimeAttackGameProps) {
  const totalTime = tiempoSegundos;
  
  // Game state
  const [timeLeft, setTimeLeft] = useState(tiempoSegundos);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [errorCount, setErrorCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [timeOut, setTimeOut] = useState(false);

  // Stats for success screen
  const [gameStartTime, setGameStartTime] = useState<number>(Date.now());
  const [totalTimeSeconds, setTotalTimeSeconds] = useState<number>(0);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [resetTrigger, setResetTrigger] = useState(0);
 
   // Question interaction state
   const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
   const [isChecked, setIsChecked] = useState(false);
   const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
 
   // Visual/Animation state
   const [shakeActive, setShakeActive] = useState(false);
   const [timeDeductedActive, setTimeDeductedActive] = useState(false);
 
   // Refs for tracking timer callbacks
   const timerRef = useRef<NodeJS.Timeout | null>(null);
 
   // Initialize and Reset Game
  useEffect(() => {
    setTimeLeft(tiempoSegundos);
    setCurrentIdx(0);
    setCorrectCount(0);
    setErrorCount(0);
    setGameOver(false);
    setTimeOut(false);
    setSelectedOptIdx(null);
    setIsChecked(false);
    setIsCorrect(null);
    setShakeActive(false);
    setTimeDeductedActive(false);
    setGameStartTime(Date.now());
    setTotalTimeSeconds(0);
    setCurrentStreak(0);
    setMaxStreak(0);

    // Start countdown timer
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          setTotalTimeSeconds(tiempoSegundos);
          setGameOver(true);
          setTimeOut(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [preguntas, tiempoSegundos, resetTrigger]);

  // Safety check
  if (!preguntas || preguntas.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm">
        <p className="text-neutral-500 italic">No hay preguntas cargadas en este juego.</p>
      </div>
    );
  }

  const currentQuestion = preguntas[currentIdx];
  const progressPercent = (timeLeft / totalTime) * 100;

  const handleOptionSelect = (idx: number) => {
    if (isChecked || gameOver) return;

    setSelectedOptIdx(idx);
    setIsChecked(true);

    const correct = currentQuestion.opciones[idx].esCorrecta;
    setIsCorrect(correct);

    if (correct) {
      setCorrectCount((prev) => prev + 1);
      setCurrentStreak((prev) => {
        const next = prev + 1;
        setMaxStreak((max) => Math.max(max, next));
        return next;
      });
      setTimeout(() => {
        advanceQuestion();
      }, 400);
    } else {
      // Penalty: deduct 3 seconds
      setTimeLeft((prev) => Math.max(0, prev - 3));
      setShakeActive(true);
      setTimeDeductedActive(true);
      setCurrentStreak(0);

      const newErrors = errorCount + 1;
      setErrorCount(newErrors);

      if (newErrors % 3 === 0 && onDeductHeart) {
        onDeductHeart();
      }

      setTimeout(() => {
        setShakeActive(false);
        setTimeDeductedActive(false);
        advanceQuestion();
      }, revealCorrectAnswer ? 1500 : 600);
    }
  };

  const advanceQuestion = () => {
    if (currentIdx + 1 < preguntas.length) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptIdx(null);
      setIsChecked(false);
      setIsCorrect(null);
    } else {
      // Completed all questions successfully!
      if (timerRef.current) clearInterval(timerRef.current);
      setTotalTimeSeconds(Math.round((Date.now() - gameStartTime) / 1000));
      setGameOver(true);
    }
  };

  // Game Over Summary Screen
  if (gameOver) {
    return (
      <GameSuccessScreen
        xpEarned={10}
        maxStreak={maxStreak}
        totalTimeSeconds={totalTimeSeconds}
        onRepeat={() => {
          setResetTrigger((prev) => prev + 1);
        }}
        onComplete={onComplete}
      />
    );
  }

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
        @keyframes popUp {
          0% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.3) translateY(-10px); opacity: 1; color: #ef4444; }
          100% { transform: scale(1) translateY(0); opacity: 0; }
        }
        .animate-time-deduct {
          animation: popUp 0.6s ease-out forwards;
        }
      `}} />

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-red-500 via-orange-500 to-amber-600 text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between">
        <div className="flex flex-col gap-1">
          {subtitulo && <span className="text-xs font-semibold uppercase tracking-wider text-orange-100">{subtitulo}</span>}
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{titulo}</h1>
        </div>
        <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-orange-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
          </svg>
        </div>
      </div>

      {/* Progress & Mascot Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6 relative">
        
        {/* Penalty floating popup alert */}
        {timeDeductedActive && (
          <div className="absolute right-10 top-2 z-20 font-extrabold text-lg animate-time-deduct pointer-events-none">
            -3s
          </div>
        )}

        {/* Navigation & Progress Bar */}
        <div className="flex items-center gap-4 justify-between">
          {onClose && (
            <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 hover:bg-slate-50 rounded-lg">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
              </svg>
            </button>
          )}

          {/* Progress Bar (Remaining Time) */}
          <div className="flex-1 bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ease-out ${
                timeLeft < 15 ? "bg-red-500 animate-pulse" : "bg-orange-500"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Clock timer */}
          <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border shrink-0 font-mono font-bold text-sm transition-colors ${
            timeLeft < 15 
              ? "bg-red-50 border-red-200 text-red-600" 
              : "bg-orange-50 border-orange-200 text-orange-600"
          }`}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            <span>{timeLeft}s</span>
          </div>
        </div>

        {/* Mascot & Speech bubble */}
        <div className="flex items-start gap-4 md:gap-6">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-orange-50 overflow-hidden border border-orange-100 shrink-0 flex items-center justify-center shadow-inner">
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
            <span className="text-xs font-bold text-orange-600 uppercase tracking-wider block mb-1">Tim Skills</span>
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
          // Course rule: after a wrong answer, the right option(s) light up too.
          const isRevealed = revealCorrectAnswer && isChecked && isCorrect === false && !isSelected && Boolean(option.esCorrecta);

          return (
            <button
              key={idx}
              disabled={isChecked || gameOver}
              onClick={() => handleOptionSelect(idx)}
              className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left cursor-pointer transition-all duration-200 select-none shadow-sm w-full ${
                showAsCorrect || isRevealed
                  ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                  : showAsIncorrect
                    ? "bg-rose-50 border-rose-500 text-rose-800"
                    : isSelected
                      ? "bg-orange-50 border-orange-500 text-orange-850 scale-[1.01]"
                      : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
              }`}
            >
              {/* Option Icon and checkmark renderer */}
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors shrink-0 ${
                  showAsCorrect || isRevealed
                    ? "bg-emerald-500 text-white"
                    : showAsIncorrect
                      ? "bg-rose-500 text-white"
                      : isSelected
                        ? "bg-orange-500 text-white"
                        : "bg-slate-100 text-slate-500"
                }`}
              >
                {isChecked && isSelected ? (
                  isCorrect ? renderOptionIcon("check") : renderOptionIcon("x")
                ) : isRevealed ? (
                  renderOptionIcon("check")
                ) : (
                  renderOptionIcon(option.icono)
                )}
              </div>
              <span className="font-semibold text-base flex-1 text-neutral-850">
                {option.texto}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
