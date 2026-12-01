"use client";

import React, { useState, useEffect } from "react";
import { Button } from "caralstable";

interface Option {
  texto: string;
  encaje: number;
}

interface Question {
  frase: string;
  opciones: Option[];
}

interface FillBlanksGameProps {
  titulo: string;
  subtitulo?: string;
  preguntas: Question[];
  onComplete: () => void;
  onClose?: () => void;
  /** Brand of the course, named in the instructions; omitted when the course has none. */
  marca?: string | null;
}

// Helper to shuffle array
const shuffleArray = <T,>(arr: T[]): T[] => {
  const newArr = [...arr];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

// Parser for sentence placeholders like [1], [2], [3]
interface SentencePart {
  type: "text" | "blank";
  value?: string;
  index?: number;
}

const parseSentence = (frase: string): SentencePart[] => {
  const parts: SentencePart[] = [];
  const regex = /\[([1-3])\]/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(frase)) !== null) {
    const index = match.index;
    if (index > lastIndex) {
      parts.push({ type: "text", value: frase.substring(lastIndex, index) });
    }
    parts.push({ type: "blank", index: parseInt(match[1], 10) });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < frase.length) {
    parts.push({ type: "text", value: frase.substring(lastIndex) });
  }
  return parts;
};

export default function FillBlanksGame({
  titulo,
  subtitulo,
  preguntas,
  onComplete,
  onClose,
  marca = null,
}: FillBlanksGameProps) {
  // Game iteration states
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Current question states
  const [shuffledOptions, setShuffledOptions] = useState<Option[]>([]);
  const [placedWords, setPlacedWords] = useState<Record<number, Option | null>>({});
  const [activeSlot, setActiveSlot] = useState<number | null>(1);
  const [isChecked, setIsChecked] = useState(false);
  const [wrongSlots, setWrongSlots] = useState<Record<number, boolean>>({});
  
  // Animation states
  const [shakeActive, setShakeActive] = useState(false);

  // Review of errors queue
  const [failedQuestions, setFailedQuestions] = useState<Question[]>([]);
  const [isReviewPhase, setIsReviewPhase] = useState(false);
  const [reviewCountdown, setReviewCountdown] = useState<number | null>(null);

  // Initialize and load current question options
  useEffect(() => {
    if (preguntas && preguntas.length > 0 && currentIdx < preguntas.length) {
      const q = preguntas[currentIdx];
      setShuffledOptions(shuffleArray(q.opciones));
      setPlacedWords({});
      setIsChecked(false);
      setWrongSlots({});
      setShakeActive(false);

      // Find first blank slot to set as active
      const parts = parseSentence(q.frase);
      const firstBlank = parts.find((p) => p.type === "blank");
      if (firstBlank && firstBlank.index) {
        setActiveSlot(firstBlank.index);
      } else {
        setActiveSlot(null);
      }
    }
  }, [currentIdx, preguntas]);

  if (!preguntas || preguntas.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm">
        <p className="text-neutral-500 italic">No hay frases cargadas en este juego.</p>
      </div>
    );
  }

  const currentQuestion = preguntas[currentIdx];
  const sentenceParts = parseSentence(currentQuestion.frase);
  const totalSlotsCount = sentenceParts.filter((p) => p.type === "blank").length;

  // Determine if all blank slots are currently filled
  const getIsAllFilled = () => {
    const slots = sentenceParts.filter((p) => p.type === "blank");
    return slots.every((s) => s.index !== undefined && placedWords[s.index] !== undefined && placedWords[s.index] !== null);
  };

  const isAllFilled = getIsAllFilled();

  // Find the next empty slot index
  const getNextEmptySlot = (currentPlaced: Record<number, Option | null>) => {
    for (const part of sentenceParts) {
      if (part.type === "blank" && part.index !== undefined) {
        if (!currentPlaced[part.index]) {
          return part.index;
        }
      }
    }
    return null;
  };

  // Place word from pool
  const handlePlaceWord = (option: Option) => {
    if (isChecked || gameOver) return;

    // Check if word is already placed
    const isAlreadyUsed = Object.values(placedWords).some((w) => w && w.texto === option.texto);
    if (isAlreadyUsed) return;

    const newPlaced = { ...placedWords };
    let targetSlot = activeSlot;

    // If activeSlot is not empty or null, find first empty slot
    if (!targetSlot || newPlaced[targetSlot]) {
      targetSlot = getNextEmptySlot(newPlaced);
    }

    if (targetSlot !== null) {
      newPlaced[targetSlot] = option;
      setPlacedWords(newPlaced);

      // Focus the next empty slot
      const nextEmpty = getNextEmptySlot(newPlaced);
      setActiveSlot(nextEmpty);
    }
  };

  // Remove word from slot
  const handleRemoveWord = (slotIndex: number) => {
    if (isChecked || gameOver) return;

    const newPlaced = { ...placedWords };
    newPlaced[slotIndex] = null;
    setPlacedWords(newPlaced);

    // Set cleared slot as the active slot
    setActiveSlot(slotIndex);
  };

  // Check answers
  const handleCheck = () => {
    if (!isAllFilled || isChecked) return;

    setIsChecked(true);
    let allCorrect = true;
    const newWrongSlots: Record<number, boolean> = {};

    sentenceParts.forEach((part) => {
      if (part.type === "blank" && part.index !== undefined) {
        const word = placedWords[part.index];
        if (!word || word.encaje !== part.index) {
          allCorrect = false;
          newWrongSlots[part.index] = true;
        }
      }
    });

    setWrongSlots(newWrongSlots);

    if (allCorrect) {
      if (!isReviewPhase) {
        setCorrectCount((prev) => prev + 1);
      }
      setTimeout(() => {
        advanceQuestion();
      }, 1200);
    } else {
      setShakeActive(true);
      if (!isReviewPhase) {
        setFailedQuestions((prev) => [...prev, currentQuestion]);
      }
      setTimeout(() => {
        setShakeActive(false);
        advanceQuestion();
      }, 1600);
    }
  };

  const advanceQuestion = () => {
    if (currentIdx + 1 < preguntas.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Completed current round
      if (failedQuestions.length > 0 && !isReviewPhase) {
        // Start review countdown
        setIsReviewPhase(true);
        setReviewCountdown(3);
      } else {
        // Game complete
        setGameOver(true);
      }
    }
  };

  // Handle countdown timer for review phase
  useEffect(() => {
    if (reviewCountdown === null) return;
    if (reviewCountdown === 0) {
      // Start review round
      setReviewCountdown(null);
      setCurrentIdx(0);
    } else {
      const timer = setTimeout(() => {
        setReviewCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [reviewCountdown]);

  // If in transitional countdown screen
  if (reviewCountdown !== null) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in font-sans">
        <div className="h-20 w-20 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center animate-pulse">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-10 h-10">
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-bold text-neutral-900">¡Vamos a repasar tus errores!</h2>
          <p className="text-neutral-500 text-sm">
            Repasaremos las frases que completaste incorrectamente para consolidar tu aprendizaje.
          </p>
        </div>
        <div className="text-lg font-extrabold text-orange-600">
          Iniciando repaso en {reviewCountdown} segundos...
        </div>
      </div>
    );
  }

  // Game completed summary screen
  if (gameOver) {
    // If they completed it, it means they resolved all questions (including errors if they went through review)
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-lg mx-auto shadow-xl text-center flex flex-col items-center gap-6 my-12 animate-fade-in font-sans">
        <div className="h-24 w-24 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-12 h-12">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="text-3xl font-extrabold text-neutral-900">¡Juego Completado!</h2>
          <p className="text-neutral-500 text-sm md:text-base">
            Has completado exitosamente la actividad de completar frases.
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col gap-1 w-full justify-center">
          <span className="font-bold text-slate-700 text-base">
            Frases correctas en primera pasada: {correctCount} de {preguntas.length}
          </span>
          <span className="text-xs text-neutral-500">
            Puntaje inicial de precisión: {Math.round((correctCount / preguntas.length) * 100)}%
          </span>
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
          <Button
            variant="info"
            className="flex-1 py-3 text-base font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
            onClick={onComplete}
          >
            Continuar Curso
          </Button>
        </div>
      </div>
    );
  }

  // Active review questions overrides
  const activeQuestionsList = isReviewPhase ? failedQuestions : preguntas;
  const progressPercent = (currentIdx / activeQuestionsList.length) * 100;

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
      <div className="bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-600 text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between">
        <div className="flex flex-col gap-1">
          {subtitulo && <span className="text-xs font-semibold uppercase tracking-wider text-sky-100">{subtitulo}</span>}
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{titulo}</h1>
        </div>
        <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-sky-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
          </svg>
        </div>
      </div>

      {/* Progress & Mascot Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6 relative">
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
              className={`h-full transition-all duration-300 ease-out ${
                isReviewPhase ? "bg-orange-500" : "bg-sky-500"
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span className="text-xs font-bold text-slate-500 shrink-0 select-none">
            {isReviewPhase ? "Repaso de Errores" : `Frase ${currentIdx + 1}/${activeQuestionsList.length}`}
          </span>
        </div>

        {/* Mascot & Speech bubble */}
        <div className="flex items-start gap-4 md:gap-6">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-sky-50 overflow-hidden border border-sky-100 shrink-0 flex items-center justify-center shadow-inner">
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
            <span className="text-xs font-bold text-sky-600 uppercase tracking-wider block mb-1">Tim Skills</span>
            <p className="text-neutral-800 font-semibold text-base md:text-lg leading-relaxed">
              {marca ? `Completa los espacios vacíos en la frase sobre ${marca}:` : "Completa los espacios vacíos en la frase:"}
            </p>
          </div>
        </div>
      </div>

      {/* Sentence Panel */}
      <div className={`bg-white border border-slate-200 rounded-3xl p-8 shadow-md text-center ${shakeActive ? "animate-shake" : ""}`}>
        <div className="flex flex-wrap justify-center items-center gap-y-4 text-lg md:text-xl font-medium text-neutral-800 leading-loose">
          {sentenceParts.map((part, idx) => {
            if (part.type === "text") {
              return <span key={idx} className="px-0.5">{part.value}</span>;
            }

            const slotIndex = part.index!;
            const placed = placedWords[slotIndex];
            const isSlotActive = activeSlot === slotIndex;

            if (!placed) {
              return (
                <button
                  key={idx}
                  disabled={isChecked}
                  onClick={() => setActiveSlot(slotIndex)}
                  className={`min-w-[120px] h-10 border-2 border-dashed rounded-xl bg-slate-50/50 inline-flex items-center justify-center align-middle mx-1.5 px-2 text-slate-400 font-bold text-sm transition-all focus:outline-none ${
                    isSlotActive
                      ? "border-sky-500 bg-sky-50/50 text-sky-500 ring-2 ring-sky-300"
                      : "border-slate-300 hover:border-slate-400 hover:bg-slate-50"
                  }`}
                >
                  {slotIndex}
                </button>
              );
            }

            const isWrong = wrongSlots[slotIndex];
            let checkStyles = "bg-white border-slate-200 text-neutral-800 shadow-sm";
            if (isChecked) {
              checkStyles = isWrong
                ? "bg-rose-50 border-rose-500 text-rose-800"
                : "bg-emerald-50 border-emerald-500 text-emerald-800";
            }

            return (
              <button
                key={idx}
                disabled={isChecked}
                onClick={() => handleRemoveWord(slotIndex)}
                className={`min-w-[120px] h-10 border-2 rounded-xl inline-flex items-center justify-center align-middle mx-1.5 px-3 font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${checkStyles}`}
              >
                {placed.texto}
              </button>
            );
          })}
        </div>
      </div>

      {/* Options Pool */}
      <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col gap-6 items-center">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Opciones de respuesta</span>
        
        <div className="flex flex-wrap justify-center gap-3 w-full">
          {shuffledOptions.map((opt, idx) => {
            const isUsed = Object.values(placedWords).some((w) => w && w.texto === opt.texto);

            if (isUsed) {
              return (
                <div
                  key={idx}
                  className="w-[140px] h-11 bg-slate-200 border-2 border-dashed border-slate-300 rounded-2xl transition-all cursor-default select-none shrink-0"
                />
              );
            }

            return (
              <button
                key={idx}
                disabled={isChecked}
                onClick={() => handlePlaceWord(opt)}
                className="bg-white hover:bg-slate-50 border-2 border-slate-200 active:border-slate-350 text-neutral-800 font-bold px-4 py-2.5 rounded-2xl shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.97] transition-all text-center select-none min-w-[140px] text-base shrink-0"
              >
                {opt.texto}
              </button>
            );
          })}
        </div>

        {/* Action Button */}
        <div className="w-full max-w-xs mt-2">
          <Button
            variant={isChecked ? "success" : isAllFilled ? "info" : "default"}
            className="w-full py-3.5 text-base font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
            disabled={!isAllFilled || isChecked}
            onClick={handleCheck}
          >
            {isChecked ? "Guardando..." : "Comprobar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
