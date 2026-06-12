"use client";

import React, { useState, useEffect, useRef } from "react";
import { Button } from "caralstable";
import GameSuccessScreen from "./GameSuccessScreen";

interface Option {
  texto: string;
  esCorrecta?: boolean;
  encaje?: number;
  icono?: string;
}

interface Question {
  id?: number;
  pregunta?: string;
  frase?: string;
  opciones: Option[];
}

interface Pareja {
  concepto: string;
  definicion: string;
  icono?: string;
}

interface Game {
  id: number;
  __component: string;
  titulo: string;
  subtitulo?: string;
  preguntas?: Question[];
  parejas?: Pareja[];
}

interface UnifiedGameSessionProps {
  titulo: string;
  subtitulo?: string;
  juegos: Game[];
  onComplete: () => void;
  onClose?: () => void;
  onDeductHeart?: () => void;
}

interface Step {
  type: "multiple-choice" | "fill-blanks" | "matching";
  id: string;
  data: any;
  titulo: string;
  subtitulo?: string;
}

interface CardItem {
  id: number;
  text: string;
  icono?: string;
}

// Helpers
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

// Option Icons renderer for MC and Matching
const renderIcon = (iconName?: string) => {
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

export default function UnifiedGameSession({
  titulo,
  subtitulo,
  juegos,
  onComplete,
  onClose,
  onDeductHeart,
}: UnifiedGameSessionProps) {
  // Session steps list and progress
  const [steps, setSteps] = useState<Step[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [gameOver, setGameOver] = useState(false);

  // Stats for success screen
  const [gameStartTime, setGameStartTime] = useState<number>(Date.now());
  const [totalTimeSeconds, setTotalTimeSeconds] = useState<number>(0);
  const [currentStreak, setCurrentStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);

  // Review phase states
  const [failedSteps, setFailedSteps] = useState<Step[]>([]);
  const [isReviewPhase, setIsReviewPhase] = useState(false);
  const [reviewCountdown, setReviewCountdown] = useState<number | null>(null);

  // Animation and check state
  const [shakeActive, setShakeActive] = useState(false);

  // 1. Multiple Choice state
  const [mcSelectedOptIdx, setMcSelectedOptIdx] = useState<number | null>(null);
  const [mcIsChecked, setMcIsChecked] = useState(false);
  const [mcIsCorrect, setMcIsCorrect] = useState<boolean | null>(null);

  // 2. Fill Blanks state
  const [fbShuffledOptions, setFbShuffledOptions] = useState<Option[]>([]);
  const [fbPlacedWords, setFbPlacedWords] = useState<Record<number, Option | null>>({});
  const [fbActiveSlot, setFbActiveSlot] = useState<number | null>(1);
  const [fbIsChecked, setFbIsChecked] = useState(false);
  const [fbWrongSlots, setFbWrongSlots] = useState<Record<number, boolean>>({});

  // 3. Matching Pairs state
  const [matPool, setMatPool] = useState<number[]>([]);
  const [matActiveConcepts, setMatActiveConcepts] = useState<(CardItem | null)[]>([]);
  const [matActiveDefinitions, setMatActiveDefinitions] = useState<(CardItem | null)[]>([]);
  const [matSelectedConceptId, setMatSelectedConceptId] = useState<number | null>(null);
  const [matSelectedDefinitionId, setMatSelectedDefinitionId] = useState<number | null>(null);
  const [matMatchedIds, setMatMatchedIds] = useState<Set<number>>(new Set());
  const [matFadingIds, setMatFadingIds] = useState<Set<number>>(new Set());
  const [matWrongConceptId, setMatWrongConceptId] = useState<number | null>(null);
  const [matWrongDefinitionId, setMatWrongDefinitionId] = useState<number | null>(null);
  const [matSuccessConceptId, setMatSuccessConceptId] = useState<number | null>(null);
  const [matSuccessDefinitionId, setMatSuccessDefinitionId] = useState<number | null>(null);

  // Create a stable key from games to avoid unnecessary resets on reference changes
  const juegosKey = JSON.stringify(juegos?.map(j => ({ id: j.id, comp: j.__component })) || []);

  // Initialize and flatten games
  useEffect(() => {
    if (!juegos || juegos.length === 0) return;

    const newSteps: Step[] = [];
    juegos.forEach((game, gameIdx) => {
      if (game.__component === "juegos.multiple-choice") {
        (game.preguntas || []).forEach((q: any) => {
          newSteps.push({
            type: "multiple-choice",
            id: `mc-${gameIdx}-${q.id || Math.random()}`,
            data: q,
            titulo: game.titulo,
            subtitulo: game.subtitulo,
          });
        });
      } else if (game.__component === "juegos.fill-blanks") {
        (game.preguntas || []).forEach((q: any) => {
          newSteps.push({
            type: "fill-blanks",
            id: `fb-${gameIdx}-${q.id || Math.random()}`,
            data: q,
            titulo: game.titulo,
            subtitulo: game.subtitulo,
          });
        });
      } else if (game.__component === "juegos.matching") {
        newSteps.push({
          type: "matching",
          id: `match-${gameIdx}-${game.id || Math.random()}`,
          data: game,
          titulo: game.titulo,
          subtitulo: game.subtitulo,
        });
      }
    });

    setSteps(shuffleArray(newSteps));
    setCurrentIdx(0);
    setFailedSteps([]);
    setIsReviewPhase(false);
    setGameOver(false);
    setCorrectCount(0);
    setGameStartTime(Date.now());
    setTotalTimeSeconds(0);
    setCurrentStreak(0);
    setMaxStreak(0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [juegosKey]);

  const currentStep = steps[currentIdx];

  // Initialize active step sub-states
  useEffect(() => {
    if (!currentStep) return;

    setShakeActive(false);

    if (currentStep.type === "multiple-choice") {
      setMcSelectedOptIdx(null);
      setMcIsChecked(false);
      setMcIsCorrect(null);
    } else if (currentStep.type === "fill-blanks") {
      const q = currentStep.data;
      setFbShuffledOptions(shuffleArray(q.opciones || []));
      setFbPlacedWords({});
      setFbIsChecked(false);
      setFbWrongSlots({});

      const parts = parseSentence(q.frase || "");
      const firstBlank = parts.find((p) => p.type === "blank");
      setFbActiveSlot(firstBlank?.index ?? null);
    } else if (currentStep.type === "matching") {
      const m = currentStep.data;
      const parejasList = m.parejas || [];
      const allIndices = parejasList.map((_: any, idx: number) => idx);
      const initialCount = Math.min(4, parejasList.length);
      const initialIndices = allIndices.slice(0, initialCount);
      const remainingIndices = allIndices.slice(initialCount);

      setMatPool(remainingIndices);
      setMatMatchedIds(new Set());
      setMatFadingIds(new Set());
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);
      setMatWrongConceptId(null);
      setMatWrongDefinitionId(null);
      setMatSuccessConceptId(null);
      setMatSuccessDefinitionId(null);

      const initialConcepts = initialIndices.map((idx: number) => ({
        id: idx,
        text: parejasList[idx].concepto,
        icono: parejasList[idx].icono,
      }));
      const initialDefinitions = initialIndices.map((idx: number) => ({
        id: idx,
        text: parejasList[idx].definicion,
      }));

      setMatActiveConcepts(shuffleArray(initialConcepts));
      setMatActiveDefinitions(shuffleArray(initialDefinitions));
    }
  }, [currentIdx, currentStep]);

  // Removed early return from here to comply with Rules of Hooks

  // Handle step success
  const handleStepSuccess = () => {
    if (!isReviewPhase && currentStep.type !== "matching") {
      setCorrectCount((prev) => prev + 1);
    }
    advanceSession();
  };

  // Handle step failure
  const handleStepFailure = () => {
    if (!isReviewPhase) {
      setFailedSteps((prev) => [...prev, currentStep]);
      if (onDeductHeart) {
        onDeductHeart();
      }
    }
    advanceSession();
  };

  const advanceSession = () => {
    if (currentIdx + 1 < steps.length) {
      setCurrentIdx((prev) => prev + 1);
    } else {
      // Completed current round
      if (failedSteps.length > 0 && !isReviewPhase) {
        setIsReviewPhase(true);
        setReviewCountdown(3);
      } else {
        setTotalTimeSeconds(Math.round((Date.now() - gameStartTime) / 1000));
        setGameOver(true);
      }
    }
  };

  // Review transition countdown
  useEffect(() => {
    if (reviewCountdown === null) return;
    if (reviewCountdown === 0) {
      setReviewCountdown(null);
      setSteps(failedSteps);
      setFailedSteps([]);
      setCurrentIdx(0);
    } else {
      const timer = setTimeout(() => {
        setReviewCountdown((prev) => (prev !== null ? prev - 1 : null));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [reviewCountdown, failedSteps]);

  // Transition screen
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
            Repasaremos las preguntas que contestaste incorrectamente para consolidar tu aprendizaje.
          </p>
        </div>
        <div className="text-lg font-extrabold text-orange-600">
          Iniciando repaso en {reviewCountdown} segundos...
        </div>
      </div>
    );
  }

  // Game completed summary
  if (gameOver) {
    return (
      <GameSuccessScreen
        xpEarned={10}
        maxStreak={maxStreak}
        totalTimeSeconds={totalTimeSeconds}
        onRepeat={() => {
          setSteps(shuffleArray([...steps]));
          setCurrentIdx(0);
          setFailedSteps([]);
          setIsReviewPhase(false);
          setGameOver(false);
          setCorrectCount(0);
          setCurrentStreak(0);
          setMaxStreak(0);
          setGameStartTime(Date.now());
          setTotalTimeSeconds(0);
        }}
        onComplete={onComplete}
      />
    );
  }

  // Progress Percent
  const progressPercent = (currentIdx / steps.length) * 100;

  // ----------------------------------------------------
  // INTERACTION HANDLERS
  // ----------------------------------------------------

  // 1. Multiple Choice Interaction
  const handleMcOptionSelect = (idx: number) => {
    if (mcIsChecked || gameOver) return;

    setMcSelectedOptIdx(idx);
    setMcIsChecked(true);

    const question = currentStep.data as Question;
    const correct = question.opciones[idx].esCorrecta ?? false;
    setMcIsCorrect(correct);

    if (correct) {
      if (!isReviewPhase) {
        setCurrentStreak((prev) => {
          const next = prev + 1;
          setMaxStreak((max) => Math.max(max, next));
          return next;
        });
      }
      setTimeout(() => {
        handleStepSuccess();
      }, 800);
    } else {
      if (!isReviewPhase) {
        setCurrentStreak(0);
      }
      setShakeActive(true);
      setTimeout(() => {
        setShakeActive(false);
        handleStepFailure();
      }, 1200);
    }
  };

  // 2. Fill Blanks Interaction
  const fbSentenceParts = currentStep && currentStep.type === "fill-blanks" ? parseSentence(currentStep.data.frase || "") : [];
  const fbIsAllFilled = (() => {
    if (!currentStep || currentStep.type !== "fill-blanks") return false;
    const slots = fbSentenceParts.filter((p) => p.type === "blank");
    return slots.every((s) => s.index !== undefined && fbPlacedWords[s.index] !== undefined && fbPlacedWords[s.index] !== null);
  })();

  const getFbNextEmptySlot = (currentPlaced: Record<number, Option | null>) => {
    for (const part of fbSentenceParts) {
      if (part.type === "blank" && part.index !== undefined) {
        if (!currentPlaced[part.index]) {
          return part.index;
        }
      }
    }
    return null;
  };

  const handleFbPlaceWord = (option: Option) => {
    if (fbIsChecked || gameOver) return;

    const isAlreadyUsed = Object.values(fbPlacedWords).some((w) => w && w.texto === option.texto);
    if (isAlreadyUsed) return;

    const newPlaced = { ...fbPlacedWords };
    let targetSlot = fbActiveSlot;

    if (!targetSlot || newPlaced[targetSlot]) {
      targetSlot = getFbNextEmptySlot(newPlaced);
    }

    if (targetSlot !== null) {
      newPlaced[targetSlot] = option;
      setFbPlacedWords(newPlaced);

      const nextEmpty = getFbNextEmptySlot(newPlaced);
      setFbActiveSlot(nextEmpty);
    }
  };

  const handleFbRemoveWord = (slotIndex: number) => {
    if (fbIsChecked || gameOver) return;

    const newPlaced = { ...fbPlacedWords };
    newPlaced[slotIndex] = null;
    setFbPlacedWords(newPlaced);
    setFbActiveSlot(slotIndex);
  };

  const handleFbCheck = () => {
    if (!fbIsAllFilled || fbIsChecked) return;

    setFbIsChecked(true);
    let allCorrect = true;
    const newWrongSlots: Record<number, boolean> = {};

    fbSentenceParts.forEach((part) => {
      if (part.type === "blank" && part.index !== undefined) {
        const word = fbPlacedWords[part.index];
        if (!word || word.encaje !== part.index) {
          allCorrect = false;
          newWrongSlots[part.index] = true;
        }
      }
    });

    setFbWrongSlots(newWrongSlots);

    if (allCorrect) {
      if (!isReviewPhase) {
        setCurrentStreak((prev) => {
          const next = prev + 1;
          setMaxStreak((max) => Math.max(max, next));
          return next;
        });
      }
      setTimeout(() => {
        handleStepSuccess();
      }, 1200);
    } else {
      if (!isReviewPhase) {
        setCurrentStreak(0);
      }
      setShakeActive(true);
      setTimeout(() => {
        setShakeActive(false);
        handleStepFailure();
      }, 1600);
    }
  };

  // 3. Matching Pairs Interaction
  const handleMatConceptSelect = (id: number) => {
    if (matWrongConceptId !== null || matSuccessConceptId !== null || matFadingIds.has(id)) return;

    if (matSelectedConceptId === id) {
      setMatSelectedConceptId(null);
      return;
    }

    setMatSelectedConceptId(id);

    if (matSelectedDefinitionId !== null) {
      checkMatMatch(id, matSelectedDefinitionId);
    }
  };

  const handleMatDefinitionSelect = (id: number) => {
    if (matWrongDefinitionId !== null || matSuccessDefinitionId !== null || matFadingIds.has(id)) return;

    if (matSelectedDefinitionId === id) {
      setMatSelectedDefinitionId(null);
      return;
    }

    setMatSelectedDefinitionId(id);

    if (matSelectedConceptId !== null) {
      checkMatMatch(matSelectedConceptId, id);
    }
  };

  const checkMatMatch = (conceptId: number, defId: number) => {
    const game = currentStep.data as Game;
    const parejasList = game.parejas || [];

    if (conceptId === defId) {
      setMatSuccessConceptId(conceptId);
      setMatSuccessDefinitionId(defId);
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);

      setMatFadingIds((prev) => {
        const next = new Set(prev);
        next.add(conceptId);
        return next;
      });

      setTimeout(() => {
        setMatMatchedIds((prev) => {
          const next = new Set(prev);
          next.add(conceptId);

          if (next.size === parejasList.length) {
            // All matched successfully!
            setTimeout(() => {
              handleStepSuccess();
            }, 400);
          }
          return next;
        });

        // Refill
        setMatPool((prevPool) => {
          const nextPool = [...prevPool];
          const nextPairIdx = nextPool.shift();

          setMatActiveConcepts((prevConcepts) =>
            prevConcepts.map((c) => {
              if (c && c.id === conceptId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejasList[nextPairIdx].concepto,
                    icono: parejasList[nextPairIdx].icono,
                  };
                }
                return null;
              }
              return c;
            })
          );

          setMatActiveDefinitions((prevDefs) =>
            prevDefs.map((d) => {
              if (d && d.id === defId) {
                if (nextPairIdx !== undefined) {
                  return {
                    id: nextPairIdx,
                    text: parejasList[nextPairIdx].definicion,
                  };
                }
                return null;
              }
              return d;
            })
          );

          return nextPool;
        });

        setMatFadingIds((prev) => {
          const next = new Set(prev);
          next.delete(conceptId);
          return next;
        });
        setMatSuccessConceptId(null);
        setMatSuccessDefinitionId(null);
      }, 400);
    } else {
      setMatWrongConceptId(conceptId);
      setMatWrongDefinitionId(defId);
      setMatSelectedConceptId(null);
      setMatSelectedDefinitionId(null);

      if (!isReviewPhase) {
        setCurrentStreak(0);
      }

      if (onDeductHeart) {
        onDeductHeart();
      }

      setTimeout(() => {
        setMatWrongConceptId(null);
        setMatWrongDefinitionId(null);
      }, 400);
    }
  };

  // Tim Skills Prompt Selector
  const getPromptText = () => {
    if (!currentStep) return "";
    if (currentStep.type === "multiple-choice") {
      return (currentStep.data as Question).pregunta ?? "Selecciona la opción correcta:";
    } else if (currentStep.type === "fill-blanks") {
      return "Completa los espacios vacíos en la frase sobre Crestone:";
    } else if (currentStep.type === "matching") {
      return "Selecciona las parejas correspondientes. Asocia cada concepto de la izquierda con su definición de la derecha.";
    }
    return "";
  };

  // Color theme class selector
  const getThemeClasses = () => {
    if (!currentStep) {
      return {
        bg: "from-info-main via-sky-500 to-blue-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-info-main",
        barColor: "bg-info-main",
        svgIcon: null
      };
    }
    if (currentStep.type === "matching") {
      return {
        bg: "from-teal-500 via-emerald-500 to-cyan-600",
        iconColor: "text-teal-100",
        mascotBg: "bg-teal-50",
        mascotBorder: "border-teal-100",
        mascotLabel: "text-teal-600",
        barColor: "bg-emerald-500",
        svgIcon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-teal-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5" />
          </svg>
        ),
      };
    } else if (currentStep.type === "fill-blanks") {
      return {
        bg: "from-sky-500 via-indigo-500 to-purple-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-sky-600",
        barColor: isReviewPhase ? "bg-orange-500" : "bg-sky-500",
        svgIcon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-sky-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 14.25v2.25m3-4.5v4.5m3-6.75v6.75m3-9v9M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
          </svg>
        ),
      };
    } else {
      // Multiple Choice
      return {
        bg: "from-info-main via-sky-500 to-blue-600",
        iconColor: "text-sky-100",
        mascotBg: "bg-sky-50",
        mascotBorder: "border-sky-100",
        mascotLabel: "text-info-main",
        barColor: isReviewPhase ? "bg-orange-500" : "bg-info-main",
        svgIcon: (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6 text-sky-100">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904 9 21l8.982-8.997M17 3.5a2.5 2.5 0 1 1 3.5 3.5L8.25 19.75 3 21l1.25-5.25L17 3.5Z" />
          </svg>
        ),
      };
    }
  };

  const theme = getThemeClasses();

  if (!steps || steps.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center shadow-sm font-sans">
        <p className="text-neutral-500 italic">No hay actividades cargadas en esta lección.</p>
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
      <div className={`bg-gradient-to-r ${theme.bg} text-white rounded-2xl p-5 md:p-6 shadow-md flex items-center justify-between`}>
        <div className="flex flex-col gap-1">
          {currentStep.subtitulo && <span className={`text-xs font-semibold uppercase tracking-wider ${theme.iconColor}`}>{currentStep.subtitulo}</span>}
          <h1 className="text-xl md:text-2xl font-bold tracking-tight">{currentStep.titulo}</h1>
        </div>
        <div className="bg-white/10 p-2.5 rounded-xl border border-white/20">
          {theme.svgIcon}
        </div>
      </div>

      {/* Progress & Mascot Section */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col gap-6 relative">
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
              className={`${theme.barColor} h-full transition-all duration-300 ease-out`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <span className="text-xs font-bold text-slate-500 shrink-0 select-none">
            {isReviewPhase ? "Repaso de Errores" : `Actividad ${currentIdx + 1}/${steps.length}`}
          </span>
        </div>

        {/* Mascot & Speech bubble */}
        <div className="flex items-start gap-4 md:gap-6">
          <div className={`w-16 h-16 md:w-20 md:h-20 rounded-full ${theme.mascotBg} overflow-hidden border ${theme.mascotBorder} shrink-0 flex items-center justify-center shadow-inner`}>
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
            <span className={`text-xs font-bold ${theme.mascotLabel} uppercase tracking-wider block mb-1`}>Tim Skills</span>
            <p className="text-neutral-800 font-semibold text-base md:text-lg leading-relaxed">
              {getPromptText()}
            </p>
          </div>
        </div>
      </div>

      {/* ----------------------------------------------------
          RENDER STEPS DYNAMICALLY
          ---------------------------------------------------- */}

      {/* 1. Multiple Choice Renderer */}
      {currentStep.type === "multiple-choice" && (
        <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${shakeActive ? "animate-shake" : ""}`}>
          {(currentStep.data as Question).opciones.map((option, idx) => {
            const isSelected = mcSelectedOptIdx === idx;
            const showAsIncorrect = mcIsChecked && isSelected && !mcIsCorrect;
            const showAsCorrect = mcIsChecked && ((isSelected && mcIsCorrect) || (option.esCorrecta && isSelected));

            return (
              <button
                key={idx}
                disabled={mcIsChecked || gameOver}
                onClick={() => handleMcOptionSelect(idx)}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left cursor-pointer transition-all duration-200 select-none shadow-sm w-full ${
                  showAsCorrect
                    ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                    : showAsIncorrect
                      ? "bg-rose-50 border-rose-500 text-rose-800"
                      : isSelected
                        ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01]"
                        : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                }`}
              >
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors shrink-0 ${
                    showAsCorrect
                      ? "bg-emerald-500 text-white"
                      : showAsIncorrect
                        ? "bg-rose-500 text-white"
                        : isSelected
                          ? "bg-sky-500 text-white"
                          : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {mcIsChecked && isSelected ? (
                    mcIsCorrect ? renderIcon("check") : renderIcon("x")
                  ) : (
                    renderIcon(option.icono)
                  )}
                </div>
                <span className="font-semibold text-base flex-1 text-neutral-800">
                  {option.texto}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* 2. Fill Blanks Renderer */}
      {currentStep.type === "fill-blanks" && (
        <div className="flex flex-col gap-6">
          {/* Sentence box */}
          <div className={`bg-white border border-slate-200 rounded-3xl p-8 shadow-md text-center ${shakeActive ? "animate-shake" : ""}`}>
            <div className="flex flex-wrap justify-center items-center gap-y-4 text-lg md:text-xl font-medium text-neutral-800 leading-loose">
              {fbSentenceParts.map((part, idx) => {
                if (part.type === "text") {
                  return <span key={idx} className="px-0.5">{part.value}</span>;
                }

                const slotIndex = part.index!;
                const placed = fbPlacedWords[slotIndex];
                const isSlotActive = fbActiveSlot === slotIndex;

                if (!placed) {
                  return (
                    <button
                      key={idx}
                      disabled={fbIsChecked}
                      onClick={() => setFbActiveSlot(slotIndex)}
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

                const isWrong = fbWrongSlots[slotIndex];
                let checkStyles = "bg-white border-slate-200 text-neutral-800 shadow-sm";
                if (fbIsChecked) {
                  checkStyles = isWrong
                    ? "bg-rose-50 border-rose-500 text-rose-800"
                    : "bg-emerald-50 border-emerald-500 text-emerald-800";
                }

                return (
                  <button
                    key={idx}
                    disabled={fbIsChecked}
                    onClick={() => handleFbRemoveWord(slotIndex)}
                    className={`min-w-[120px] h-10 border-2 rounded-xl inline-flex items-center justify-center align-middle mx-1.5 px-3 font-semibold transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${checkStyles}`}
                  >
                    {placed.texto}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Options pool */}
          <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 md:p-8 flex flex-col gap-6 items-center">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Opciones de respuesta</span>

            <div className="flex flex-wrap justify-center gap-3 w-full">
              {fbShuffledOptions.map((opt, idx) => {
                const isUsed = Object.values(fbPlacedWords).some((w) => w && w.texto === opt.texto);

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
                    disabled={fbIsChecked}
                    onClick={() => handleFbPlaceWord(opt)}
                    className="bg-white hover:bg-slate-50 border-2 border-slate-200 active:border-slate-350 text-neutral-800 font-bold px-4 py-2.5 rounded-2xl shadow-sm cursor-pointer hover:scale-[1.02] active:scale-[0.97] transition-all text-center select-none min-w-[140px] text-base shrink-0"
                  >
                    {opt.texto}
                  </button>
                );
              })}
            </div>

            {/* Action button */}
            <div className="w-full max-w-xs mt-2">
              <Button
                variant={fbIsChecked ? "success" : fbIsAllFilled ? "info" : "default"}
                className="w-full py-3.5 text-base font-bold shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all"
                disabled={!fbIsAllFilled || fbIsChecked}
                onClick={handleFbCheck}
              >
                {fbIsChecked ? "Guardando..." : "Comprobar"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Matching Pairs Renderer */}
      {currentStep.type === "matching" && (
        <div className="grid grid-cols-2 gap-6 md:gap-8 animate-fade-in">
          {/* Left Column: Concepts */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 text-center mb-1">Conceptos</h3>
            {matActiveConcepts.map((item, idx) => {
              if (!item) {
                return (
                  <div
                    key={`concept-empty-${idx}`}
                    className="h-16 md:h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                  />
                );
              }

              const isSelected = matSelectedConceptId === item.id;
              const isFading = matFadingIds.has(item.id);
              const isWrong = matWrongConceptId === item.id;
              const isSuccess = matSuccessConceptId === item.id;

              return (
                <button
                  key={`concept-${item.id}`}
                  onClick={() => handleMatConceptSelect(item.id)}
                  disabled={isFading}
                  className={`flex items-center gap-3 md:gap-4 p-3 md:p-4 h-16 md:h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 translate-x-4 pointer-events-none" : ""} ${isSuccess
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                      : isWrong
                        ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                        : isSelected
                          ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01] ring-2 ring-sky-200"
                          : "bg-white hover:bg-slate-50 border-slate-200 text-neutral-700 hover:border-slate-300"
                    }`}
                >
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
                    {renderIcon(item.icono)}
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
            {matActiveDefinitions.map((item, idx) => {
              if (!item) {
                return (
                  <div
                    key={`def-empty-${idx}`}
                    className="h-16 md:h-20 border border-dashed border-slate-100 rounded-2xl bg-slate-50/30 opacity-50"
                  />
                );
              }

              const isSelected = matSelectedDefinitionId === item.id;
              const isFading = matFadingIds.has(item.id);
              const isWrong = matWrongDefinitionId === item.id;
              const isSuccess = matSuccessDefinitionId === item.id;

              return (
                <button
                  key={`def-${item.id}`}
                  onClick={() => handleMatDefinitionSelect(item.id)}
                  disabled={isFading}
                  className={`flex items-center p-3 md:p-4 h-16 md:h-20 rounded-2xl border-2 text-left cursor-pointer transition-all duration-300 select-none shadow-sm w-full ${isFading ? "opacity-0 scale-95 -translate-x-4 pointer-events-none" : ""} ${isSuccess
                      ? "bg-emerald-50 border-emerald-500 text-emerald-800 scale-[1.02] animate-bounce"
                      : isWrong
                        ? "bg-rose-50 border-rose-500 text-rose-800 animate-shake"
                        : isSelected
                          ? "bg-sky-50 border-sky-500 text-sky-850 scale-[1.01] ring-2 ring-sky-200"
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
      )}
    </div>
  );
}
